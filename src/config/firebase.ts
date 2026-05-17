import firebase from '@react-native-firebase/app';
import '@react-native-firebase/auth';
import '@react-native-firebase/firestore';

// Firebase is auto-initialized from google-services.json on Android.
// This file ensures all modules are imported and available.

export const auth = firebase.auth();
export const firestore = firebase.firestore();

// Enable Firestore offline persistence (enabled by default on mobile,
// but we explicitly confirm it here).
firestore.settings({
  persistence: true,
});

export default firebase;
