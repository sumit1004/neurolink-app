import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { database } from '../config/firebase';
import { ref, get } from 'firebase/database';
import { getPatientId } from '../utils/patient';
import { getData, pushData, setDataAtPath } from '../utils/firebase-helpers';

export default function SmartwatchScreen({ navigation }) {
  const [isConnected, setIsConnected] = useState(false);
  const [healthData, setHealthData] = useState({
    heartRate: null,
    bloodPressure: null,
    steps: null,
    calories: null,
    watchRemoved: false,
  });
  const [dataInterval, setDataInterval] = useState(null);

  useEffect(() => {
    checkWatchConnection();
    return () => {
      if (dataInterval) clearInterval(dataInterval);
    };
  }, []);

  const checkWatchConnection = async () => {
    try {
      const patientId = await getPatientId();
      if (!patientId) return;

      const settingsData = await getData(`patient_settings/${patientId}`);
      if (settingsData && settingsData.watch_connected) {
        setIsConnected(true);
        startFetchingData();
      }
    } catch (error) {
      console.error('Error checking watch connection:', error);
    }
  };

  const handleConnectWatch = () => {
    Alert.alert(
      'Connect Smartwatch',
      'Choose connection method:\n\n• BLE (Bluetooth Low Energy)\n• Health Connect\n• WearOS API',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'BLE',
          onPress: async () => {
            await saveWatchConnection(true, 'BLE');
            setIsConnected(true);
            startFetchingData();
          },
        },
        {
          text: 'Health Connect',
          onPress: async () => {
            await saveWatchConnection(true, 'Health Connect');
            setIsConnected(true);
            startFetchingData();
          },
        },
      ]
    );
  };

  const saveWatchConnection = async (connected, type) => {
    try {
      const patientId = await getPatientId();
      if (!patientId) return;

      const settingsRef = ref(database, `patient_settings/${patientId}`);
      const snapshot = await get(settingsRef);
      const existingData = snapshot.exists() ? snapshot.val() : {};
      
      await setDataAtPath(`patient_settings/${patientId}`, {
        ...existingData,
        patient_id: patientId,
        watch_connected: connected,
        watch_type: type,
        updated_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error saving watch connection:', error);
    }
  };

  const saveHealthData = async (data) => {
    try {
      const patientId = await getPatientId();
      if (!patientId) return;

      const bpParts = data.bloodPressure?.split('/') || [];
      const healthData = {
        patient_id: patientId,
        heart_rate: data.heartRate,
        blood_pressure_systolic: bpParts[0] ? parseInt(bpParts[0]) : null,
        blood_pressure_diastolic: bpParts[1] ? parseInt(bpParts[1]) : null,
        steps: data.steps,
        calories: data.calories,
        watch_removed: data.watchRemoved,
        watch_removed_at: data.watchRemoved ? new Date().toISOString() : null,
        created_at: new Date().toISOString(),
      };

      await pushData(`health_data/${patientId}`, healthData);
    } catch (error) {
      console.error('Error in saveHealthData:', error);
    }
  };

  const startFetchingData = () => {
    // Clear existing interval
    if (dataInterval) clearInterval(dataInterval);

    // Simulate data for now - TODO: Replace with actual watch data
    const interval = setInterval(() => {
      const newData = {
        heartRate: Math.floor(Math.random() * 40) + 60, // 60-100 bpm
        bloodPressure: '120/80',
        steps: Math.floor(Math.random() * 1000) + 5000,
        calories: Math.floor(Math.random() * 100) + 200,
        watchRemoved: false,
      };
      setHealthData(newData);
      saveHealthData(newData);
    }, 3000);

    setDataInterval(interval);
  };

  const handleDisconnect = () => {
    Alert.alert(
      'Disconnect Watch',
      'Are you sure you want to disconnect?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          onPress: async () => {
            if (dataInterval) {
              clearInterval(dataInterval);
              setDataInterval(null);
            }
            await saveWatchConnection(false, null);
            setIsConnected(false);
            setHealthData({
              heartRate: null,
              bloodPressure: null,
              steps: null,
              calories: null,
              watchRemoved: false,
            });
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
        <Text style={styles.headerTitle}>Smartwatch Health</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Smartwatch Integration</Text>
          <Text style={styles.infoText}>
            • Heart Rate monitoring{'\n'}
            • Blood Pressure (if supported){'\n'}
            • Watch Removed Alert → notify family{'\n'}
            • Step count & calories{'\n'}
            • Integration: BLE, Health Connect, WearOS API
          </Text>
        </View>

        {!isConnected ? (
          <TouchableOpacity
            style={styles.connectButton}
            onPress={handleConnectWatch}
          >
            <Text style={styles.connectButtonIcon}>⌚</Text>
            <Text style={styles.connectButtonText}>Connect Smartwatch</Text>
            <Text style={styles.connectButtonSubtext}>
              Connect via BLE, Health Connect, or WearOS
            </Text>
          </TouchableOpacity>
        ) : (
          <>
            <View style={styles.connectionStatus}>
              <View style={styles.statusIndicator}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Connected</Text>
              </View>
              <TouchableOpacity
                style={styles.disconnectButton}
                onPress={handleDisconnect}
              >
                <Text style={styles.disconnectButtonText}>Disconnect</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.healthDataContainer}>
              <View style={styles.healthCard}>
                <Text style={styles.healthIcon}>❤️</Text>
                <Text style={styles.healthLabel}>Heart Rate</Text>
                <Text style={styles.healthValue}>
                  {healthData.heartRate ? `${healthData.heartRate} bpm` : '--'}
                </Text>
              </View>

              <View style={styles.healthCard}>
                <Text style={styles.healthIcon}>🩺</Text>
                <Text style={styles.healthLabel}>Blood Pressure</Text>
                <Text style={styles.healthValue}>
                  {healthData.bloodPressure || '--'}
                </Text>
              </View>

              <View style={styles.healthCard}>
                <Text style={styles.healthIcon}>👟</Text>
                <Text style={styles.healthLabel}>Steps</Text>
                <Text style={styles.healthValue}>
                  {healthData.steps ? healthData.steps.toLocaleString() : '--'}
                </Text>
              </View>

              <View style={styles.healthCard}>
                <Text style={styles.healthIcon}>🔥</Text>
                <Text style={styles.healthLabel}>Calories</Text>
                <Text style={styles.healthValue}>
                  {healthData.calories ? `${healthData.calories} kcal` : '--'}
                </Text>
              </View>
            </View>

            {healthData.watchRemoved && (
              <View style={styles.alertCard}>
                <Text style={styles.alertIcon}>⚠️</Text>
                <Text style={styles.alertTitle}>Watch Removed</Text>
                <Text style={styles.alertText}>
                  Alert has been sent to your family dashboard
                </Text>
              </View>
            )}
          </>
        )}

        <View style={styles.noteCard}>
          <Text style={styles.noteTitle}>ℹ️ Integration Options</Text>
          <Text style={styles.noteText}>
            • BLE (Bluetooth Low Energy) - Simple connection{'\n'}
            • Health Connect - Powerful Android health data sync{'\n'}
            • WearOS API - For WearOS smartwatches{'\n'}
            • Watch removal detection sends alerts to family
          </Text>
        </View>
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
    color: '#00BCD4',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0097A7',
  },
  headerPlaceholder: {
    width: 60,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#E0F7FA',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#00BCD4',
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0097A7',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 24,
  },
  connectButton: {
    backgroundColor: '#FFFFFF',
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#00BCD4',
    borderStyle: 'dashed',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  connectButtonIcon: {
    fontSize: 48,
    marginBottom: 10,
  },
  connectButtonText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#00BCD4',
    marginBottom: 8,
  },
  connectButtonSubtext: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  connectionStatus: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4CAF50',
    marginRight: 10,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  disconnectButton: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    backgroundColor: '#F44336',
    borderRadius: 8,
  },
  disconnectButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  healthDataContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  healthCard: {
    backgroundColor: '#FFFFFF',
    flex: 1,
    minWidth: '47%',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 15,
    marginHorizontal: 7.5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  healthIcon: {
    fontSize: 32,
    marginBottom: 10,
  },
  healthLabel: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 8,
  },
  healthValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
  },
  alertCard: {
    backgroundColor: '#FFEBEE',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#F44336',
    alignItems: 'center',
  },
  alertIcon: {
    fontSize: 32,
    marginBottom: 10,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#C62828',
    marginBottom: 5,
  },
  alertText: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  noteCard: {
    backgroundColor: '#E3F2FD',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1976D2',
    marginBottom: 8,
  },
  noteText: {
    fontSize: 14,
    color: '#1976D2',
    lineHeight: 20,
  },
});

