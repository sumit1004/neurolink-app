import { database } from '../config/firebase';
import { ref, get, set, push, remove, update, onValue, off, orderByChild, query, limitToLast, equalTo } from 'firebase/database';

// Helper functions for Firebase operations

// Get data from a path
export const getData = async (path) => {
  try {
    const dataRef = ref(database, path);
    const snapshot = await get(dataRef);
    if (snapshot.exists()) {
      return snapshot.val();
    }
    return null;
  } catch (error) {
    console.error('Error getting data from Firebase:', error);
    throw error;
  }
};

// Set data at a path (overwrites existing data)
export const setDataAtPath = async (path, data) => {
  try {
    const dataRef = ref(database, path);
    await set(dataRef, data);
    return true;
  } catch (error) {
    console.error('Error setting data in Firebase:', error);
    throw error;
  }
};

// Push data to a path (generates unique key)
export const pushData = async (path, data) => {
  try {
    const dataRef = ref(database, path);
    const newRef = push(dataRef);
    await set(newRef, data);
    return newRef.key; // Return the generated key
  } catch (error) {
    console.error('Error pushing data to Firebase:', error);
    throw error;
  }
};

// Update data at a path
export const updateData = async (path, updates) => {
  try {
    const dataRef = ref(database, path);
    await update(dataRef, updates);
    return true;
  } catch (error) {
    console.error('Error updating data in Firebase:', error);
    throw error;
  }
};

// Remove data at a path
export const removeData = async (path) => {
  try {
    const dataRef = ref(database, path);
    await remove(dataRef);
    return true;
  } catch (error) {
    console.error('Error removing data from Firebase:', error);
    throw error;
  }
};

// Get data by patient ID
export const getDataByPatientId = async (basePath, patientId) => {
  try {
    const path = `${basePath}/${patientId}`;
    return await getData(path);
  } catch (error) {
    console.error('Error getting data by patient ID:', error);
    throw error;
  }
};

// Convert Firebase snapshot to array
export const snapshotToArray = (snapshot) => {
  if (!snapshot || !snapshot.exists()) {
    return [];
  }
  const data = snapshot.val();
  return Object.keys(data).map((key) => ({
    id: key,
    ...data[key],
  }));
};

// Convert Firebase object to array
export const objectToArray = (obj) => {
  if (!obj) return [];
  return Object.keys(obj).map((key) => ({
    id: key,
    ...obj[key],
  }));
};

