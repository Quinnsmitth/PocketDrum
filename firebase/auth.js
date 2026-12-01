
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";

import {
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "./config";

// Register a new user
export async function registerUser(email, password, username) {
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password
  );

  const user = userCredential.user;

  await updateProfile(user, {
    displayName: username.trim(),
  });

  await setDoc(doc(db, "users", user.uid), {
    username: username.trim(),
    email: email.trim().toLowerCase(),
    createdAt: serverTimestamp(),
  });

  return user;
}

// Log in
export async function loginUser(email, password) {
  const userCredential = await signInWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password
  );

  return userCredential.user;
}

// Log out
export async function logoutUser() {
  await signOut(auth);
}
