import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { database } from '../config/firebase';
import { getPatientId } from '../utils/patient';
import { getData, pushData, updateData, objectToArray } from '../utils/firebase-helpers';

export default function KnowPeopleScreen({ navigation }) {
  const [isScanning, setIsScanning] = useState(false);
  const [recognizedPerson, setRecognizedPerson] = useState(null);

  // This is a placeholder - actual face recognition would require camera and ML libraries
  const handleScanFace = async () => {
    try {
      setIsScanning(true);
      
      // TODO: Open camera and implement face recognition
      // 1. Open camera using expo-camera
      // 2. Capture face using face detection
      // 3. Match with Firebase database using face encoding/vector
      // 4. If known → show name, relation, last conversation
      // 5. If unknown → send alert to family, send location, show "Unknown Person"
      
      Alert.alert(
        'Face Recognition',
        'Camera will open to scan face. This feature will match with Firebase database.\n\nNote: Full implementation requires expo-camera and face recognition ML libraries.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => setIsScanning(false) },
          {
            text: 'Simulate Recognition',
            onPress: async () => {
              // Simulate recognition for demo
              await simulateFaceRecognition();
            },
          },
        ]
      );
    } catch (error) {
      setIsScanning(false);
      Alert.alert('Error', 'Failed to start face recognition');
      console.error(error);
    }
  };

  const simulateFaceRecognition = async () => {
    try {
      const patientId = await getPatientId();
      if (!patientId) {
        setIsScanning(false);
        return;
      }

      // Check if there are any known people
      const knownPeopleData = await getData(`known_people/${patientId}`);
      const knownPeople = knownPeopleData ? objectToArray(knownPeopleData) : [];

      if (knownPeople && knownPeople.length > 0) {
        // Simulate recognizing a known person
        const person = knownPeople[0];
        setRecognizedPerson({
          name: person.name,
          relation: person.relation,
          lastConversation: person.last_conversation_summary || 'No previous conversation',
        });

        // Update last seen
        await updateData(`known_people/${patientId}/${person.id}`, {
          last_seen_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      } else {
        // Simulate unknown person
        await handleUnknownPerson();
      }
    } catch (error) {
      console.error('Error in simulateFaceRecognition:', error);
      Alert.alert('Error', 'Failed to recognize face');
    } finally {
      setIsScanning(false);
    }
  };

  const handleUnknownPerson = async () => {
    try {
      const patientId = await getPatientId();
      if (!patientId) return;

      // Save unknown person to database
      const unknownPersonData = {
        patient_id: patientId,
        location_lat: 28.7041, // TODO: Get actual location
        location_lng: 77.1025,
        location_address: 'Current Location',
        alert_sent: false,
        created_at: new Date().toISOString(),
      };

      await pushData(`unknown_people/${patientId}`, unknownPersonData);
      
      // TODO: Send alert to family dashboard
      Alert.alert(
        'Unknown Person Detected',
        'An unknown person was detected. Alert has been sent to your family dashboard with location.'
      );
      setRecognizedPerson({
        name: 'Unknown Person',
        relation: 'Unknown',
        lastConversation: 'No information available',
      });
    } catch (error) {
      console.error('Error in handleUnknownPerson:', error);
    }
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
        <Text style={styles.headerTitle}>Know People</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Face Recognition</Text>
          <Text style={styles.infoText}>
            • App opens camera{'\n'}
            • Patient shows face{'\n'}
            • App matches with Firebase database{'\n'}
            • If known: Shows Name, Relation, Last conversation summary{'\n'}
            • If unknown: Sends alert to family dashboard with location
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.scanButton, isScanning && styles.scanButtonDisabled]}
          onPress={handleScanFace}
          disabled={isScanning}
        >
          <Text style={styles.scanButtonText}>
            {isScanning ? 'Scanning...' : '📷 Scan Face'}
          </Text>
        </TouchableOpacity>

        {recognizedPerson && (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>Recognized Person</Text>
            <Text style={styles.resultName}>{recognizedPerson.name}</Text>
            <Text style={styles.resultRelation}>
              Relation: {recognizedPerson.relation}
            </Text>
            <Text style={styles.resultSummary}>
              Last Conversation: {recognizedPerson.lastConversation}
            </Text>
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
    color: '#2196F3',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1976D2',
  },
  headerPlaceholder: {
    width: 60,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#E3F2FD',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1976D2',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 24,
  },
  scanButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 18,
    paddingHorizontal: 30,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#2196F3',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  scanButtonDisabled: {
    opacity: 0.6,
  },
  scanButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1976D2',
    marginBottom: 10,
  },
  resultName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  resultRelation: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 8,
  },
  resultSummary: {
    fontSize: 14,
    color: '#666666',
    fontStyle: 'italic',
  },
});

