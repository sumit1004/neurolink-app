import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { database } from '../config/firebase';
import { ref, get, push, set, remove, onValue, off } from 'firebase/database';
import { getPatientId } from '../utils/patient';

export default function NotesScreen({ navigation }) {
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadNotes();
    
    // Set up realtime listener
    const patientId = getPatientId();
    patientId.then((id) => {
      if (id) {
        const notesRef = ref(database, `notes/${id}`);
        onValue(notesRef, (snapshot) => {
          if (snapshot.exists()) {
            const notesData = snapshot.val();
            const formattedNotes = Object.keys(notesData).map((key) => ({
              id: key,
              text: notesData[key].content,
              createdAt: new Date(notesData[key].created_at).toLocaleString(),
            })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setNotes(formattedNotes);
          } else {
            setNotes([]);
          }
          setIsLoading(false);
        });
        
        return () => off(notesRef);
      }
    });
  }, []);

  const loadNotes = async () => {
    try {
      setIsLoading(true);
      const patientId = await getPatientId();
      console.log('Loading notes for patient:', patientId);
      
      if (!patientId) {
        console.warn('No patient ID found');
        setIsLoading(false);
        return;
      }

      const notesRef = ref(database, `notes/${patientId}`);
      const snapshot = await get(notesRef);

      if (snapshot.exists()) {
        const notesData = snapshot.val();
        const formattedNotes = Object.keys(notesData).map((key) => ({
          id: key,
          text: notesData[key].content,
          createdAt: new Date(notesData[key].created_at).toLocaleString(),
        })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        console.log('Loaded notes:', formattedNotes.length);
        setNotes(formattedNotes);
      } else {
        console.log('No notes found');
        setNotes([]);
      }
    } catch (error) {
      console.error('Error in loadNotes:', error);
      console.error('Error stack:', error.stack);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddNote = async () => {
    if (newNote.trim() === '') {
      Alert.alert('Error', 'Please enter a note');
      return;
    }

    try {
      setIsSaving(true);
      const patientId = await getPatientId();
      console.log('Patient ID for note:', patientId);
      
      if (!patientId) {
        Alert.alert('Error', 'Patient ID not found. Please try again.');
        setIsSaving(false);
        return;
      }

      console.log('Saving note to Firebase...');
      console.log('Patient ID:', patientId);
      console.log('Note content:', newNote.trim());
      
      const noteData = {
        content: newNote.trim(),
        patient_id: patientId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      
      // Push to Firebase - generates unique ID
      const notesRef = ref(database, `notes/${patientId}`);
      const newNoteRef = push(notesRef);
      
      await set(newNoteRef, noteData);
      
      console.log('✅ Note saved successfully:', newNoteRef.key);
      
      // Update local state
      const formattedNote = {
        id: newNoteRef.key,
        text: noteData.content,
        createdAt: new Date(noteData.created_at).toLocaleString(),
      };
      setNotes([formattedNote, ...notes]);
      setNewNote('');
      setIsAdding(false);
      Alert.alert('Success', 'Note saved successfully!');
    } catch (error) {
      console.error('❌ ERROR saving note:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      Alert.alert('Error', `Failed to save note: ${error.message || 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteNote = (id) => {
    Alert.alert(
      'Delete Note',
      'Are you sure you want to delete this note?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const patientId = await getPatientId();
              if (!patientId) {
                Alert.alert('Error', 'Patient ID not found');
                return;
              }

              const noteRef = ref(database, `notes/${patientId}/${id}`);
              await remove(noteRef);

              setNotes(notes.filter((note) => note.id !== id));
              Alert.alert('Success', 'Note deleted successfully!');
            } catch (error) {
              console.error('Error in handleDeleteNote:', error);
              Alert.alert('Error', 'Failed to delete note');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Notes</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>My Notes</Text>
          <Text style={styles.infoText}>
            • Write any notes you want{'\n'}
            • Notes are saved to Firebase{'\n'}
            • Works offline-friendly{'\n'}
            • Large text for easy reading
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setIsAdding(!isAdding)}
        >
          <Text style={styles.addButtonText}>
            {isAdding ? '✕ Cancel' : '+ Add Note'}
          </Text>
        </TouchableOpacity>

        {isAdding && (
          <View style={styles.addNoteCard}>
            <TextInput
              style={styles.noteInput}
              placeholder="Write your note here..."
              placeholderTextColor="#999"
              value={newNote}
              onChangeText={setNewNote}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
            <TouchableOpacity
              style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
              onPress={handleAddNote}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>Save Note</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {isLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color="#4CAF50" />
            <Text style={styles.emptyStateText}>Loading notes...</Text>
          </View>
        ) : notes.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No notes yet. Add your first note!</Text>
          </View>
        ) : (
          <View style={styles.notesContainer}>
            {notes.map((note) => (
              <View key={note.id} style={styles.noteCard}>
                <Text style={styles.noteText}>{note.text}</Text>
                <View style={styles.noteFooter}>
                  <Text style={styles.noteDate}>{note.createdAt}</Text>
                  <TouchableOpacity
                    onPress={() => handleDeleteNote(note.id)}
                    style={styles.deleteButton}
                  >
                    <Text style={styles.deleteButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    padding: 5,
  },
  backButtonText: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  headerPlaceholder: {
    width: 60,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#E8F5E9',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 24,
  },
  addButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  addNoteCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  noteInput: {
    fontSize: 20,
    color: '#333333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 15,
    minHeight: 150,
    marginBottom: 15,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 18,
    color: '#999999',
    textAlign: 'center',
  },
  notesContainer: {
    paddingBottom: 20,
  },
  noteCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  noteText: {
    fontSize: 20,
    color: '#333333',
    lineHeight: 28,
    marginBottom: 15,
  },
  noteFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  noteDate: {
    fontSize: 14,
    color: '#999999',
  },
  deleteButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  deleteButtonText: {
    color: '#F44336',
    fontSize: 14,
    fontWeight: '600',
  },
});
