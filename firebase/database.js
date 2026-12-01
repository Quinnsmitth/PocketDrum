
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";

import { auth, db } from "./config";

// Get the logged-in user's pattern collection.
function getPatternCollection() {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("You must be logged in.");
  }

  return collection(db, "users", user.uid, "patterns");
}

// Save a new pattern.
export async function savePattern(pattern) {
  const patternsRef = getPatternCollection();

  const patternId = doc(patternsRef).id;

  await setDoc(doc(patternsRef, patternId), {
    ...pattern,
    id: patternId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return patternId;
}

// Get all patterns.
export async function getPatterns() {
  const patternsRef = getPatternCollection();

  const q = query(patternsRef, orderBy("updatedAt", "desc"));

  const snapshot = await getDocs(q);

  return snapshot.docs.map(document => ({
    ...document.data(),
    id: document.id,
  }));
}

// Get one pattern.
export async function getPatternById(patternId) {
  const patternsRef = getPatternCollection();

  const snapshot = await getDoc(doc(patternsRef, patternId));

  if (!snapshot.exists()) return null;

  return {
    ...snapshot.data(),
    id: snapshot.id,
  };
}

// Update a pattern.
export async function updatePattern(patternId, updates) {
  const patternsRef = getPatternCollection();

  await updateDoc(doc(patternsRef, patternId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// Delete a pattern.
export async function deletePattern(patternId) {
  const patternsRef = getPatternCollection();

  await deleteDoc(doc(patternsRef, patternId));
}
