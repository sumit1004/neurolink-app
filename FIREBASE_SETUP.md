# Firebase Realtime Database Setup Guide

This app now uses **Firebase Realtime Database** instead of Supabase. Follow these steps to set up Firebase:

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"** or select an existing project
3. Follow the setup wizard to create your project

## Step 2: Enable Realtime Database

1. In your Firebase project, go to **Realtime Database** in the left sidebar
2. Click **"Create Database"**
3. Choose a location for your database (closest to your users)
4. **IMPORTANT**: Start in **"Test mode"** for initial setup (we'll secure it later)
5. Click **"Enable"**

## Step 3: Get Firebase Configuration

1. In Firebase Console, click the **gear icon** ⚙️ next to "Project Overview"
2. Select **"Project settings"**
3. Scroll down to **"Your apps"** section
4. Click the **Web icon** (`</>`) to add a web app (or use existing)
5. Register your app with a nickname (e.g., "Patient App")
6. Copy the **firebaseConfig** object

## Step 4: Update config/firebase.js

1. Open `config/firebase.js` in your project
2. Replace the placeholder values with your actual Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

## Step 5: Install Firebase Package

Run this command in your project directory:

```bash
npm install firebase
```

## Step 6: Database Rules (Security)

1. In Firebase Console, go to **Realtime Database** → **Rules** tab
2. For testing/development, use these permissive rules:

```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```

⚠️ **Warning**: These rules allow anyone to read/write. For production, you MUST add proper authentication-based rules.

## Step 7: Test the App

1. Run your React Native app: `npm start`
2. Try adding a note or saving a location
3. Check Firebase Console → **Realtime Database** → **Data** tab to see your data appear in real-time!

## Database Structure

The app uses the following structure in Firebase:

```
/
  patients/
    {patientId}/
      name, email, created_at, etc.
  notes/
    {patientId}/
      {noteId}/
        content, created_at, etc.
  chat_messages/
    {patientId}/
      {messageId}/
        message, is_bot, created_at, etc.
  patient_locations/
    {patientId}/
      {locationId}/
        location_type, address, latitude, longitude, etc.
  patient_settings/
    {patientId}/
      notifications_enabled, watch_connected, etc.
  location_history/
    {patientId}/
      {locationId}/
        latitude, longitude, address, created_at, etc.
  health_data/
    {patientId}/
      {dataId}/
        heart_rate, steps, calories, etc.
  medicine_schedule/
    {patientId}/
      {medicineId}/
        name, time, dosage, etc.
  daily_tasks/
    {patientId}/
      {taskId}/
        title, time, completed, etc.
  reminders/
    {patientId}/
      {reminderId}/
        text, time, frequency, etc.
  known_people/
    {patientId}/
      {personId}/
        name, relation, last_conversation_summary, etc.
  unknown_people/
    {patientId}/
      {personId}/
        location_lat, location_lng, alert_sent, etc.
```

## Production Security Rules

For production, use Firebase Authentication and update your rules:

```json
{
  "rules": {
    "patients": {
      "$patientId": {
        ".read": "$patientId === auth.uid",
        ".write": "$patientId === auth.uid"
      }
    },
    "notes": {
      "$patientId": {
        ".read": "$patientId === auth.uid",
        ".write": "$patientId === auth.uid"
      }
    }
    // ... similar rules for other paths
  }
}
```

## Troubleshooting

- **"Permission denied"**: Check your database rules in Firebase Console
- **"Database not found"**: Verify your `databaseURL` in `config/firebase.js`
- **Connection issues**: Ensure your app has internet access and Firebase project is active

## Next Steps

- Set up Firebase Authentication for secure access
- Configure proper security rules for production
- Enable Firebase Analytics (optional)
- Set up Firebase Cloud Messaging for push notifications (optional)

