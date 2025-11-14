import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { database } from '../config/firebase';
import { ref, get, set, push, remove, update } from 'firebase/database';
import { getPatientId, clearPatientId } from '../utils/patient';
import { getData, setDataAtPath, pushData, removeData, updateData, objectToArray } from '../utils/firebase-helpers';

export default function SettingsScreen({ navigation }) {
  const [homeLocation, setHomeLocation] = useState({
    latitude: '',
    longitude: '',
    address: '',
  });
  const [secondaryLocations, setSecondaryLocations] = useState([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [watchConnected, setWatchConnected] = useState(false);
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [newLocationAddress, setNewLocationAddress] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setIsLoading(true);
      const patientId = await getPatientId();
      if (!patientId) {
        setIsLoading(false);
        return;
      }

      // Load patient locations
      const locationsData = await getData(`patient_locations/${patientId}`);
      if (locationsData) {
        const locations = objectToArray(locationsData).filter(loc => loc.is_active !== false);
        const home = locations.find((loc) => loc.location_type === 'home');
        const secondary = locations.filter((loc) => loc.location_type === 'secondary_safe');

        if (home) {
          setHomeLocation({
            latitude: home.latitude?.toString() || '',
            longitude: home.longitude?.toString() || '',
            address: home.address || '',
          });
        }

        setSecondaryLocations(
          secondary.map((loc) => ({
            id: loc.id,
            address: loc.address,
          }))
        );
      }

      // Load settings
      const settingsData = await getData(`patient_settings/${patientId}`);
      if (settingsData) {
        setNotificationsEnabled(settingsData.notifications_enabled ?? true);
        setWatchConnected(settingsData.watch_connected ?? false);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveHomeLocation = async () => {
    if (!homeLocation.address.trim()) {
      Alert.alert('Error', 'Please enter home address');
      return;
    }

    try {
      setIsSaving(true);
      const patientId = await getPatientId();
      if (!patientId) {
        Alert.alert('Error', 'Patient ID not found');
        setIsSaving(false);
        return;
      }

      // Get existing locations to deactivate old home location
      const locationsData = await getData(`patient_locations/${patientId}`);
      if (locationsData) {
        const locations = objectToArray(locationsData);
        for (const loc of locations) {
          if (loc.location_type === 'home' && loc.is_active !== false) {
            await updateData(`patient_locations/${patientId}/${loc.id}`, { is_active: false });
          }
        }
      }

      // Create new home location
      const locationData = {
        patient_id: patientId,
        location_type: 'home',
        address: homeLocation.address.trim(),
        latitude: homeLocation.latitude ? parseFloat(homeLocation.latitude) : null,
        longitude: homeLocation.longitude ? parseFloat(homeLocation.longitude) : null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      await pushData(`patient_locations/${patientId}`, locationData);
      Alert.alert('Success', 'Home location saved successfully!');
    } catch (error) {
      console.error('Error in handleSaveHomeLocation:', error);
      Alert.alert('Error', `Failed to save home location: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSecondaryLocation = () => {
    setShowAddLocation(true);
  };

  const handleSaveNewLocation = async () => {
    if (!newLocationAddress.trim()) {
      Alert.alert('Error', 'Please enter an address');
      return;
    }

    try {
      setIsSaving(true);
      const patientId = await getPatientId();
      if (!patientId) {
        Alert.alert('Error', 'Patient ID not found');
        setIsSaving(false);
        return;
      }

      const locationData = {
        patient_id: patientId,
        location_type: 'secondary_safe',
        address: newLocationAddress.trim(),
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const locationId = await pushData(`patient_locations/${patientId}`, locationData);
      
      setSecondaryLocations([
        ...secondaryLocations,
        { id: locationId, address: newLocationAddress.trim() },
      ]);
      setNewLocationAddress('');
      setShowAddLocation(false);
      Alert.alert('Success', 'Secondary location added successfully!');
    } catch (error) {
      console.error('Error in handleSaveNewLocation:', error);
      Alert.alert('Error', `Failed to save location: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelAddLocation = () => {
    setNewLocationAddress('');
    setShowAddLocation(false);
  };

  const handleRemoveSecondaryLocation = (id) => {
    Alert.alert(
      'Remove Location',
      'Are you sure you want to remove this location?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const patientId = await getPatientId();
              if (!patientId) {
                Alert.alert('Error', 'Patient ID not found');
                return;
              }

              await updateData(`patient_locations/${patientId}/${id}`, { 
                is_active: false,
                updated_at: new Date().toISOString(),
              });

              setSecondaryLocations(
                secondaryLocations.filter((loc) => loc.id !== id)
              );
              Alert.alert('Success', 'Location removed successfully!');
            } catch (error) {
              console.error('Error in handleRemoveSecondaryLocation:', error);
              Alert.alert('Error', `Failed to remove location: ${error.message}`);
            }
          },
        },
      ]
    );
  };

  const handleNotificationsToggle = async (value) => {
    setNotificationsEnabled(value);
    try {
      const patientId = await getPatientId();
      if (!patientId) return;

      const settingsRef = ref(database, `patient_settings/${patientId}`);
      const snapshot = await get(settingsRef);
      const existingData = snapshot.exists() ? snapshot.val() : {};
      
      await setDataAtPath(`patient_settings/${patientId}`, {
        ...existingData,
        patient_id: patientId,
        notifications_enabled: value,
        updated_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in handleNotificationsToggle:', error);
      setNotificationsEnabled(!value); // Revert on error
    }
  };

  const handleConnectWatch = () => {
    navigation.navigate('Smartwatch');
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await clearPatientId();
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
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
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#607D8B" />
            <Text style={styles.loadingText}>Loading settings...</Text>
          </View>
        ) : (
          <>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏠 Home Location</Text>
          <View style={styles.inputCard}>
            <Text style={styles.inputLabel}>Address</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter home address"
              placeholderTextColor="#999"
              value={homeLocation.address}
              onChangeText={(text) =>
                setHomeLocation({ ...homeLocation, address: text })
              }
            />
            <Text style={styles.inputLabel}>Latitude (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 28.7041"
              placeholderTextColor="#999"
              value={homeLocation.latitude}
              onChangeText={(text) =>
                setHomeLocation({ ...homeLocation, latitude: text })
              }
              keyboardType="numeric"
            />
            <Text style={styles.inputLabel}>Longitude (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 77.1025"
              placeholderTextColor="#999"
              value={homeLocation.longitude}
              onChangeText={(text) =>
                setHomeLocation({ ...homeLocation, longitude: text })
              }
              keyboardType="numeric"
            />
            <TouchableOpacity
              style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
              onPress={handleSaveHomeLocation}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>Save Home Location</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Secondary Safe Locations</Text>
          {!showAddLocation ? (
            <TouchableOpacity
              style={styles.addButton}
              onPress={handleAddSecondaryLocation}
            >
              <Text style={styles.addButtonText}>+ Add Safe Location</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.addLocationCard}>
              <Text style={styles.inputLabel}>Enter Safe Location Address</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter address for secondary safe location"
                placeholderTextColor="#999"
                value={newLocationAddress}
                onChangeText={setNewLocationAddress}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
              <View style={styles.addLocationButtons}>
                <TouchableOpacity
                  style={[styles.cancelButton, { marginRight: 10 }]}
                  onPress={handleCancelAddLocation}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveLocationButton, isSaving && styles.saveLocationButtonDisabled]}
                  onPress={handleSaveNewLocation}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveLocationButtonText}>Add</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
          {secondaryLocations.length === 0 && !showAddLocation ? (
            <Text style={styles.emptyText}>No secondary locations added</Text>
          ) : (
            secondaryLocations.map((location) => (
              <View key={location.id} style={styles.locationItem}>
                <Text style={styles.locationText}>{location.address}</Text>
                <TouchableOpacity
                  onPress={() => handleRemoveSecondaryLocation(location.id)}
                >
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⌚ Smartwatch</Text>
          <TouchableOpacity
            style={styles.watchButton}
            onPress={handleConnectWatch}
          >
            <Text style={styles.watchButtonText}>
              {watchConnected ? 'Manage Smartwatch' : 'Connect Smartwatch'}
            </Text>
            <Text style={styles.watchButtonSubtext}>
              Configure BLE, Health Connect, or WearOS connection
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔔 Notifications</Text>
          <View style={styles.switchCard}>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Enable Notifications</Text>
              <Switch
                value={notificationsEnabled}
                onValueChange={handleNotificationsToggle}
                trackColor={{ false: '#E0E0E0', true: '#607D8B' }}
                thumbColor={notificationsEnabled ? '#FFFFFF' : '#F4F3F4'}
              />
            </View>
            <Text style={styles.switchDescription}>
              Receive alerts and reminders from family dashboard
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
          >
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoBoxText}>
            ℹ️ All settings are saved to your account and synced with Firebase.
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
    color: '#607D8B',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#37474F',
  },
  headerPlaceholder: {
    width: 60,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 15,
  },
  inputCard: {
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
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    fontSize: 18,
    color: '#333333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FAFAFA',
  },
  saveButton: {
    backgroundColor: '#607D8B',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  addButton: {
    backgroundColor: '#607D8B',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 16,
    color: '#999999',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 20,
  },
  locationItem: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  locationText: {
    fontSize: 16,
    color: '#333333',
    flex: 1,
  },
  removeText: {
    fontSize: 14,
    color: '#F44336',
    fontWeight: '600',
  },
  watchButton: {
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
  watchButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 5,
  },
  watchButtonSubtext: {
    fontSize: 14,
    color: '#666666',
  },
  switchCard: {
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
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  switchLabel: {
    fontSize: 18,
    color: '#333333',
    fontWeight: '500',
  },
  switchDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
  },
  logoutButton: {
    backgroundColor: '#F44336',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  logoutButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  infoBox: {
    backgroundColor: '#E3F2FD',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  infoBoxText: {
    fontSize: 14,
    color: '#1976D2',
    textAlign: 'center',
    lineHeight: 20,
  },
  addLocationCard: {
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
  addLocationButtons: {
    flexDirection: 'row',
    marginTop: 15,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#E0E0E0',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#333333',
    fontSize: 16,
    fontWeight: '600',
  },
  saveLocationButton: {
    flex: 1,
    backgroundColor: '#607D8B',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveLocationButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  saveLocationButtonDisabled: {
    opacity: 0.6,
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

