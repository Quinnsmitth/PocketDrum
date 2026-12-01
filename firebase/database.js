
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
} from 'firebase/firestore';

import { auth, db } from './config';

// Get the logged-in user's pattern collection.
function getPatternCollection() {
  const user = auth.currentUser;

  if (!user) {
    throw new Error('You must be logged in.');
  }

  return collection(db, 'users', user.uid, 'patterns');
}

// Convert the 2D pattern array into an object Firestore supports.
function preparePattern(pattern) {
  return {
    ...pattern,
    pattern: Object.fromEntries(
      pattern.pattern.map((row, index) => [
        `row${index}`,
        [...row],
      ])
    ),
  };
}

// Convert the Firestore object back into a 2D array.
function restorePattern(data) {
  if (!data.pattern || Array.isArray(data.pattern)) {
    return data;
  }

  const rows = Object.keys(data.pattern)
    .filter((key) => /^row\d+$/.test(key))
    .sort((a, b) => {
      return Number(a.replace('row', '')) -
        Number(b.replace('row', ''));
    })
    .map((key) => data.pattern[key]);

  return {
    ...data,
    pattern: rows,
  };
}

// Save a new pattern.
export async function savePattern(pattern) {
  const patternsRef = getPatternCollection();
  const patternRef = doc(patternsRef);

  await setDoc(patternRef, {
    ...preparePattern(pattern),
    id: patternRef.id,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return patternRef.id;
}

// Get all patterns.
export async function getPatterns() {
  const patternsRef = getPatternCollection();

  const q = query(patternsRef, orderBy('updatedAt', 'desc'));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((document) =>
    restorePattern({
      ...document.data(),
      id: document.id,
    })
  );
}

// Get one pattern.
export async function getPatternById(patternId) {
  const patternsRef = getPatternCollection();

  const snapshot = await getDoc(doc(patternsRef, patternId));

  if (!snapshot.exists()) {
    return null;
  }

  return restorePattern({
    ...snapshot.data(),
    id: snapshot.id,
  });
}

// Update a pattern.
export async function updatePattern(patternId, updates) {
  const patternsRef = getPatternCollection();

  await updateDoc(doc(patternsRef, patternId), {
    ...preparePattern(updates),
    updatedAt: serverTimestamp(),
  });
}

// Delete a pattern.
export async function deletePattern(patternId) {
  const patternsRef = getPatternCollection();

  await deleteDoc(doc(patternsRef, patternId));
}
