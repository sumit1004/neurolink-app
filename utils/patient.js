import AsyncStorage from '@react-native-async-storage/async-storage';
import { database } from '../config/firebase';
import { ref, get, set, push } from 'firebase/database';

const PATIENT_ID_KEY = '@patient_id';

// Get or create patient ID
export const getPatientId = async () => {
  try {
    let patientId = await AsyncStorage.getItem(PATIENT_ID_KEY);
    
    if (patientId) {
      console.log('Using existing patient ID from storage:', patientId);
      return patientId;
    }

    console.log('No patient ID found, checking for existing patient...');
    
    // Try to get existing patient first
    const patientsRef = ref(database, 'patients');
    const snapshot = await get(patientsRef);

    if (snapshot.exists()) {
      const patients = snapshot.val();
      const patientKeys = Object.keys(patients);
      if (patientKeys.length > 0) {
        patientId = patientKeys[0]; // Use first patient's key as ID
        console.log('Found existing patient:', patientId);
        await AsyncStorage.setItem(PATIENT_ID_KEY, patientId);
        return patientId;
      }
    }

    // Create a new patient record
    console.log('Creating new patient...');
    const patientData = {
      name: 'Patient User',
      email: `patient_${Date.now()}@example.com`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    
    console.log('Inserting patient data:', patientData);
    
    // Push to Firebase - this generates a unique ID
    const newPatientRef = push(ref(database, 'patients'));
    patientId = newPatientRef.key; // Get the generated key
    
    await set(newPatientRef, patientData);
    
    if (patientId) {
      console.log('✅ Successfully created new patient:', patientId);
      await AsyncStorage.setItem(PATIENT_ID_KEY, patientId);
      return patientId;
    }

    console.error('❌ No patient ID returned from Firebase');
    return null;
  } catch (error) {
    console.error('Error getting patient ID:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    return null;
  }
};

// Set patient ID (for when user logs in)
export const setPatientId = async (patientId) => {
  try {
    await AsyncStorage.setItem(PATIENT_ID_KEY, patientId);
  } catch (error) {
    console.error('Error setting patient ID:', error);
  }
};

// Clear patient ID (on logout)
export const clearPatientId = async () => {
  try {
    await AsyncStorage.removeItem(PATIENT_ID_KEY);
  } catch (error) {
    console.error('Error clearing patient ID:', error);
  }
};
