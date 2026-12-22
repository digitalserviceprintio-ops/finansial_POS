import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import {
  getFirestore,
  initializeFirestore,
  setLogLevel,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  collection,
  query,
  where,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { AuthUser, DeviceSession } from '../types';

// Suppress benign connection retry diagnostics in iframe/sandbox preview
setLogLevel('silent');

// Initialize Firebase App
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Configure Firestore with forced long polling for reliable connection in iframes and reverse proxies
const rawDbId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
const dbId = rawDbId && rawDbId !== '(default)' && rawDbId.trim() !== '' ? rawDbId.trim() : undefined;

let firestoreInstance;
try {
  firestoreInstance = dbId
    ? initializeFirestore(app, { experimentalForceLongPolling: true }, dbId)
    : initializeFirestore(app, { experimentalForceLongPolling: true });
} catch {
  try {
    firestoreInstance = dbId ? getFirestore(app, dbId) : getFirestore(app);
  } catch {
    firestoreInstance = getFirestore(app);
  }
}

export const db = firestoreInstance;
export const auth = getAuth(app);
export const storage = getStorage(app);
export { firebaseConfig };

export const ADMIN_EMAIL = 'digitalserviceprint.io@gmail.com';

export function isCurrentUserFirebaseAdmin(): boolean {
  return Boolean(
    auth.currentUser &&
      auth.currentUser.emailVerified &&
      auth.currentUser.email?.toLowerCase() === ADMIN_EMAIL
  );
}

export async function signInWithGoogleFirebase() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}

export async function signOutFirebase() {
  await signOut(auth);
}

// Validate Connection to Firestore on boot when authenticated
export async function testConnection() {
  if (!auth.currentUser) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

// Safe connectivity check without forcing disruptive server probes
export async function testFirestoreConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }
  return true;
}

// Error handling conforming to firebase-skill
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errMsg = error instanceof Error ? error.message : String(error);
  const errCode = (error as { code?: string })?.code;

  // Handle expected offline, network unavailability, missing document, or permission restrictions gracefully without crashing
  if (
    errCode === 'unavailable' ||
    errCode === 'permission-denied' ||
    errCode === 'not-found' ||
    errMsg.includes('unavailable') ||
    errMsg.includes('offline') ||
    errMsg.includes('Failed to get document') ||
    errMsg.includes('Missing or insufficient permissions') ||
    errMsg.includes('permission-denied') ||
    errMsg.includes('No document to update') ||
    errMsg.includes('NOT_FOUND')
  ) {
    console.warn(`Firestore local/offline fallback active: ${operationType} on ${path}. (${errMsg})`);
    return;
  }

  const errInfo = {
    error: errMsg,
    operationType,
    path,
    isAuthenticated: Boolean(auth.currentUser),
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
}

// Sanitize doc ID from email/id
export function getUserDocId(userOrEmail: string): string {
  return userOrEmail.toLowerCase().trim().replace(/[^a-zA-Z0-9_-]/g, '_');
}

/**
 * Fetch registered users scoped to the authenticated owner (or all for verified admin)
 */
export async function fetchRegisteredUsersFromFirestore(): Promise<AuthUser[] | null> {
  if (!auth.currentUser) return null;
  const path = 'registered_users';
  try {
    const colRef = collection(db, path);
    const q = isCurrentUserFirebaseAdmin()
      ? colRef
      : query(colRef, where('ownerUid', '==', auth.currentUser.uid));
    const snap = await getDocs(q);
    const users: AuthUser[] = [];
    snap.forEach((d) => {
      const data = d.data() as AuthUser;
      if (data && (data.email || data.phone) && data.id !== 'connection_probe') {
        users.push(data);
      }
    });
    return users;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return null;
  }
}

/**
 * Save / Update a registered user in Firestore (requires authenticated Firebase session)
 */
export async function saveUserToFirestore(user: AuthUser): Promise<boolean> {
  if (!auth.currentUser) return false;
  const docId = getUserDocId(user.email || user.id);
  const path = `registered_users/${docId}`;
  try {
    const { password: _dropPlain, ...safeUser } = user;
    const payload = {
      ...safeUser,
      ownerUid: auth.currentUser.uid,
      email: (user.email || auth.currentUser.email || '').toLowerCase().trim(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'registered_users', docId), payload, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

/**
 * Get specific user from Firestore by email
 */
export async function getUserFromFirestoreByEmail(email: string): Promise<AuthUser | null> {
  if (!auth.currentUser) return null;
  const docId = getUserDocId(email);
  const path = `registered_users/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'registered_users', docId));
    if (snap.exists()) {
      return snap.data() as AuthUser;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

/**
 * Get specific user from Firestore by phone or email
 */
export async function getUserFromFirestoreByPhoneOrEmail(identifier: string): Promise<AuthUser | null> {
  if (!auth.currentUser) return null;
  const cleanPhone = (identifier || '').replace(/[^0-9]/g, '');
  const emailMatch = await getUserFromFirestoreByEmail(identifier);
  if (emailMatch) return emailMatch;

  // Direct lookup by phone document ID
  if (cleanPhone) {
    try {
      const phoneSnap = await getDoc(doc(db, 'registered_users', cleanPhone));
      if (phoneSnap.exists()) {
        return phoneSnap.data() as AuthUser;
      }
    } catch {
      // ignore
    }
  }

  const all = await fetchRegisteredUsersFromFirestore();
  if (all && all.length > 0) {
    return (
      all.find((u) => {
        const uPhoneClean = (u.phone || '').replace(/[^0-9]/g, '');
        return (
          u.email.toLowerCase() === identifier.toLowerCase().trim() ||
          (cleanPhone.length >= 8 && uPhoneClean.includes(cleanPhone.slice(-8)))
        );
      }) || null
    );
  }
  return null;
}

/**
 * Update active device session for a user in Firestore
 * Uses setDoc with merge: true to avoid "No document to update" error
 */
export async function setUserActiveSessionInFirestore(
  identifier: string,
  session: DeviceSession
): Promise<boolean> {
  if (!auth.currentUser) return false;
  const docId = getUserDocId(identifier);
  const path = `registered_users/${docId}`;
  try {
    await setDoc(
      doc(db, 'registered_users', docId),
      {
        ownerUid: auth.currentUser.uid,
        activeSession: session,
        lastLoginAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    return false;
  }
}

/**
 * Clear active session on logout
 */
export async function clearUserActiveSessionInFirestore(identifier: string): Promise<boolean> {
  if (!auth.currentUser) return false;
  const docId = getUserDocId(identifier);
  const path = `registered_users/${docId}`;
  try {
    await setDoc(
      doc(db, 'registered_users', docId),
      {
        activeSession: null,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    return false;
  }
}

/**
 * Real-time listener on active session for currently logged-in user
 */
export function subscribeToUserSession(
  email: string,
  onSessionChange: (session: DeviceSession | null) => void
): Unsubscribe {
  if (!auth.currentUser) {
    return () => {};
  }
  const docId = getUserDocId(email);
  const path = `registered_users/${docId}`;
  return onSnapshot(
    doc(db, 'registered_users', docId),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as AuthUser;
        onSessionChange(data.activeSession || null);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

/**
 * Save scheduled cloud backup snapshot to Firestore (scoped to ownerUid)
 */
export async function saveBackupToFirestore(backupId: string, backupData: Record<string, unknown>): Promise<boolean> {
  if (!auth.currentUser) return false;
  const path = `scheduled_backups/${backupId}`;
  try {
    const payload: Record<string, unknown> = {
      id: backupId,
      ownerUid: auth.currentUser.uid,
      createdAt: String(backupData.createdAt || new Date().toISOString()),
      savedAt: new Date().toISOString(),
      backupType: String(backupData.backupType || 'SCHEDULED'),
      recordCount: typeof backupData.recordCount === 'number' ? backupData.recordCount : 0,
    };
    if (typeof backupData.storeName === 'string') {
      payload.storeName = backupData.storeName.slice(0, 150);
    }
    if (typeof backupData.sizeBytes === 'number') {
      payload.sizeBytes = backupData.sizeBytes;
    }
    await setDoc(doc(db, 'scheduled_backups', backupId), payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

/**
 * Fetch scheduled backups list scoped to authenticated owner (or all for verified admin)
 */
export async function fetchBackupsFromFirestore(): Promise<Record<string, unknown>[] | null> {
  if (!auth.currentUser) return null;
  const path = 'scheduled_backups';
  try {
    const colRef = collection(db, path);
    const q = isCurrentUserFirebaseAdmin()
      ? colRef
      : query(colRef, where('ownerUid', '==', auth.currentUser.uid));
    const snap = await getDocs(q);
    const backups: Record<string, unknown>[] = [];
    snap.forEach((d) => {
      backups.push({ id: d.id, ...d.data() });
    });
    return backups;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return null;
  }
}
