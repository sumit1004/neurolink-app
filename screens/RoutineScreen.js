import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { database } from '../config/firebase';
import { getPatientId } from '../utils/patient';
import { getData, objectToArray } from '../utils/firebase-helpers';

export default function RoutineScreen({ navigation }) {
  const [routine, setRoutine] = useState({
    medicines: [],
    tasks: [],
    reminders: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRoutine();
  }, []);

  const loadRoutine = async () => {
    try {
      setIsLoading(true);
      const patientId = await getPatientId();
      if (!patientId) {
        setIsLoading(false);
        return;
      }

      // Load medicines
      const medicinesData = await getData(`medicine_schedule/${patientId}`);
      const medicines = medicinesData ? objectToArray(medicinesData) : [];

      // Load tasks
      const tasksData = await getData(`daily_tasks/${patientId}`);
      const tasks = tasksData ? objectToArray(tasksData) : [];

      // Load reminders
      const remindersData = await getData(`reminders/${patientId}`);
      const allReminders = remindersData ? objectToArray(remindersData) : [];
      const reminders = allReminders.filter(r => r.is_active !== false);

      const formatTime = (timeStr) => {
        if (!timeStr) return '';
        const [hours, minutes] = timeStr.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${minutes} ${ampm}`;
      };

      // Sort by time
      const sortedMedicines = medicines.sort((a, b) => {
        if (!a.time) return 1;
        if (!b.time) return -1;
        return a.time.localeCompare(b.time);
      });
      const sortedTasks = tasks.sort((a, b) => {
        if (!a.time) return 1;
        if (!b.time) return -1;
        return a.time.localeCompare(b.time);
      });
      const sortedReminders = reminders.sort((a, b) => {
        if (!a.time) return 1;
        if (!b.time) return -1;
        return a.time.localeCompare(b.time);
      });

      setRoutine({
        medicines: sortedMedicines.map((m) => ({
          id: m.id,
          name: m.name,
          time: formatTime(m.time),
          completed: m.completed || false,
        })),
        tasks: sortedTasks.map((t) => ({
          id: t.id,
          title: t.title,
          time: formatTime(t.time),
          completed: t.completed || false,
        })),
        reminders: sortedReminders.map((r) => ({
          id: r.id,
          text: r.text,
          time: r.time ? formatTime(r.time) : r.frequency || '',
        })),
      });
    } catch (error) {
      console.error('Error in loadRoutine:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getCurrentTime = () => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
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
        <Text style={styles.headerTitle}>My Routine</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>My Routine</Text>
          <Text style={styles.infoText}>
            • Medicine schedule{'\n'}
            • Daily tasks{'\n'}
            • Reminders{'\n'}
            • Set by family dashboard (read-only)
          </Text>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FF9800" />
            <Text style={styles.loadingText}>Loading routine...</Text>
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>💊 Medicine Schedule</Text>
              {routine.medicines.length === 0 ? (
                <Text style={styles.emptyText}>No medicines scheduled</Text>
              ) : (
                routine.medicines.map((medicine) => (
                  <View key={medicine.id} style={styles.itemCard}>
                    <View style={styles.itemContent}>
                      <Text style={styles.itemName}>{medicine.name}</Text>
                      <Text style={styles.itemTime}>{medicine.time}</Text>
                    </View>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusText}>
                        {medicine.completed ? '✓ Done' : 'Pending'}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>✅ Daily Tasks</Text>
              {routine.tasks.length === 0 ? (
                <Text style={styles.emptyText}>No tasks scheduled</Text>
              ) : (
                routine.tasks.map((task) => (
                  <View key={task.id} style={styles.itemCard}>
                    <View style={styles.itemContent}>
                      <Text style={styles.itemName}>{task.title}</Text>
                      <Text style={styles.itemTime}>{task.time}</Text>
                    </View>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusText}>
                        {task.completed ? '✓ Done' : 'Pending'}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🔔 Reminders</Text>
              {routine.reminders.length === 0 ? (
                <Text style={styles.emptyText}>No reminders</Text>
              ) : (
                routine.reminders.map((reminder) => (
                  <View key={reminder.id} style={styles.reminderCard}>
                    <Text style={styles.reminderText}>{reminder.text}</Text>
                    <Text style={styles.reminderTime}>{reminder.time}</Text>
                  </View>
                ))
              )}
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoBoxText}>
                ℹ️ Routine is managed by your family. You can view but not edit.
              </Text>
            </View>
          </>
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
    color: '#FF9800',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#F57C00',
  },
  headerPlaceholder: {
    width: 60,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#FFF3E0',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F57C00',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 24,
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 15,
  },
  emptyText: {
    fontSize: 16,
    color: '#999999',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 20,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  itemContent: {
    flex: 1,
  },
  itemName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 5,
  },
  itemTime: {
    fontSize: 16,
    color: '#666666',
  },
  statusBadge: {
    backgroundColor: '#F5F5F5',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 14,
    color: '#666666',
    fontWeight: '600',
  },
  reminderCard: {
    backgroundColor: '#FFF3E0',
    padding: 18,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  reminderText: {
    fontSize: 18,
    color: '#333333',
    marginBottom: 5,
  },
  reminderTime: {
    fontSize: 14,
    color: '#666666',
  },
  infoBox: {
    backgroundColor: '#E3F2FD',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    marginBottom: 20,
  },
  infoBoxText: {
    fontSize: 14,
    color: '#1976D2',
    textAlign: 'center',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666666',
  },
});

