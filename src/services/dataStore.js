import { useEffect, useState } from 'react';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  onSnapshot,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { SEED_DATA } from './seedData';

const STORAGE_PREFIX = 'fa_ffa_v2_';
const listeners = new Map();

function getStorageKey(name) {
  return `${STORAGE_PREFIX}${name}`;
}

function readLocalCollection(name) {
  try {
    const raw = localStorage.getItem(getStorageKey(name));
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn(`Failed reading ${name} from localStorage`, e);
  }
  const seeded = SEED_DATA[name] ? JSON.parse(JSON.stringify(SEED_DATA[name])) : [];
  try {
    localStorage.setItem(getStorageKey(name), JSON.stringify(seeded));
  } catch {
    // ignore storage quota errors
  }
  return seeded;
}

function writeLocalCollection(name, items) {
  localStorage.setItem(getStorageKey(name), JSON.stringify(items));
  const subs = listeners.get(name);
  if (subs) {
    subs.forEach((cb) => cb(items));
  }
}

export function resetDemoData() {
  Object.keys(SEED_DATA).forEach((name) => {
    localStorage.removeItem(getStorageKey(name));
    const fresh = readLocalCollection(name);
    const subs = listeners.get(name);
    if (subs) subs.forEach((cb) => cb(fresh));
  });
}

export async function addRecord(collectionName, data) {
  const payload = {
    ...data,
    createdAt: data.createdAt || new Date().toISOString(),
  };

  if (isFirebaseConfigured && db) {
    const ref = await addDoc(collection(db, collectionName), payload);
    return { id: ref.id, ...payload };
  }

  const items = readLocalCollection(collectionName);
  const newItem = {
    id: `${collectionName}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ...payload,
  };
  writeLocalCollection(collectionName, [newItem, ...items]);
  return newItem;
}

export async function setRecord(collectionName, id, data) {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, collectionName, id), data, { merge: true });
    return { id, ...data };
  }

  const items = readLocalCollection(collectionName);
  const exists = items.some((item) => item.id === id);
  const updated = exists
    ? items.map((item) => (item.id === id ? { ...item, ...data, id } : item))
    : [{ id, ...data }, ...items];
  writeLocalCollection(collectionName, updated);
  return { id, ...data };
}

export async function updateRecord(collectionName, id, updates) {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, collectionName, id), updates);
    return;
  }

  const items = readLocalCollection(collectionName);
  const next = items.map((item) => (item.id === id ? { ...item, ...updates } : item));
  writeLocalCollection(collectionName, next);
}

export async function deleteRecord(collectionName, id) {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, collectionName, id));
    return;
  }

  const items = readLocalCollection(collectionName);
  writeLocalCollection(
    collectionName,
    items.filter((item) => item.id !== id)
  );
}

export function useCollection(collectionName) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sanitize = (items) =>
      collectionName === 'users'
        ? items.filter((item) => item.role !== 'declined')
        : items;

    if (isFirebaseConfigured && db) {
      const unsub = onSnapshot(
        collection(db, collectionName),
        (snapshot) => {
          const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          setData(sanitize(docs));
          setLoading(false);
        },
        (err) => {
          console.error(`Firestore error on ${collectionName}:`, err);
          setLoading(false);
        }
      );
      return unsub;
    }

    // Local Demo Mode
    const initial = readLocalCollection(collectionName);
    setData(sanitize(initial));
    setLoading(false);

    if (!listeners.has(collectionName)) {
      listeners.set(collectionName, new Set());
    }
    const cb = (nextItems) => setData(sanitize([...nextItems]));
    listeners.get(collectionName).add(cb);

    return () => {
      listeners.get(collectionName)?.delete(cb);
    };
  }, [collectionName]);

  return {
    data,
    loading,
    add: (payload) => addRecord(collectionName, payload),
    update: (id, updates) => updateRecord(collectionName, id, updates),
    remove: (id) => deleteRecord(collectionName, id),
    set: (id, payload) => setRecord(collectionName, id, payload),
  };
}
