import {auth, firestore} from '../config/firebase';
import type {UserDoc, UserRole} from '../types';
import firebaseFirestore from '@react-native-firebase/firestore';

export async function signIn(
  email: string,
  password: string,
): Promise<{uid: string}> {
  const credential = await auth.signInWithEmailAndPassword(email, password);
  return {uid: credential.user.uid};
}

export async function signUp(
  email: string,
  password: string,
  name: string,
  role: UserRole = 'user',
  teamId: string | null = null,
): Promise<{uid: string}> {
  const credential = await auth.createUserWithEmailAndPassword(email, password);
  const uid = credential.user.uid;
  const now = firebaseFirestore.FieldValue.serverTimestamp();

  await firestore.collection('users').doc(uid).set({
    uid,
    name,
    email,
    role,
    teamId,
    createdAt: now,
    updatedAt: now,
  });

  return {uid};
}

export async function signOut(): Promise<void> {
  await auth.signOut();
}

export async function getUserDoc(uid: string): Promise<UserDoc | null> {
  const doc = await firestore.collection('users').doc(uid).get();
  if (!doc.exists) {
    return null;
  }
  return doc.data() as UserDoc;
}

export function onAuthStateChanged(
  callback: (user: {uid: string; email: string | null} | null) => void,
): () => void {
  return auth.onAuthStateChanged(firebaseUser => {
    if (firebaseUser) {
      callback({uid: firebaseUser.uid, email: firebaseUser.email});
    } else {
      callback(null);
    }
  });
}
