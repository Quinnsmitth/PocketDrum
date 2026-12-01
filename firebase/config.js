
import { initializeApp, getApp, getApps } from "firebase/app";

import {
  initializeAuth,
  getAuth,
  getReactNativePersistence,
} from "firebase/auth";

import AsyncStorage from "@react-native-async-storage/async-storage";

import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBN0KCppniicAcIpHF27_Mjp1dV3xoJj_0",
  authDomain: "pocketdrum.firebaseapp.com",
  projectId: "pocketdrum",
  storageBucket: "pocketdrum.firebasestorage.app",
  messagingSenderId: "306326817125",
  appId: "1:306326817125:web:7f3a3d7db0efae8cd7f98c",
};

const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApp();

let auth;

try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (error) {
  auth = getAuth(app);
}

const db = getFirestore(app);

export { app, auth, db };
