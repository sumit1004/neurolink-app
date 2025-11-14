# Setup Instructions

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start Expo:**
   ```bash
   npm start
   ```

3. **Open on your device:**
   - **iOS**: Open Camera app and scan the QR code
   - **Android**: Open Expo Go app and scan the QR code

## Troubleshooting

If the app preview is not showing:

1. **Clear cache and reinstall:**
   ```bash
   npm start -- --clear
   ```

2. **Delete node_modules and reinstall:**
   ```bash
   rm -rf node_modules
   npm install
   ```

3. **Make sure you have:**
   - Latest Expo Go app installed on your device
   - Same WiFi network for device and computer
   - Expo CLI installed globally: `npm install -g expo-cli`

4. **Check Expo version:**
   ```bash
   expo --version
   ```

## Important Notes

- The app requires biometric authentication (fingerprint/Face ID) to be set up on your device
- Make sure your device supports biometric authentication
- For Android: Requires Android 6.0 (API level 23) or higher
- For iOS: Requires iOS 11.0 or higher

