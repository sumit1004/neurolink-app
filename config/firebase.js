import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

// Your Firebase configuration
// Replace these with your actual Firebase config
// Get this from Firebase Console > Project Settings > General > Your apps > Config
const firebaseConfig = {
    apiKey: "AIzaSyDujCfQr_WxcIYHX5XQbP6fORj5TpWF47g",
    authDomain: "neurolink-e97c9.firebaseapp.com",
    databaseURL: "https://neurolink-e97c9-default-rtdb.firebaseio.com",
    projectId: "neurolink-e97c9",
    storageBucket: "neurolink-e97c9.firebasestorage.app",
    messagingSenderId: "564706355288",
    appId: "1:564706355288:web:378e0c3b574e1025de022d",
    measurementId: "G-1BFP34SX01"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Realtime Database
export const database = getDatabase(app);

export default app;

