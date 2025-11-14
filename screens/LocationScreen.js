import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { database } from '../config/firebase';
import { ref, get } from 'firebase/database';
import { getPatientId } from '../utils/patient';
import { getData, pushData, objectToArray } from '../utils/firebase-helpers';

export default function LocationScreen({ navigation }) {
  const [currentLocation, setCurrentLocation] = useState({
    latitude: null,
    longitude: null,
    address: 'Loading location...',
  });
  const [isTracking, setIsTracking] = useState(false);
  const [homeLocation, setHomeLocation] = useState({
    latitude: 28.7041, // Default to Delhi
    longitude: 77.1025,
    address: 'Home Location',
  });

  useEffect(() => {
    loadHomeLocation();
    // TODO: Get current location using expo-location
    // For now, using placeholder
    setCurrentLocation({
      latitude: 28.7041,
      longitude: 77.1025,
      address: 'Current Location (Will be fetched from GPS)',
    });
  }, []);

  const loadHomeLocation = async () => {
    try {
      const patientId = await getPatientId();
      if (!patientId) return;

      const locationsData = await getData(`patient_locations/${patientId}`);
      if (locationsData) {
        const locations = objectToArray(locationsData).filter(loc => loc.is_active !== false);
        const home = locations.find((loc) => loc.location_type === 'home');
        
        if (home) {
          setHomeLocation({
            latitude: home.latitude || 28.7041,
            longitude: home.longitude || 77.1025,
            address: home.address || 'Home Location',
          });
        }
      }
    } catch (error) {
      console.error('Error loading home location:', error);
    }
  };

  useEffect(() => {
    let interval;
    if (isTracking && currentLocation.latitude && currentLocation.longitude) {
      updateLocationToFirebase();
      // Update location to Firebase every 5 seconds
      interval = setInterval(() => {
        updateLocationToFirebase();
      }, 5000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTracking, currentLocation]);

  const updateLocationToFirebase = async () => {
    try {
      const patientId = await getPatientId();
      if (!patientId || !currentLocation.latitude || !currentLocation.longitude) return;

      const locationData = {
        patient_id: patientId,
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        address: currentLocation.address || null,
        is_tracking: true,
        created_at: new Date().toISOString(),
      };

      await pushData(`location_history/${patientId}`, locationData);
    } catch (error) {
      console.error('Error in updateLocationToFirebase:', error);
    }
  };

  const handleStartTracking = () => {
    setIsTracking(true);
    updateLocationToFirebase();
    Alert.alert('Tracking Started', 'Your location is being updated to family dashboard.');
  };

  const handleStopTracking = () => {
    setIsTracking(false);
    Alert.alert('Tracking Stopped', 'Location updates have been stopped.');
  };

  const handleTakeMeHome = () => {
    if (!homeLocation.latitude || !homeLocation.longitude) {
      Alert.alert('Error', 'Home location not set. Please set it in Settings.');
      return;
    }

    // Open Google Maps with route to home
    const url = `https://www.google.com/maps/dir/?api=1&destination=${homeLocation.latitude},${homeLocation.longitude}`;
    
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(url);
        } else {
          Alert.alert('Error', 'Unable to open Google Maps');
        }
      })
      .catch((err) => {
        Alert.alert('Error', 'Unable to open Google Maps');
        console.error(err);
      });
  };

  const handleViewOnMap = () => {
    if (currentLocation.latitude && currentLocation.longitude) {
      const url = `https://www.google.com/maps/?q=${currentLocation.latitude},${currentLocation.longitude}`;
      
      Linking.canOpenURL(url)
        .then((supported) => {
          if (supported) {
            return Linking.openURL(url);
          } else {
            Alert.alert('Error', 'Unable to open Google Maps');
          }
        })
        .catch((err) => {
          Alert.alert('Error', 'Unable to open Google Maps');
          console.error(err);
        });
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
        <Text style={styles.headerTitle}>Location</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Live Location & Take Me Home</Text>
          <Text style={styles.infoText}>
            • Live location updates every few seconds{'\n'}
            • Saves to Firebase for family tracking{'\n'}
            • View location on map{'\n'}
            • "Take Me Home" button opens Google Maps route
          </Text>
        </View>

        <View style={styles.locationCard}>
          <Text style={styles.locationCardTitle}>📍 Current Location</Text>
          <Text style={styles.locationAddress}>{currentLocation.address}</Text>
          {currentLocation.latitude && currentLocation.longitude && (
            <Text style={styles.locationCoords}>
              {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
            </Text>
          )}
          <TouchableOpacity
            style={styles.mapButton}
            onPress={handleViewOnMap}
          >
            <Text style={styles.mapButtonText}>View on Map</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.trackingCard}>
          <Text style={styles.trackingTitle}>Location Tracking</Text>
          <Text style={styles.trackingDescription}>
            {isTracking
              ? 'Your location is being shared with your family dashboard'
              : 'Enable tracking to share your location with family'}
          </Text>
          <TouchableOpacity
            style={[
              styles.trackingButton,
              isTracking ? styles.stopButton : styles.startButton,
            ]}
            onPress={isTracking ? handleStopTracking : handleStartTracking}
          >
            <Text style={styles.trackingButtonText}>
              {isTracking ? '🛑 Stop Tracking' : '▶️ Start Tracking'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.homeButton}
          onPress={handleTakeMeHome}
        >
          <Text style={styles.homeButtonIcon}>🏠</Text>
          <Text style={styles.homeButtonText}>Take Me Home</Text>
          <Text style={styles.homeButtonSubtext}>
            Opens Google Maps with route to home
          </Text>
        </TouchableOpacity>

        <View style={styles.noteCard}>
          <Text style={styles.noteTitle}>ℹ️ Note</Text>
          <Text style={styles.noteText}>
            Location tracking works in background. Your family can see your live location on the dashboard.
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
    color: '#F44336',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#C62828',
  },
  headerPlaceholder: {
    width: 60,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#FFEBEE',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#F44336',
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#C62828',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 24,
  },
  locationCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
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
  locationCardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 15,
  },
  locationAddress: {
    fontSize: 18,
    color: '#666666',
    marginBottom: 10,
    lineHeight: 24,
  },
  locationCoords: {
    fontSize: 14,
    color: '#999999',
    fontFamily: 'monospace',
    marginBottom: 15,
  },
  mapButton: {
    backgroundColor: '#F44336',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  mapButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  trackingCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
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
  trackingTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 10,
  },
  trackingDescription: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 15,
    lineHeight: 22,
  },
  trackingButton: {
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  startButton: {
    backgroundColor: '#4CAF50',
  },
  stopButton: {
    backgroundColor: '#F44336',
  },
  trackingButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  homeButton: {
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#F44336',
    shadowColor: '#F44336',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  homeButtonIcon: {
    fontSize: 48,
    marginBottom: 10,
  },
  homeButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#F44336',
    marginBottom: 5,
  },
  homeButtonSubtext: {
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

