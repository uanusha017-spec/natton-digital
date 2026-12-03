import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  linkWithCredential,
  onAuthStateChanged,
  reload,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  onSnapshot,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import liveBlogSeed from '../../server/liveBlogSeed.json';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'nattondigital@gmail.com';
const BOOTSTRAPPED_ADMIN_EMAILS = new Set(['uanusha017@gmail.com', 'nattondigital@gmail.com']);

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

const app: FirebaseApp = initializeApp(firebaseConfig);
export const db: Firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth: Auth = getAuth(app);

let authInitialized = false;
const authInitPromise = new Promise<User | null>((resolve) => {
  const unsub = onAuthStateChanged(auth, (user) => {
    if (!authInitialized) {
      authInitialized = true;
      resolve(user);
    }
    unsub();
  });
});

async function waitForAuthUser(): Promise<User | null> {
  if (authInitialized) {
    return auth.currentUser;
  }
  await authInitPromise;
  return auth.currentUser;
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// =========================================================================
// Helpers aligned with firebase-blueprint.json & firestore.rules
// =========================================================================
function newId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeId(raw: string | undefined, fallbackPrefix = 'id'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128);
  return cleaned || `${fallbackPrefix}-${newId()}`.slice(0, 128);
}

function clampStr(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function slugify(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

function stripUndefined(val: unknown): unknown {
  if (val === undefined) return null;
  if (val === null) return null;
  if (val instanceof Date) return val.toISOString();
  if (Array.isArray(val)) {
    return val.map((item) => (item === undefined ? null : stripUndefined(item)));
  }
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out;
  }
  return val;
}

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function detectDevice(): 'desktop' | 'mobile' | 'tablet' {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent.toLowerCase();
  if (/tablet|ipad/.test(ua)) return 'tablet';
  if (/mobile|android|iphone/.test(ua)) return 'mobile';
  return 'desktop';
}

class AdminApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, message: string, code = 'request_failed') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const VALID_CRUD_MODULES = new Set([
  'leads',
  'appointments',
  'availability',
  'pages',
  'services',
  'blog',
  'case-studies',
  'media',
  'free-tools',
  'free-growth-tools',
  'campaigns',
  'seo',
  'analytics',
  'automations',
  'careers',
  'applicants',
  'team',
  'integrations',
  'settings',
]);

const ROLE_PERMISSIONS: Record<string, Record<string, string[]>> = {
  super_admin: Object.fromEntries(
    ['dashboard', ...VALID_CRUD_MODULES].map((m) => [m, ['read', 'write', 'publish', 'export', 'delete']]),
  ),
  content_editor: {
    dashboard: ['read'],
    pages: ['read', 'write'],
    services: ['read', 'write'],
    blog: ['read', 'write'],
    'case-studies': ['read', 'write'],
    media: ['read', 'write'],
  },
  marketing_manager: {
    dashboard: ['read'],
    campaigns: ['read'],
    seo: ['read', 'write'],
    analytics: ['read'],
    'free-tools': ['read', 'write'],
    'free-growth-tools': ['read', 'write'],
    automations: ['read', 'write'],
    integrations: ['read'],
  },
  sales_crm: {
    dashboard: ['read'],
    leads: ['read', 'write', 'export'],
    appointments: ['read', 'write'],
    availability: ['read', 'write'],
  },
  hr_recruiter: {
    dashboard: ['read'],
    careers: ['read', 'write'],
    applicants: ['read', 'write', 'delete'],
  },
  analyst_viewer: {
    dashboard: ['read'],
    campaigns: ['read'],
    analytics: ['read'],
    seo: ['read'],
  },
};

function hasPermission(role: string, moduleId: string, action = 'read'): boolean {
  const mapped = moduleId === 'free-growth-tools' ? 'free-tools' : moduleId === 'availability' ? 'appointments' : moduleId;
  const perms = ROLE_PERMISSIONS[role]?.[mapped];
  return Array.isArray(perms) && perms.includes(action);
}

// =========================================================================
// Auth & Admin Resolution
// =========================================================================
export interface AdminSessionPayload {
  user: {
    id: string;
    email: string;
    displayName: string;
    mfaConfigured: boolean;
  };
  role: string;
  timezone: string;
  workspaceBrand: { brand_color: string };
  environment: string;
  firebaseConnected: boolean;
}

export interface AccountSummary {
  uid: string;
  username: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  isAdmin: boolean;
  adminRole: string | null;
}

const USERNAME_RE = /^[a-z0-9_.\-]{3,40}$/;

function normalizeUsername(raw: unknown): string {
  return String(raw ?? '').trim().toLowerCase().replace(/^@+/, '');
}

function formatAuthError(err: unknown, fallbackMessage: string): AdminApiError {
  if (err instanceof AdminApiError) return err;
  const code = String((err as { code?: string })?.code || '');
  if (code === 'auth/operation-not-allowed') {
    return new AdminApiError(
      400,
      'Email/Password sign-in needs to be enabled once in Firebase Console (Authentication -> Sign-in method -> Email/Password) for project gen-lang-client-0312554238, or sign in with Google below.',
      'auth_provider_disabled',
    );
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return new AdminApiError(
      401,
      'Invalid username/email or password. If this email already uses Google sign-in or an older password, click "Forgot password?" below to set your password, or click "Continue with Google".',
      'invalid_credentials',
    );
  }
  if (code === 'auth/email-already-in-use') {
    return new AdminApiError(409, 'An account with this email already exists. Try signing in instead.', 'email_exists');
  }
  if (code === 'auth/weak-password') {
    return new AdminApiError(400, 'Please choose a stronger password (at least 8 characters).', 'weak_password');
  }
  if (code === 'auth/invalid-email') {
    return new AdminApiError(400, 'Please enter a valid email address.', 'invalid_email');
  }
  if (code === 'auth/too-many-requests') {
    return new AdminApiError(429, 'Too many attempts. Please wait a few minutes and try again.', 'rate_limited');
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new AdminApiError(400, 'Google sign-in was cancelled before completion.', 'popup_closed');
  }
  if (code === 'auth/popup-blocked') {
    return new AdminApiError(400, 'Sign-in popup was blocked by the browser. Allow popups or sign in with username & password.', 'popup_blocked');
  }
  const msg = err instanceof Error ? err.message : String(err || fallbackMessage);
  return new AdminApiError(400, msg || fallbackMessage, code || 'auth_failed');
}

async function resolveEmailForIdentifier(identifierRaw: string): Promise<string> {
  const cleaned = String(identifierRaw || '').trim();
  if (!cleaned) {
    throw new AdminApiError(400, 'Enter your username or email address.', 'missing_identifier');
  }
  if (cleaned.includes('@')) {
    return cleaned.toLowerCase();
  }
  const username = normalizeUsername(cleaned);
  if (!USERNAME_RE.test(username)) {
    throw new AdminApiError(401, 'Invalid username/email or password.', 'invalid_credentials');
  }
  try {
    const snap = await getDoc(doc(db, 'usernames', username));
    if (!snap.exists()) {
      throw new AdminApiError(401, 'Invalid username/email or password.', 'invalid_credentials');
    }
    const data = snap.data() as { email?: string };
    const email = String(data.email || '').trim();
    if (!email) {
      throw new AdminApiError(401, 'Invalid username/email or password.', 'invalid_credentials');
    }
    return email;
  } catch (err) {
    if (err instanceof AdminApiError) throw err;
    handleFirestoreError(err, OperationType.GET, `usernames/${username}`);
  }
}

async function syncUserProfile(
  user: User,
  preferredUsername = '',
  preferredDisplayName = '',
): Promise<{ username: string; displayName: string; email: string }> {
  const profilePath = `user_profiles/${user.uid}`;
  const cleanEmail = clampStr(user.email || `${user.uid}@user.local`, 200);
  const cleanUsername = preferredUsername ? normalizeUsername(preferredUsername) : '';
  const fallbackName = clampStr(
    preferredDisplayName || user.displayName || cleanUsername || cleanEmail.split('@')[0] || 'Member',
    120,
  );

  if (cleanUsername && USERNAME_RE.test(cleanUsername)) {
    const unamePath = `usernames/${cleanUsername}`;
    try {
      const unameSnap = await getDoc(doc(db, 'usernames', cleanUsername));
      if (!unameSnap.exists()) {
        await setDoc(doc(db, 'usernames', cleanUsername), {
          uid: sanitizeId(user.uid, 'user'),
          email: cleanEmail,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, unamePath);
    }
  }

  try {
    const snap = await getDoc(doc(db, 'user_profiles', user.uid));
    if (!snap.exists()) {
      await setDoc(doc(db, 'user_profiles', user.uid), {
        uid: sanitizeId(user.uid, 'user'),
        username: USERNAME_RE.test(cleanUsername) ? cleanUsername : '',
        displayName: fallbackName,
        email: cleanEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        username: USERNAME_RE.test(cleanUsername) ? cleanUsername : '',
        displayName: fallbackName,
        email: cleanEmail,
      };
    }
    const existing = snap.data() as { username?: string; displayName?: string; email?: string };
    const resolvedUsername = String(existing.username || cleanUsername || '');
    const resolvedDisplayName = String(existing.displayName || fallbackName);
    if ((!existing.username && USERNAME_RE.test(cleanUsername)) || (preferredDisplayName && preferredDisplayName !== existing.displayName)) {
      await updateDoc(doc(db, 'user_profiles', user.uid), {
        username: resolvedUsername,
        displayName: preferredDisplayName ? fallbackName : resolvedDisplayName,
        updatedAt: serverTimestamp(),
      });
    }
    return {
      username: resolvedUsername,
      displayName: preferredDisplayName ? fallbackName : resolvedDisplayName,
      email: String(existing.email || cleanEmail),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, profilePath);
  }
}

async function buildAccountSummary(user: User): Promise<AccountSummary> {
  const profile = await syncUserProfile(user);
  const adminIdentity = await resolveAdminIdentity(user);
  return {
    uid: user.uid,
    username: profile.username,
    email: profile.email || user.email || '',
    displayName: profile.displayName,
    emailVerified: true,
    isAdmin: Boolean(adminIdentity),
    adminRole: adminIdentity?.role || null,
  };
}

async function resolveAdminIdentity(user: User | null): Promise<{ uid: string; email: string; displayName: string; role: string } | null> {
  if (!user) return null;
  const email = (user.email || '').trim().toLowerCase();
  const displayName = clampStr(user.displayName || email.split('@')[0] || 'Admin', 120);

  if (BOOTSTRAPPED_ADMIN_EMAILS.has(email)) {
    return { uid: user.uid, email, displayName, role: 'super_admin' };
  }

  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data() as { role?: string; displayName?: string };
    return {
      uid: user.uid,
      email,
      displayName: clampStr(data.displayName || displayName, 120),
      role: clampStr(data.role || 'analyst_viewer', 40),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, adminPath);
  }
}

async function getWorkspaceSettingsFromFirestore(): Promise<{ timezone: string; brand_color: string }> {
  try {
    const q = query(collection(db, 'records'), where('module', '==', 'settings'));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const sorted = snap.docs
        .map((d) => d.data() as { body?: Record<string, unknown>; updatedAt?: unknown })
        .sort((a, b) => toIso(b.updatedAt).localeCompare(toIso(a.updatedAt)));
      const body = sorted[0]?.body || {};
      return {
        timezone: String(body.timezone || 'Asia/Kolkata'),
        brand_color: String(body.brand_color || '#5d65ed'),
      };
    }
  } catch {
    // Fallback below if settings not seeded yet
  }
  return { timezone: 'Asia/Kolkata', brand_color: '#5d65ed' };
}

let seedPromise: Promise<void> | null = null;

async function ensureOneTimeSeeds(uid: string): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    // 1. One-time Blog Seed (strictly guarded by app_meta/blog_seeded so deleted articles STAY DELETED!)
    const blogMetaPath = 'app_meta/blog_seeded';
    try {
      const blogMetaSnap = await getDoc(doc(db, 'app_meta', 'blog_seeded'));
      if (!blogMetaSnap.exists()) {
        const existingBlogs = await getDocs(query(collection(db, 'records'), where('module', '==', 'blog')));
        if (existingBlogs.empty) {
          const posts = Array.isArray(liveBlogSeed) ? liveBlogSeed : [];
          for (const post of posts) {
            const recId = sanitizeId(post.id, 'blog');
            const bodyObj = stripUndefined({
              slug: slugify(post.slug || post.title),
              ...(post.body || {}),
            }) as Record<string, unknown>;
            const recordPayload = {
              module: 'blog',
              title: clampStr(post.title, 500),
              slug: slugify(post.slug || post.title),
              status: 'published',
              body: bodyObj,
              revision: 1,
              ownerId: uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            try {
              await setDoc(doc(db, 'records', recId), recordPayload);
              await setDoc(doc(db, 'records', recId, 'revisions', 'rev_1'), {
                recordId: recId,
                module: 'blog',
                revision: 1,
                title: recordPayload.title,
                status: 'published',
                body: bodyObj,
                actorId: uid,
                createdAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, `records/${recId}`);
            }
          }
        }
        await setDoc(doc(db, 'app_meta', 'blog_seeded'), {
          seeded: true,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, blogMetaPath);
    }

    // 2. One-time Settings Seed
    const settingsMetaPath = 'app_meta/settings_seeded';
    try {
      const settingsMetaSnap = await getDoc(doc(db, 'app_meta', 'settings_seeded'));
      if (!settingsMetaSnap.exists()) {
        const existingSettings = await getDocs(query(collection(db, 'records'), where('module', '==', 'settings')));
        if (existingSettings.empty) {
          const id = 'workspace-default';
          const bodyObj = {
            organization: 'Natton Digital',
            website: 'https://nattondigital.com',
            timezone: 'Asia/Kolkata',
            brand_color: '#5d65ed',
            retention_days: 365,
            seo_defaults: { titleSuffix: ' | Natton Digital', defaultLocale: 'en_IN' },
            form_routing: { defaultOwner: 'sales@nattondigital.com' },
            notifications: { emailDigest: true },
            feature_flags: { publicToolsEnabled: true, blogCommentsModeration: true },
          };
          await setDoc(doc(db, 'records', id), {
            module: 'settings',
            title: 'Primary Workspace Configuration',
            slug: 'workspace-default',
            status: 'approved',
            body: bodyObj,
            revision: 1,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'records', id, 'revisions', 'rev_1'), {
            recordId: id,
            module: 'settings',
            revision: 1,
            title: 'Primary Workspace Configuration',
            status: 'approved',
            body: bodyObj,
            actorId: uid,
            createdAt: serverTimestamp(),
          });
        }
        await setDoc(doc(db, 'app_meta', 'settings_seeded'), {
          seeded: true,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, settingsMetaPath);
    }
  })().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

export async function signUpWithUsernamePassword(input: {
  username: string;
  email: string;
  password: string;
  displayName?: string;
}): Promise<{ account: AccountSummary; verificationSent: boolean; message: string }> {
  const cleanUsername = normalizeUsername(input.username);
  if (!USERNAME_RE.test(cleanUsername)) {
    throw new AdminApiError(
      400,
      'Username must be 3 to 40 characters using lowercase letters, numbers, dots, underscores, or hyphens.',
      'invalid_username',
    );
  }
  const cleanEmail = clampStr(input.email, 200).toLowerCase();
  if (!cleanEmail.includes('@') || cleanEmail.length < 3) {
    throw new AdminApiError(400, 'Please enter a valid email address.', 'invalid_email');
  }
  const password = String(input.password || '');
  if (password.length < 8) {
    throw new AdminApiError(400, 'Password must be at least 8 characters long.', 'weak_password');
  }
  const cleanDisplayName = clampStr(input.displayName || cleanUsername, 120);

  // Check username availability first so we fail cleanly before creating Auth user
  try {
    const existingUname = await getDoc(doc(db, 'usernames', cleanUsername));
    if (existingUname.exists()) {
      throw new AdminApiError(409, `Username "@${cleanUsername}" is already taken. Choose another one.`, 'username_taken');
    }
  } catch (err) {
    if (err instanceof AdminApiError) throw err;
    handleFirestoreError(err, OperationType.GET, `usernames/${cleanUsername}`);
  }

  let cred;
  try {
    cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  } catch (err) {
    throw formatAuthError(err, 'Could not create account.');
  }

  try {
    await updateProfile(cred.user, { displayName: cleanDisplayName });
  } catch {
    // Non-fatal; stored in user_profiles below
  }

  await syncUserProfile(cred.user, cleanUsername, cleanDisplayName);

  const account = await buildAccountSummary(cred.user);
  return {
    account,
    verificationSent: false,
    message: `Account @${cleanUsername} created!`,
  };
}

export async function signInWithUsernameOrEmailPassword(input: {
  identifier: string;
  password: string;
}): Promise<AccountSummary> {
  const password = String(input.password || '');
  if (!password) {
    throw new AdminApiError(400, 'Enter your password.', 'missing_password');
  }
  const email = await resolveEmailForIdentifier(input.identifier);
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return await buildAccountSummary(cred.user);
  } catch (err) {
    throw formatAuthError(err, 'Unable to sign in with those credentials.');
  }
}

export async function signInMemberWithGoogle(): Promise<AccountSummary> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await signInWithPopup(auth, provider);
    return await buildAccountSummary(cred.user);
  } catch (err) {
    throw formatAuthError(err, 'Google sign-in failed.');
  }
}

export async function sendPasswordResetForIdentifier(identifier: string): Promise<{ ok: boolean; email: string; message: string }> {
  const trimmed = String(identifier || '').trim();
  if (!trimmed) {
    throw new AdminApiError(400, 'Enter your username or email address.', 'missing_identifier');
  }
  let email = trimmed.toLowerCase();
  if (!trimmed.includes('@')) {
    const uname = normalizeUsername(trimmed);
    if (!USERNAME_RE.test(uname)) {
      throw new AdminApiError(400, 'Enter a valid username or email address.', 'invalid_identifier');
    }
    const snap = await getDoc(doc(db, 'usernames', uname));
    if (!snap.exists()) {
      throw new AdminApiError(404, 'No account found for that username. Try your email address instead.', 'not_found');
    }
    email = String((snap.data() as { email?: string }).email || '').trim().toLowerCase();
  }
  try {
    await sendPasswordResetEmail(auth, email);
    return {
      ok: true,
      email,
      message: `Password reset instructions sent to ${email}. Check your inbox and spam folder.`,
    };
  } catch (err) {
    throw formatAuthError(err, 'Could not send password reset email.');
  }
}

export async function resendCurrentVerificationEmail(): Promise<{ ok: boolean; message: string }> {
  return {
    ok: true,
    message: 'Email verification is not required.',
  };
}

export async function refreshCurrentAccount(): Promise<AccountSummary | null> {
  const user = await waitForAuthUser();
  if (!user) return null;
  try {
    await reload(user);
    await user.getIdToken(true);
  } catch {
    // Ignore transient reload error and read current user state
  }
  return buildAccountSummary(user);
}

export async function updateMemberProfile(input: { displayName?: string; username?: string }): Promise<AccountSummary> {
  const user = await waitForAuthUser();
  if (!user) {
    throw new AdminApiError(401, 'Sign in to update your profile.', 'unauthenticated');
  }
  const cleanName = input.displayName !== undefined ? clampStr(input.displayName, 120) : '';
  const cleanUname = input.username !== undefined ? normalizeUsername(input.username) : '';

  if (cleanUname && !USERNAME_RE.test(cleanUname)) {
    throw new AdminApiError(
      400,
      'Username must be 3 to 40 characters using lowercase letters, numbers, dots, underscores, or hyphens.',
      'invalid_username',
    );
  }
  if (cleanUname) {
    const snap = await getDoc(doc(db, 'usernames', cleanUname));
    if (snap.exists() && (snap.data() as { uid?: string }).uid !== user.uid) {
      throw new AdminApiError(409, `Username "@${cleanUname}" is already taken.`, 'username_taken');
    }
  }
  if (cleanName) {
    try {
      await updateProfile(user, { displayName: cleanName });
    } catch {
      // Non-fatal
    }
  }
  await syncUserProfile(user, cleanUname, cleanName);
  return buildAccountSummary(user);
}

export async function setAccountPassword(newPasswordRaw: string): Promise<{ ok: boolean; message: string }> {
  const user = await waitForAuthUser();
  if (!user) {
    throw new AdminApiError(401, 'Sign in first to set or update your password.', 'unauthenticated');
  }
  const newPassword = String(newPasswordRaw || '');
  if (newPassword.length < 8) {
    throw new AdminApiError(400, 'Password must be at least 8 characters long.', 'weak_password');
  }
  const hasPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
  try {
    if (!hasPasswordProvider && user.email) {
      const cred = EmailAuthProvider.credential(user.email, newPassword);
      await linkWithCredential(user, cred);
      return { ok: true, message: 'Password linked to your account. You can now sign in with your email/username and password.' };
    }
    await updatePassword(user, newPassword);
    return { ok: true, message: 'Password updated successfully.' };
  } catch (err) {
    const code = String((err as { code?: string })?.code || '');
    if (code === 'auth/requires-recent-login') {
      throw new AdminApiError(
        401,
        'For security, sign out and use "Forgot password?" or sign in with Google again to update your password.',
        'requires_recent_login',
      );
    }
    throw formatAuthError(err, 'Could not update password.');
  }
}

export async function signInAdminWithGoogle(): Promise<AdminSessionPayload> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  let cred;
  try {
    cred = await signInWithPopup(auth, provider);
  } catch (err) {
    throw formatAuthError(err, 'Google sign-in failed.');
  }
  await syncUserProfile(cred.user);
  const identity = await resolveAdminIdentity(cred.user);
  if (!identity) {
    throw new AdminApiError(
      403,
      `Signed in as ${cred.user.email || ''}, which is currently a standard member account. Ask a Super Admin to grant staff access in Team using your User ID (${cred.user.uid}), or continue to your Member Account.`,
      'member_only',
    );
  }
  await ensureOneTimeSeeds(identity.uid);
  const settings = await getWorkspaceSettingsFromFirestore();
  return {
    user: {
      id: identity.uid,
      email: identity.email,
      displayName: identity.displayName,
      mfaConfigured: true,
    },
    role: identity.role,
    timezone: settings.timezone,
    workspaceBrand: { brand_color: settings.brand_color },
    environment: 'CLOUD FIRESTORE',
    firebaseConnected: true,
  };
}

export async function signInAdminWithCredentials(input: { identifier: string; password: string }): Promise<AdminSessionPayload> {
  const summary = await signInWithUsernameOrEmailPassword(input);
  const user = auth.currentUser;
  if (!user) {
    throw new AdminApiError(401, 'Unable to verify active session. Please sign in again.', 'unauthenticated');
  }
  const identity = await resolveAdminIdentity(user);
  if (!identity) {
    throw new AdminApiError(
      403,
      `Signed in as ${summary.username ? '@' + summary.username + ' (' + summary.email + ')' : summary.email}, which is a member account without staff permissions yet. Share your User ID (${summary.uid}) with an admin to grant access in Team, or open your Member Account.`,
      'member_only',
    );
  }
  await ensureOneTimeSeeds(identity.uid);
  const settings = await getWorkspaceSettingsFromFirestore();
  return {
    user: {
      id: identity.uid,
      email: identity.email,
      displayName: identity.displayName,
      mfaConfigured: true,
    },
    role: identity.role,
    timezone: settings.timezone,
    workspaceBrand: { brand_color: settings.brand_color },
    environment: 'CLOUD FIRESTORE',
    firebaseConnected: true,
  };
}

// =========================================================================
// Record Serialization & Audit Logging
// =========================================================================
function serializeRecordDoc(id: string, data: Record<string, unknown>) {
  return {
    id,
    module: String(data.module || ''),
    title: String(data.title || ''),
    slug: String(data.slug || ''),
    status: String(data.status || 'draft'),
    body: (data.body && typeof data.body === 'object' ? data.body : {}) as Record<string, unknown>,
    revision: Number(data.revision || 1),
    created_at: toIso(data.createdAt),
    updated_at: toIso(data.updatedAt),
  };
}

function serializePublicLeadAsRecord(id: string, data: Record<string, unknown>) {
  const payload = (data.payload && typeof data.payload === 'object' ? data.payload : {}) as Record<string, unknown>;
  return {
    id,
    module: 'leads',
    title: String(data.name || payload['Full Name'] || data.email || 'Website Enquiry'),
    slug: '',
    status: String(data.status || 'new'),
    body: {
      name: String(data.name || ''),
      email: String(data.email || ''),
      phone: String(data.phone || ''),
      company: String(data.company || ''),
      service: String(data.service || ''),
      source: String(data.source || 'website_form'),
      page: String(data.page || '/contact'),
      notes: String(data.notes || ''),
      form_name: String(data.formName || ''),
      ...payload,
      _sourceCollection: 'public_leads',
    },
    revision: 1,
    created_at: toIso(data.createdAt),
    updated_at: toIso(data.updatedAt),
  };
}

function serializePublicAppointmentAsRecord(id: string, data: Record<string, unknown>) {
  const name = String(data.name || 'Visitor');
  const service = String(data.service || data.solution || 'Consultation');
  return {
    id,
    module: 'appointments',
    title: `${name} — ${service}`,
    slug: '',
    status: String(data.status || 'requested'),
    body: {
      name,
      email: String(data.email || ''),
      phone: String(data.phone || ''),
      company: String(data.company || ''),
      service,
      solution: String(data.solution || ''),
      industry: String(data.industry || ''),
      preferred_date: String(data.preferredDate || ''),
      starts_at: String(data.startsAt || toIso(data.createdAt)),
      timezone: String(data.timezone || 'Asia/Kolkata'),
      source: String(data.source || 'website_enquiry'),
      page: String(data.page || '/contact'),
      reminder_consent: Boolean(data.reminderConsent),
      marketing_consent: Boolean(data.marketingConsent),
      notes: String(data.notes || ''),
      request_id: String(data.requestId || id),
      _sourceCollection: 'public_appointments',
    },
    revision: 1,
    created_at: toIso(data.createdAt),
    updated_at: toIso(data.updatedAt),
  };
}

async function writeAuditLog(
  module: string,
  action: string,
  actorId: string,
  recordId: string,
  details: Record<string, unknown> = {},
): Promise<void> {
  const id = newId();
  const path = `audit_logs/${id}`;
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      module: clampStr(module, 40),
      action: clampStr(action, 80),
      actorId: sanitizeId(actorId, 'actor'),
      recordId: clampStr(recordId, 128),
      details: stripUndefined(details) as Record<string, unknown>,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

async function ensureUniqueBlogSlug(baseSlug: string, excludeId?: string): Promise<string> {
  const clean = baseSlug || 'post';
  const snap = await getDocs(query(collection(db, 'records'), where('module', '==', 'blog')));
  const existingSlugs = new Set(
    snap.docs
      .filter((d) => d.id !== excludeId)
      .map((d) => String((d.data() as { slug?: string }).slug || '')),
  );
  let candidate = clean;
  let suffix = 2;
  while (existingSlugs.has(candidate)) {
    candidate = `${clean}-${suffix++}`;
  }
  return candidate;
}

// =========================================================================
// Public Website Storage APIs (Cross-Device Firestore)
// =========================================================================
export const firebasePublic = {
  testConnection,

  async fetchPublishedContent(section: string, slug?: string) {
    const allowedSections = new Set(['pages', 'services', 'blog', 'case-studies', 'careers']);
    if (!allowedSections.has(section)) {
      return { rows: [], total: 0 };
    }
    try {
      const constraints = [
        where('module', '==', section),
        where('status', '==', 'published'),
      ];
      if (slug && slug.trim()) {
        constraints.push(where('slug', '==', slug.trim()));
      }
      const snap = await getDocs(query(collection(db, 'records'), ...constraints));
      const rows = snap.docs
        .map((d) => serializeRecordDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      if (rows.length > 0 || section !== 'blog') {
        return { rows, total: rows.length };
      }
      const blogSeedSnap = await getDoc(doc(db, 'app_meta', 'blog_seeded'));
      if (blogSeedSnap.exists()) {
        return { rows: [], total: 0 };
      }
      const fallback = (Array.isArray(liveBlogSeed) ? liveBlogSeed : []).map((p) =>
        serializeRecordDoc(p.id, {
          module: 'blog',
          title: p.title,
          slug: p.slug,
          status: 'published',
          body: { slug: p.slug, ...(p.body || {}) },
          revision: 1,
          createdAt: p.updated_at,
          updatedAt: p.updated_at,
        }),
      );
      const filtered = slug ? fallback.filter((r) => r.slug === slug || r.id === slug) : fallback;
      return { rows: filtered, total: filtered.length };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'records');
    }
  },

  async fetchBlogPosts(params: { page?: number; size?: number; q?: string; category?: string; article?: string; slug?: string } = {}) {
    const page = Math.max(1, Number(params.page) || 1);
    const size = Math.min(50, Math.max(1, Number(params.size) || 12));
    const qStr = String(params.q || '').trim().toLowerCase();
    const category = String(params.category || '').trim().toLowerCase();
    const article = String(params.article || params.slug || '').trim();

    let allSerialized: ReturnType<typeof serializeRecordDoc>[] = [];
    try {
      const snap = await getDocs(
        query(collection(db, 'records'), where('module', '==', 'blog'), where('status', '==', 'published')),
      );
      allSerialized = snap.docs
        .map((d) => serializeRecordDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

      if (allSerialized.length === 0) {
        const seededSnap = await getDoc(doc(db, 'app_meta', 'blog_seeded'));
        if (!seededSnap.exists()) {
          allSerialized = (Array.isArray(liveBlogSeed) ? liveBlogSeed : []).map((p) =>
            serializeRecordDoc(p.id, {
              module: 'blog',
              title: p.title,
              slug: p.slug,
              status: 'published',
              body: { slug: p.slug, ...(p.body || {}) },
              revision: 1,
              createdAt: p.updated_at,
              updatedAt: p.updated_at,
            }),
          );
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'records');
    }

    const categories = [
      ...new Set(allSerialized.map((r) => String(r.body.category || '').trim()).filter(Boolean)),
    ].sort((a, b) => a.localeCompare(b));

    let filtered = allSerialized;
    if (article) {
      filtered = filtered.filter((r) => r.slug === article || r.id === article);
    }
    if (category && category !== 'all') {
      filtered = filtered.filter((r) => String(r.body.category || '').toLowerCase() === category);
    }
    if (qStr) {
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(qStr) ||
          String(r.body.summary || '').toLowerCase().includes(qStr) ||
          String(r.body.body || '').toLowerCase().includes(qStr) ||
          String(r.body.tags || '').toLowerCase().includes(qStr),
      );
    }

    const total = filtered.length;
    const rows = filtered.slice((page - 1) * size, page * size);
    return { rows, total, page, size, categories };
  },

  async getAccountSession() {
    const user = await waitForAuthUser();
    if (!user) return { account: null };
    const account = await buildAccountSummary(user);
    return { account };
  },

  signUpWithUsernamePassword,
  signInWithUsernameOrEmailPassword,
  signInMemberWithGoogle,
  sendPasswordResetForIdentifier,
  resendCurrentVerificationEmail,
  refreshCurrentAccount,
  updateMemberProfile,
  setAccountPassword,

  async getReaderSession() {
    const user = await waitForAuthUser();
    if (!user) return { user: null };
    const account = await buildAccountSummary(user);
    return {
      user: {
        id: account.uid,
        username: account.username,
        email: account.email,
        displayName: account.displayName,
        emailConfirmed: account.emailVerified,
        staff: account.isAdmin,
      },
    };
  },

  async signInReaderWithGoogle() {
    const account = await signInMemberWithGoogle();
    return {
      ok: true,
      user: {
        id: account.uid,
        username: account.username,
        email: account.email,
        displayName: account.displayName,
        emailConfirmed: account.emailVerified,
        staff: account.isAdmin,
      },
    };
  },

  async signInReaderWithCredentials(input: { identifier: string; password: string }) {
    const account = await signInWithUsernameOrEmailPassword(input);
    return {
      ok: true,
      user: {
        id: account.uid,
        username: account.username,
        email: account.email,
        displayName: account.displayName,
        emailConfirmed: account.emailVerified,
        staff: account.isAdmin,
      },
    };
  },

  async signUpReaderWithCredentials(input: { username: string; email: string; password: string; displayName?: string }) {
    const res = await signUpWithUsernamePassword(input);
    return {
      ok: true,
      message: res.message,
      user: {
        id: res.account.uid,
        username: res.account.username,
        email: res.account.email,
        displayName: res.account.displayName,
        emailConfirmed: res.account.emailVerified,
        staff: res.account.isAdmin,
      },
    };
  },

  async signOutReader() {
    await signOut(auth);
    return { ok: true };
  },

  async fetchApprovedComments(slugOrId: string, page = 1) {
    const size = 20;
    try {
      const snap = await getDocs(
        query(collection(db, 'blog_comments'), where('postSlug', '==', slugOrId), where('status', '==', 'approved')),
      );
      const rows = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const authorId = String(data.authorId || '');
          return {
            id: d.id,
            post_slug: String(data.postSlug || ''),
            author_name: String(data.authorName || 'Visitor'),
            is_verified: Boolean(authorId && authorId !== 'public_visitor'),
            content: String(data.content || ''),
            status: String(data.status || 'approved'),
            created_at: toIso(data.createdAt),
          };
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      const total = rows.length;
      return {
        rows: rows.slice((page - 1) * size, page * size),
        total,
        page,
        size,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'blog_comments');
    }
  },

  subscribeApprovedComments(
    slugOrId: string,
    onData: (payload: {
      rows: Array<{
        id: string;
        post_slug: string;
        author_name: string;
        is_verified: boolean;
        content: string;
        status: string;
        created_at: string;
      }>;
      total: number;
    }) => void,
    onError?: (err: Error) => void,
  ) {
    const qRef = query(
      collection(db, 'blog_comments'),
      where('postSlug', '==', slugOrId),
      where('status', '==', 'approved'),
    );
    return onSnapshot(
      qRef,
      (snap) => {
        const rows = snap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            const authorId = String(data.authorId || '');
            return {
              id: d.id,
              post_slug: String(data.postSlug || ''),
              author_name: String(data.authorName || 'Visitor'),
              is_verified: Boolean(authorId && authorId !== 'public_visitor'),
              content: String(data.content || ''),
              status: String(data.status || 'approved'),
              created_at: toIso(data.createdAt),
            };
          })
          .sort((a, b) => b.created_at.localeCompare(a.created_at));
        onData({ rows, total: rows.length });
      },
      (err) => {
        if (onError) onError(err instanceof Error ? err : new Error(String(err)));
      },
    );
  },

  async submitComment(slugOrId: string, content: string, requestKey?: string, postTitle?: string, authorNameInput?: string) {
    const user = await waitForAuthUser();
    const authorName = clampStr(
      authorNameInput || user?.displayName || user?.email?.split('@')[0] || '',
      120,
    );
    if (authorName.length < 2) {
      throw new Error('Please enter your name (at least 2 characters).');
    }
    const cleanContent = clampStr(content, 2000);
    if (cleanContent.length < 3) {
      throw new Error('Comment must be at least 3 characters.');
    }
    const authorId = user ? sanitizeId(user.uid, 'user') : 'public_visitor';
    const id = sanitizeId(requestKey, 'cmt');
    const path = `blog_comments/${id}`;
    try {
      await setDoc(doc(db, 'blog_comments', id), {
        postSlug: clampStr(slugOrId, 180),
        postTitle: clampStr(postTitle || slugOrId, 500),
        authorId,
        authorName,
        content: cleanContent,
        status: 'approved',
        revision: 1,
        requestKey: id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        ok: true,
        id,
        message: `Thank you, ${authorName}! Your comment is now live and saved permanently in the admin dashboard.`,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async savePublicAppointment(input: Record<string, unknown>, requestId?: string) {
    const reqId = sanitizeId(requestId || String(input.requestId || ''), 'appt');
    const name = clampStr(input.name, 160);
    const email = clampStr(input.email, 254);
    if (!name || email.length < 3) {
      throw new Error('Please provide a valid name and email address.');
    }
    const preferredDate = clampStr(
      input.preferredDate || (input.details as Record<string, unknown> | undefined)?.preferredDate || '',
      80,
    );
    const serviceLabel = clampStr(input.service || input.solution || 'General Consultation', 240);
    const startsAt = clampStr(
      input.startsAt || (preferredDate ? `${preferredDate}T${input.preferredTime || '10:00'}` : new Date().toISOString()),
      80,
    );
    const apptPath = `public_appointments/${reqId}`;
    const leadId = sanitizeId(`lead-${reqId}`, 'lead');
    const leadPath = `public_leads/${leadId}`;
    try {
      await setDoc(doc(db, 'public_appointments', reqId), {
        requestId: reqId,
        name,
        email,
        phone: clampStr(input.phone, 40),
        company: clampStr(input.company, 160),
        service: serviceLabel,
        solution: clampStr(input.solution, 240),
        industry: clampStr(input.industry, 240),
        preferredDate,
        startsAt,
        timezone: clampStr(input.timezone || 'Asia/Kolkata', 80),
        source: clampStr(input.source || input.page || 'website_enquiry', 120),
        page: clampStr(input.page || '/contact', 300),
        reminderConsent: Boolean(input.consent ?? true),
        marketingConsent: Boolean(input.marketingConsent ?? false),
        notes: clampStr(input.notes || input.message, 5000),
        status: 'requested',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'public_leads', leadId), {
        name,
        email,
        phone: clampStr(input.phone, 40),
        company: clampStr(input.company, 160),
        service: serviceLabel,
        source: clampStr(input.source || input.page || 'appointment_request', 160),
        page: clampStr(input.page || '/contact', 300),
        notes: clampStr(input.notes || input.message, 5000),
        formName: clampStr(input.source || 'Appointment / Contact Form', 160),
        payload: stripUndefined({
          appointmentId: reqId,
          preferredDate,
          solution: clampStr(input.solution, 240),
          industry: clampStr(input.industry, 240),
        }) as Record<string, unknown>,
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `${apptPath} -> ${leadPath}`);
    }

    return {
      ok: true,
      saved: true,
      id: reqId,
      appointmentId: reqId,
      leadId,
      status: 'requested',
      message: 'Your appointment request has been permanently saved. Our team will confirm your slot shortly.',
    };
  },

  async savePublicLead(formName: string, payload: Record<string, unknown>, leadIdInput?: string) {
    const leadId = sanitizeId(leadIdInput, 'lead');
    const name = clampStr(
      payload['Full Name'] || payload.Name || payload.name || payload['Your Name'] || 'Website Lead',
      160,
    );
    const email = clampStr(
      payload['Corporate Email'] || payload.Email || payload.email || payload['Email Address'] || '',
      254,
    );
    const phone = clampStr(
      payload['Mobile Contact Number'] || payload.Phone || payload.phone || payload.WhatsApp || '',
      40,
    );
    const company = clampStr(payload.Company || payload.company || payload['Business Name'] || '', 160);
    const service = clampStr(payload['Service of Interest'] || payload.Service || payload.service || formName, 240);
    const notes = clampStr(payload.Message || payload.message || payload.notes || '', 5000);
    const page = clampStr(payload['Page URL'] || (typeof window !== 'undefined' ? window.location.pathname : '/'), 300);

    const path = `public_leads/${leadId}`;
    try {
      await setDoc(doc(db, 'public_leads', leadId), {
        name,
        email,
        phone,
        company,
        service,
        source: clampStr(formName || 'website_form', 160),
        page,
        notes,
        formName: clampStr(formName || 'Website Form', 160),
        payload: stripUndefined(payload) as Record<string, unknown>,
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { ok: true, id: leadId };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async mergeGrowthToolsWithFirestore(baseTools: Array<Record<string, unknown>>) {
    try {
      const snap = await getDocs(query(collection(db, 'growth_tools'), where('visible', '==', true)));
      const overrides = new Map<string, Record<string, unknown>>();
      for (const d of snap.docs) {
        overrides.set(d.id, d.data() as Record<string, unknown>);
      }
      if (overrides.size === 0) return baseTools;
      return baseTools.map((t) => {
        const ov = overrides.get(String(t.id));
        if (!ov) return t;
        return {
          ...t,
          title: ov.title ?? t.title,
          description: ov.description ?? t.description,
          category: ov.category ?? t.category,
          featured: ov.featured ?? t.featured,
          enabled: ov.enabled ?? t.enabled,
          visible: ov.visible ?? t.visible,
          config: ov.config ?? t.config,
          revision: ov.revision ?? t.revision,
        };
      });
    } catch {
      return baseTools;
    }
  },

  async saveGrowthSubmission(
    submissionIdInput: string | undefined,
    toolId: string,
    requestIdInput: string | undefined,
    inputs: Record<string, unknown>,
    result: Record<string, unknown> | null,
    status: 'completed' | 'failed' = 'completed',
    errorCode = '',
  ): Promise<string> {
    const subId = sanitizeId(submissionIdInput, 'sub');
    const reqId = sanitizeId(requestIdInput || subId, 'req');
    const path = `growth_submissions/${subId}`;
    try {
      await setDoc(doc(db, 'growth_submissions', subId), {
        requestId: reqId,
        toolId: clampStr(toolId, 80),
        status,
        inputs: (stripUndefined(inputs || {}) as Record<string, unknown>) || {},
        result: (stripUndefined(result || {}) as Record<string, unknown>) || {},
        errorCode: clampStr(errorCode, 240),
        device: detectDevice(),
        createdAt: serverTimestamp(),
      });
      return subId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async saveGrowthLead(submissionIdInput: string, data: Record<string, unknown>, toolIdFallback = 'growth_tool') {
    const subId = sanitizeId(submissionIdInput, 'sub');
    const leadId = newId();
    const leadPath = `growth_leads/${leadId}`;
    const name = clampStr(data.name, 160);
    const email = clampStr(data.email, 200);
    if (!name || email.length < 3) {
      throw new Error('Please provide your name and a valid email address.');
    }

    // Guarantee parent growth_submissions doc exists so relational check passes
    try {
      const subSnap = await getDoc(doc(db, 'growth_submissions', subId));
      if (!subSnap.exists()) {
        await setDoc(doc(db, 'growth_submissions', subId), {
          requestId: subId,
          toolId: clampStr(toolIdFallback, 80),
          status: 'completed',
          inputs: {},
          result: {},
          errorCode: '',
          device: detectDevice(),
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      await setDoc(doc(db, 'growth_submissions', subId), {
        requestId: subId,
        toolId: clampStr(toolIdFallback, 80),
        status: 'completed',
        inputs: {},
        result: {},
        errorCode: '',
        device: detectDevice(),
        createdAt: serverTimestamp(),
      });
    }

    const message = clampStr(data.message || data.purpose, 2000);
    const phone = clampStr(data.phone, 40);
    const company = clampStr(data.company, 160);

    try {
      await setDoc(doc(db, 'growth_leads', leadId), {
        submissionId: subId,
        toolId: clampStr(toolIdFallback, 80),
        name,
        email,
        phone,
        company,
        message,
        deliveryConsent: Boolean(data.deliveryConsent),
        marketingConsent: Boolean(data.marketingConsent),
        status: 'new',
        note: '',
        owner: '',
        revision: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const pubLeadId = sanitizeId(`gl-${leadId}`, 'lead');
      await setDoc(doc(db, 'public_leads', pubLeadId), {
        name,
        email,
        phone,
        company,
        service: clampStr(toolIdFallback, 240),
        source: clampStr(`growth_tool:${toolIdFallback}`, 160),
        page: typeof window !== 'undefined' ? clampStr(window.location.pathname, 300) : '/free-tools',
        notes: message,
        formName: 'Free Growth Tool',
        payload: { submissionId: subId, toolId: toolIdFallback },
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return { ok: true, id: leadId, message: 'Thank you. Your enquiry has been saved permanently.' };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, leadPath);
    }
  },
};

// =========================================================================
// Admin Workspace Firestore Router (replaces ephemeral SQLite storage!)
// =========================================================================
export const firebaseAdmin = {
  signInWithGoogle: signInAdminWithGoogle,
  signInWithCredentials: signInAdminWithCredentials,
  signUpWithUsernamePassword,
  sendPasswordResetForIdentifier,
  resendCurrentVerificationEmail,
  refreshCurrentAccount,
  setAccountPassword,
  getCurrentAuthUserSummary: async () => {
    const u = await waitForAuthUser();
    return u ? buildAccountSummary(u) : null;
  },

  async hasActiveFirebaseAdmin(): Promise<boolean> {
    const user = await waitForAuthUser();
    const id = await resolveAdminIdentity(user);
    return Boolean(id);
  },

  async handleRequest(rawPath: string, options: { method?: string; body?: string } = {}): Promise<unknown> {
    const method = (options.method || 'GET').toUpperCase();
    const [pathname, search] = rawPath.split('?');
    const params = new URLSearchParams(search || '');
    const parsedBody = options.body ? (JSON.parse(options.body) as Record<string, unknown>) : {};

    if (pathname === '/auth/logout' && method === 'POST') {
      await signOut(auth);
      return { ok: true };
    }

    const user = await waitForAuthUser();
    const identity = await resolveAdminIdentity(user);
    if (!identity) {
      if (user) {
        throw new AdminApiError(
          401,
          `Signed in as ${user.email || user.uid} (standard member). Share your User ID (${user.uid}) with an admin for staff access, or open your Member Account.`,
          'member_only',
        );
      }
      throw new AdminApiError(401, 'Sign in with your username/email & password or Google account to continue.', 'unauthenticated');
    }

    await ensureOneTimeSeeds(identity.uid);

    // 1. Session
    if (pathname === '/session' && method === 'GET') {
      const settings = await getWorkspaceSettingsFromFirestore();
      return {
        user: {
          id: identity.uid,
          email: identity.email,
          displayName: identity.displayName,
          mfaConfigured: true,
        },
        role: identity.role,
        timezone: settings.timezone,
        workspaceBrand: { brand_color: settings.brand_color },
        environment: 'CLOUD FIRESTORE',
        firebaseConnected: true,
      };
    }

    // 2. Dashboard
    if (pathname === '/dashboard' && method === 'GET') {
      try {
        const [recSnap, pubLeadsSnap, pubApptsSnap, auditSnap, commentsSnap] = await Promise.all([
          getDocs(collection(db, 'records')),
          getDocs(collection(db, 'public_leads')),
          getDocs(collection(db, 'public_appointments')),
          getDocs(query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'))),
          getDocs(collection(db, 'blog_comments')),
        ]);

        const allRecs = recSnap.docs.map((d) => serializeRecordDoc(d.id, d.data() as Record<string, unknown>));
        const blogLookup = new Map<string, { title: string; slug: string }>();
        for (const r of allRecs) {
          if (r.module === 'blog') {
            blogLookup.set(r.id, { title: r.title, slug: r.slug || r.id });
            if (r.slug) blogLookup.set(r.slug, { title: r.title, slug: r.slug });
          }
        }
        const leadRecs = [
          ...allRecs.filter((r) => r.module === 'leads'),
          ...pubLeadsSnap.docs.map((d) => serializePublicLeadAsRecord(d.id, d.data() as Record<string, unknown>)),
        ];
        const apptRecs = [
          ...allRecs.filter((r) => r.module === 'appointments'),
          ...pubApptsSnap.docs.map((d) => serializePublicAppointmentAsRecord(d.id, d.data() as Record<string, unknown>)),
        ];
        const allComments = commentsSnap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            const rawKey = String(data.postSlug || '');
            const matchedPost = blogLookup.get(rawKey);
            return {
              id: d.id,
              author_name: String(data.authorName || 'Visitor'),
              content: String(data.content || ''),
              post_slug: matchedPost?.slug || rawKey,
              post_title: matchedPost?.title || String(data.postTitle || rawKey || 'Article'),
              status: String(data.status || 'pending'),
              created_at: toIso(data.createdAt),
            };
          })
          .sort((a, b) => b.created_at.localeCompare(a.created_at));

        const from = (params.get('from') || '').trim();
        const to = (params.get('to') || '').trim();
        const inRange = (iso: string) => {
          const day = iso.slice(0, 10);
          if (from && day < from.slice(0, 10)) return false;
          if (to && day > to.slice(0, 10)) return false;
          return true;
        };

        const filteredLeads = leadRecs.filter((l) => inRange(l.created_at));
        const filteredAppts = apptRecs.filter((a) => inRange(a.created_at));
        const filteredComments = allComments.filter((c) => inRange(c.created_at));
        const pendingComments = filteredComments.filter((c) => c.status === 'pending');
        const openLeads = filteredLeads.filter((l) => ['new', 'contacted'].includes(l.status));
        const publishedContent = allRecs.filter(
          (r) => ['blog', 'pages', 'services', 'case-studies'].includes(r.module) && r.status === 'published',
        );

        const trendMap = new Map<string, number>();
        for (const l of filteredLeads) {
          const day = l.created_at.slice(0, 10);
          trendMap.set(day, (trendMap.get(day) || 0) + 1);
        }
        const trend = [...trendMap.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, value]) => ({ date, value }));

        const attention = openLeads
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .slice(0, 8);

        const activity = auditSnap.docs
          .slice(0, 12)
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              module: String(data.module || ''),
              action: String(data.action || ''),
              actor_id: String(data.actorId || ''),
              record_id: String(data.recordId || ''),
              details: (data.details && typeof data.details === 'object' ? data.details : {}) as Record<string, unknown>,
              created_at: toIso(data.createdAt),
            };
          })
          .filter((a) => hasPermission(identity.role, a.module, 'read'));

        return {
          metrics: [
            { title: 'Total leads', value: filteredLeads.length, module: 'leads' },
            { title: 'Open enquiries', value: openLeads.length, module: 'leads', status: 'new' },
            { title: 'Appointments', value: filteredAppts.length, module: 'appointments' },
            { title: 'Published content', value: publishedContent.length, module: 'blog', status: 'published' },
            ...(hasPermission(identity.role, 'blog', 'read')
              ? [{ title: 'Client comments', value: filteredComments.length, module: 'comments', status: pendingComments.length ? 'pending' : '' }]
              : []),
          ],
          trend,
          attention,
          comments: filteredComments.slice(0, 8),
          activity,
          source: 'Natton Digital Cloud Firestore',
          observed_at: new Date().toISOString(),
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'records');
      }
    }

    // 3. Notifications
    if (pathname === '/notifications' && method === 'GET') {
      try {
        const snap = await getDocs(query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc')));
        const rows = snap.docs
          .slice(0, 25)
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              module: String(data.module || ''),
              action: String(data.action || ''),
              actor_id: String(data.actorId || ''),
              details: (data.details && typeof data.details === 'object' ? data.details : {}) as Record<string, unknown>,
              created_at: toIso(data.createdAt),
            };
          })
          .filter((r) => hasPermission(identity.role, r.module, 'read'));
        return { rows };
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'audit_logs');
      }
    }

    // 4. Inventory & Integrations & Automations
    if (pathname === '/inventory' && method === 'GET') {
      const res = await fetch('/api/admin/inventory', { credentials: 'include', headers: { 'X-ND-Request': 'admin' } });
      if (res.ok) return res.json();
      return { tools: [], routes: [] };
    }

    if (pathname === '/integrations/status' && method === 'GET') {
      const recSnap = await getDocs(query(collection(db, 'records'), where('module', '==', 'integrations')));
      const configs = recSnap.docs.map((d) => serializeRecordDoc(d.id, d.data() as Record<string, unknown>));
      const PROVIDERS = [
        { id: 'ga4', name: 'Google Analytics 4', description: 'Read-only web traffic and conversion reporting.', secretReference: 'GA4_PROPERTY_ID', canSync: true },
        { id: 'search_console', name: 'Google Search Console', description: 'Read-only search queries and indexing coverage.', secretReference: 'GSC_SITE_URL', canSync: true },
        { id: 'google_ads', name: 'Google Ads', description: 'Read-only paid search campaign performance.', secretReference: 'GOOGLE_ADS_CUSTOMER_ID', canSync: true },
        { id: 'meta_ads', name: 'Meta Ads', description: 'Read-only Facebook & Instagram campaign spend and leads.', secretReference: 'META_AD_ACCOUNT_ID', canSync: true },
        { id: 'gohighlevel', name: 'GoHighLevel CRM', description: 'CRM pipeline synchronisation reference.', secretReference: 'GHL_API_KEY', canSync: false },
        { id: 'n8n', name: 'n8n Workflows', description: 'Automation webhook orchestration.', secretReference: 'N8N_WEBHOOK_URL', canSync: false },
        { id: 'email', name: 'Transactional Email', description: 'SMTP / API mail delivery reference.', secretReference: 'SMTP_URL', canSync: false },
        { id: 'whatsapp', name: 'WhatsApp Business API', description: 'Official WhatsApp Cloud messaging reference.', secretReference: 'WHATSAPP_TOKEN', canSync: false },
      ];
      return {
        providers: PROVIDERS.map((p) => {
          const config = configs.find((c) => c.body.provider === p.id) || null;
          return {
            ...p,
            secretReference: String(config?.body.secret_ref || p.secretReference),
            configuration: config,
            status: 'not_connected',
            reason: 'Configure a server-side secret reference to verify.',
            lastChecked: null,
            lastSync: null,
            currency: 'INR',
            timezone: 'Asia/Kolkata',
          };
        }),
      };
    }

    const intActionMatch = pathname.match(/^\/integrations\/([^/]+)\/(test|sync|disconnect)$/);
    if (intActionMatch && method === 'POST') {
      const [, id, action] = intActionMatch;
      await writeAuditLog('integrations', `integration_${action}`, identity.uid, sanitizeId(id, 'int'), { title: action });
      if (action === 'disconnect') return { ok: true, status: 'disconnected' };
      if (action === 'sync') return { ok: true, observations: 0 };
      return { ok: true, status: 'not_connected', reason: 'Server environment secret not configured.' };
    }

    if (pathname === '/automations/executions' && method === 'GET') {
      return { jobs: [], runs: [] };
    }

    // 5. Team Memberships
    if (pathname === '/team/memberships' && method === 'GET') {
      if (!hasPermission(identity.role, 'team', 'read')) {
        throw new AdminApiError(403, 'Access denied.', 'forbidden');
      }
      try {
        const snap = await getDocs(collection(db, 'admins'));
        const rows = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            user_id: d.id,
            email: String(data.email || ''),
            display_name: String(data.displayName || ''),
            role_id: String(data.role || 'analyst_viewer'),
            active: true,
          };
        });
        for (const adminEmail of BOOTSTRAPPED_ADMIN_EMAILS) {
          if (!rows.some((r) => r.email.toLowerCase() === adminEmail)) {
            rows.unshift({
              user_id: identity.email === adminEmail ? identity.uid : `bootstrapped-${adminEmail}`,
              email: adminEmail,
              display_name: adminEmail === 'nattondigital@gmail.com' ? 'Natton Digital Admin' : 'Workspace Owner',
              role_id: 'super_admin',
              active: true,
            });
          }
        }
        return { rows };
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'admins');
      }
    }

    if (pathname === '/team/membership' && method === 'POST') {
      if (!hasPermission(identity.role, 'team', 'write')) {
        throw new AdminApiError(403, 'Write permission denied.', 'forbidden');
      }
      let rawUserRef = String(parsedBody.userId || '').trim();
      let resolvedEmail = clampStr(parsedBody.email || '', 200);
      let resolvedDisplayName = clampStr(parsedBody.displayName || '', 120);

      // Allow Super Admin to enter UID, email, or @username cleanly
      if (rawUserRef && (rawUserRef.includes('@') || rawUserRef.startsWith('@'))) {
        if (rawUserRef.startsWith('@')) {
          const unameSnap = await getDoc(doc(db, 'usernames', normalizeUsername(rawUserRef)));
          if (!unameSnap.exists()) {
            throw new AdminApiError(404, `No user found with username ${rawUserRef}.`, 'not_found');
          }
          const unameData = unameSnap.data() as { uid?: string; email?: string };
          rawUserRef = String(unameData.uid || '');
          resolvedEmail = resolvedEmail || String(unameData.email || '');
        } else {
          const profSnap = await getDocs(query(collection(db, 'user_profiles'), where('email', '==', rawUserRef.toLowerCase())));
          if (profSnap.empty) {
            throw new AdminApiError(
              404,
              `No signed-in user profile found for ${rawUserRef}. Have them sign in at /login first or enter their User ID (UID).`,
              'not_found',
            );
          }
          const profDoc = profSnap.docs[0];
          const profData = profDoc.data() as { email?: string; displayName?: string };
          rawUserRef = profDoc.id;
          resolvedEmail = resolvedEmail || String(profData.email || rawUserRef.toLowerCase());
          resolvedDisplayName = resolvedDisplayName || String(profData.displayName || '');
        }
      }

      const targetUid = sanitizeId(rawUserRef, 'user');
      if (targetUid === identity.uid) {
        throw new AdminApiError(400, 'Self-role changes are prohibited.', 'forbidden');
      }

      if (!resolvedEmail || !resolvedDisplayName) {
        try {
          const profSnap = await getDoc(doc(db, 'user_profiles', targetUid));
          if (profSnap.exists()) {
            const p = profSnap.data() as { email?: string; displayName?: string; username?: string };
            resolvedEmail = resolvedEmail || String(p.email || '');
            resolvedDisplayName = resolvedDisplayName || String(p.displayName || p.username || '');
          }
        } catch {
          // Ignore lookup error
        }
      }

      const active = Boolean(parsedBody.active);
      const role = clampStr(parsedBody.role || 'analyst_viewer', 40);
      const path = `admins/${targetUid}`;
      try {
        if (!active) {
          await deleteDoc(doc(db, 'admins', targetUid));
        } else {
          const existing = await getDoc(doc(db, 'admins', targetUid));
          if (existing.exists()) {
            await updateDoc(doc(db, 'admins', targetUid), {
              role,
              email: resolvedEmail || String((existing.data() as { email?: string }).email || `${targetUid}@workspace.user`),
              displayName: resolvedDisplayName || String((existing.data() as { displayName?: string }).displayName || targetUid),
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'admins', targetUid), {
              email: clampStr(resolvedEmail || `${targetUid}@workspace.user`, 200),
              displayName: clampStr(resolvedDisplayName || targetUid, 120),
              role,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
        await writeAuditLog('team', 'membership_updated', identity.uid, targetUid, {
          title: active ? `Role set to ${role}` : 'Admin access revoked',
        });
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    }

    // 6. Blog Comments Moderation & Permanent Deletion
    if (pathname === '/blog/comments' && method === 'GET') {
      if (!hasPermission(identity.role, 'blog', 'read')) {
        throw new AdminApiError(403, 'Access denied.', 'forbidden');
      }
      const status = (params.get('status') || '').trim();
      const page = Math.max(1, Number(params.get('page')) || 1);
      const size = 12;
      try {
        const qRef = status
          ? query(collection(db, 'blog_comments'), where('status', '==', status))
          : collection(db, 'blog_comments');
        const [snap, blogRecsSnap] = await Promise.all([
          getDocs(qRef),
          getDocs(query(collection(db, 'records'), where('module', '==', 'blog'))),
        ]);
        const blogLookup = new Map<string, { title: string; slug: string }>();
        for (const bd of blogRecsSnap.docs) {
          const bData = bd.data() as { title?: string; slug?: string };
          const info = { title: String(bData.title || bd.id), slug: String(bData.slug || bd.id) };
          blogLookup.set(bd.id, info);
          if (bData.slug) blogLookup.set(String(bData.slug), info);
        }
        const rows = snap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            const rawKey = String(data.postSlug || '');
            const matchedPost = blogLookup.get(rawKey);
            const resolvedSlug = matchedPost?.slug || rawKey;
            const resolvedTitle = matchedPost?.title || String(data.postTitle || rawKey || 'Article');
            const authorId = String(data.authorId || '');
            return {
              id: d.id,
              post_slug: resolvedSlug,
              post_title: resolvedTitle,
              post: { title: resolvedTitle, slug: resolvedSlug },
              author_id: authorId,
              author_name: String(data.authorName || 'Visitor'),
              author_email: '',
              is_public_visitor: !authorId || authorId === 'public_visitor',
              content: String(data.content || ''),
              status: String(data.status || 'pending'),
              revision: Number(data.revision || 1),
              created_at: toIso(data.createdAt),
              updated_at: toIso(data.updatedAt),
            };
          })
          .sort((a, b) => b.created_at.localeCompare(a.created_at));
        const total = rows.length;
        return { rows: rows.slice((page - 1) * size, page * size), total, page, size };
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'blog_comments');
      }
    }

    const commentMatch = pathname.match(/^\/blog\/comments\/([^/]+)$/);
    if (commentMatch && method === 'PATCH') {
      if (!hasPermission(identity.role, 'blog', 'publish')) {
        throw new AdminApiError(403, 'Publish permission denied.', 'forbidden');
      }
      const commentId = sanitizeId(commentMatch[1], 'cmt');
      const path = `blog_comments/${commentId}`;
      try {
        const snap = await getDoc(doc(db, 'blog_comments', commentId));
        if (!snap.exists()) throw new AdminApiError(404, 'Comment not found.');
        const data = snap.data() as Record<string, unknown>;
        const nextRev = Number(data.revision || 1) + 1;
        const newStatus = clampStr(parsedBody.status || 'approved', 20);
        await updateDoc(doc(db, 'blog_comments', commentId), {
          status: newStatus,
          revision: nextRev,
          updatedAt: serverTimestamp(),
        });
        await writeAuditLog('blog', `comment_${newStatus}`, identity.uid, commentId, {
          title: `${String(data.authorName || 'Visitor')} on ${String(data.postTitle || data.postSlug || commentId)}`,
        });
        return { ok: true, id: commentId, status: newStatus, revision: nextRev };
      } catch (err) {
        if (err instanceof AdminApiError) throw err;
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }

    if (commentMatch && method === 'DELETE') {
      if (!hasPermission(identity.role, 'blog', 'delete')) {
        throw new AdminApiError(403, 'Delete permission denied.', 'forbidden');
      }
      const commentId = sanitizeId(commentMatch[1], 'cmt');
      const path = `blog_comments/${commentId}`;
      try {
        const snap = await getDoc(doc(db, 'blog_comments', commentId));
        if (!snap.exists()) throw new AdminApiError(404, 'Comment not found.');
        const data = snap.data() as Record<string, unknown>;
        await deleteDoc(doc(db, 'blog_comments', commentId));
        await writeAuditLog('blog', 'comment_deleted', identity.uid, commentId, {
          title: `Deleted comment by ${String(data.authorName || 'Visitor')}`,
          permanent: true,
        });
        return { ok: true, id: commentId, permanent: true };
      } catch (err) {
        if (err instanceof AdminApiError) throw err;
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    }

    // 7. Free Growth Tools Admin Suite
    if (pathname === '/growth-tools' && method === 'GET') {
      const serverRes = await fetch('/api/tools', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { tools: [] }));
      const baseTools = Array.isArray(serverRes.tools) ? serverRes.tools : [];
      const snap = await getDocs(collection(db, 'growth_tools'));
      const ovMap = new Map(snap.docs.map((d) => [d.id, d.data() as Record<string, unknown>]));
      const tools = baseTools.map((t: Record<string, unknown>) => {
        const ov = ovMap.get(String(t.id));
        return ov
          ? {
              ...t,
              title: ov.title ?? t.title,
              description: ov.description ?? t.description,
              category: ov.category ?? t.category,
              enabled: ov.enabled ?? t.enabled,
              visible: ov.visible ?? t.visible,
              featured: ov.featured ?? t.featured,
              config: ov.config ?? t.config,
              revision: ov.revision ?? t.revision,
            }
          : t;
      });
      return { tools };
    }

    if (pathname === '/growth-tools/analytics' && method === 'GET') {
      const [subsSnap, leadsSnap, toolsRes] = await Promise.all([
        getDocs(collection(db, 'growth_submissions')),
        getDocs(collection(db, 'growth_leads')),
        this.handleRequest('/growth-tools', { method: 'GET' }) as Promise<{ tools: Array<{ enabled?: boolean }> }>,
      ]);
      const toolFilter = (params.get('tool') || '').trim();
      const subs = subsSnap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            tool_id: String(data.toolId || ''),
            status: String(data.status || 'completed'),
            error_code: String(data.errorCode || ''),
            device: String(data.device || 'desktop'),
            created_at: toIso(data.createdAt),
          };
        })
        .filter((s) => !toolFilter || s.tool_id === toolFilter)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));

      const subIds = new Set(subs.map((s) => s.id));
      const leadsCount = leadsSnap.docs.filter((d) => subIds.has(String((d.data() as { submissionId?: string }).submissionId || ''))).length;
      const byTool: Record<string, number> = {};
      const byDevice: Record<string, number> = {};
      const byDay: Record<string, number> = {};
      for (const s of subs) {
        byTool[s.tool_id] = (byTool[s.tool_id] || 0) + 1;
        byDevice[s.device] = (byDevice[s.device] || 0) + 1;
        const day = s.created_at.slice(0, 10);
        byDay[day] = (byDay[day] || 0) + 1;
      }
      const usage = Object.entries(byTool).map(([tool_id, total]) => ({ tool_id, total }));
      const trend = Object.entries(byDay)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, runs]) => ({ date, runs, value: runs }));
      const totalTools = toolsRes.tools.length;
      const activeTools = toolsRes.tools.filter((t) => t.enabled !== false).length;

      return {
        totalTools,
        activeTools,
        inactiveTools: totalTools - activeTools,
        submissions: subs.length,
        successful: subs.filter((s) => s.status === 'completed').length,
        failed: subs.filter((s) => s.status === 'failed').length,
        processing: 0,
        leads: leadsCount,
        reports: subs.filter((s) => s.status === 'completed').length,
        devices: Object.entries(byDevice).map(([device, total]) => ({ device, total })),
        usage,
        byTool: usage,
        trend,
        recent: subs.slice(0, 10),
        errors: subs.filter((s) => s.status === 'failed').slice(0, 10),
        observedAt: new Date().toISOString(),
      };
    }

    if (pathname === '/growth-tools/submissions' && method === 'GET') {
      const toolFilter = (params.get('tool') || '').trim();
      const statusFilter = (params.get('status') || '').trim();
      const qStr = (params.get('q') || '').trim().toLowerCase();
      const page = Math.max(1, Number(params.get('page')) || 1);
      const size = 12;
      const [subsSnap, leadsSnap] = await Promise.all([
        getDocs(collection(db, 'growth_submissions')),
        getDocs(collection(db, 'growth_leads')),
      ]);
      const leadBySub = new Map<string, Record<string, unknown>>();
      for (const l of leadsSnap.docs) {
        const ld = l.data() as Record<string, unknown>;
        leadBySub.set(String(ld.submissionId || ''), {
          id: l.id,
          name: ld.name,
          email: ld.email,
          company: ld.company,
          status: ld.status,
        });
      }
      const rows = subsSnap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            tool_id: String(data.toolId || ''),
            status: String(data.status || 'completed'),
            error_code: String(data.errorCode || ''),
            device: String(data.device || 'desktop'),
            inputs: (data.inputs || {}) as Record<string, unknown>,
            result: (data.result || null) as Record<string, unknown> | null,
            lead: leadBySub.get(d.id) || null,
            report: null,
            created_at: toIso(data.createdAt),
          };
        })
        .filter((r) => (!toolFilter || r.tool_id === toolFilter) && (!statusFilter || r.status === statusFilter))
        .filter((r) => !qStr || JSON.stringify(r).toLowerCase().includes(qStr))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return { rows: rows.slice((page - 1) * size, page * size), total: rows.length, page, size };
    }

    if (pathname === '/growth-tools/leads' && method === 'GET') {
      const page = Math.max(1, Number(params.get('page')) || 1);
      const size = 12;
      const statusFilter = (params.get('status') || '').trim();
      const qStr = (params.get('q') || '').trim().toLowerCase();
      const snap = await getDocs(collection(db, 'growth_leads'));
      const rows = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            submission_id: String(data.submissionId || ''),
            name: String(data.name || ''),
            email: String(data.email || ''),
            phone: String(data.phone || ''),
            company: String(data.company || ''),
            purpose: String(data.message || ''),
            message: String(data.message || ''),
            delivery_consent: Boolean(data.deliveryConsent),
            marketing_consent: Boolean(data.marketingConsent),
            consented_at: toIso(data.createdAt),
            status: String(data.status || 'new'),
            internal_note: String(data.note || ''),
            note: String(data.note || ''),
            owner_id: String(data.owner || ''),
            owner: String(data.owner || ''),
            revision: Number(data.revision || 1),
            created_at: toIso(data.createdAt),
            updated_at: toIso(data.updatedAt),
            submission: { id: String(data.submissionId || ''), tool_id: String(data.toolId || '') },
          };
        })
        .filter((r) => !statusFilter || r.status === statusFilter)
        .filter((r) => !qStr || `${r.name} ${r.email} ${r.company}`.toLowerCase().includes(qStr))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return { rows: rows.slice((page - 1) * size, page * size), total: rows.length, page, size };
    }

    const growthLeadMatch = pathname.match(/^\/growth-tools\/leads\/([^/]+)$/);
    if (growthLeadMatch && method === 'PATCH') {
      const leadId = sanitizeId(growthLeadMatch[1], 'gl');
      const snap = await getDoc(doc(db, 'growth_leads', leadId));
      if (!snap.exists()) throw new AdminApiError(404, 'Tool lead not found.');
      const cur = snap.data() as Record<string, unknown>;
      const nextRev = Number(cur.revision || 1) + 1;
      const newStatus = clampStr(parsedBody.status || 'new', 30);
      await updateDoc(doc(db, 'growth_leads', leadId), {
        status: newStatus,
        note: clampStr(parsedBody.note ?? cur.note ?? '', 4000),
        owner: clampStr(parsedBody.owner ?? cur.owner ?? '', 128),
        revision: nextRev,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('free-tools', 'growth_lead_updated', identity.uid, leadId, {
        title: String(cur.name || leadId),
        status: newStatus,
      });
      return { ok: true, id: leadId, status: newStatus, revision: nextRev };
    }

    if (pathname === '/growth-tools/reports' && method === 'GET') {
      return { rows: [], total: 0, page: 1, size: 12 };
    }

    if (pathname === '/growth-tools/methods' && method === 'GET') {
      return { rows: [] };
    }

    if (pathname === '/growth-tools/integrations' && method === 'GET') {
      const health = await fetch('/api/health').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
      const aiConfigured = Boolean((health as { aiConfigured?: boolean }).aiConfigured);
      return {
        integrations: [
          {
            id: 'gemini_chat',
            title: 'Gemini AI Assistant',
            status: aiConfigured ? 'connected' : 'not_connected',
            message: aiConfigured ? 'Server AI assistant key configured.' : 'Set GEMINI_API_KEY in server environment.',
            secretReference: 'GEMINI_API_KEY',
            lastCheck: new Date().toISOString(),
          },
          {
            id: 'firebase_firestore',
            title: 'Cloud Firestore Permanent Storage',
            status: 'connected',
            message: 'Connected to Cloud Firestore across all devices.',
            secretReference: firebaseConfig.firestoreDatabaseId,
            lastCheck: new Date().toISOString(),
          },
        ],
      };
    }

    const gtTestMatch = pathname.match(/^\/growth-tools\/integrations\/([^/]+)\/test$/);
    if (gtTestMatch && method === 'POST') {
      const id = gtTestMatch[1];
      if (id === 'firebase_firestore') {
        await testConnection();
        return { ok: true, message: 'Cloud Firestore connection is active and verified.' };
      }
      const health = await fetch('/api/health').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
      const ok = Boolean((health as { aiConfigured?: boolean }).aiConfigured);
      return { ok, message: ok ? 'GEMINI_API_KEY is configured on the server.' : 'GEMINI_API_KEY is not configured yet.' };
    }

    const gtExportMatch = pathname.match(/^\/growth-tools\/export\/([a-z-]+)$/);
    if (gtExportMatch && method === 'GET') {
      const kind = gtExportMatch[1];
      const esc = (v: unknown) => {
        const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
        const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
        return `"${safe.replaceAll('"', '""')}"`;
      };
      if (kind === 'leads') {
        const res = (await this.handleRequest('/growth-tools/leads?size=100', { method: 'GET' })) as {
          rows: Array<Record<string, unknown>>;
        };
        const csv = [
          ['ID', 'Name', 'Email', 'Company', 'Phone', 'Status', 'Created At'].map(esc).join(','),
          ...res.rows.map((r) => [r.id, r.name, r.email, r.company, r.phone, r.status, r.created_at].map(esc).join(',')),
        ].join('\n');
        return new Blob([csv], { type: 'text/csv;charset=utf-8' });
      }
      const res = (await this.handleRequest('/growth-tools/submissions?size=100', { method: 'GET' })) as {
        rows: Array<Record<string, unknown>>;
      };
      const csv = [
        ['ID', 'Tool', 'Status', 'Device', 'Created At'].map(esc).join(','),
        ...res.rows.map((r) => [r.id, r.tool_id, r.status, r.device, r.created_at].map(esc).join(',')),
      ].join('\n');
      return new Blob([csv], { type: 'text/csv;charset=utf-8' });
    }

    const growthToolPatchMatch = pathname.match(/^\/growth-tools\/([^/]+)$/);
    if (growthToolPatchMatch && method === 'PATCH') {
      const toolId = sanitizeId(growthToolPatchMatch[1], 'tool');
      const ref = doc(db, 'growth_tools', toolId);
      const snap = await getDoc(ref);
      const serverTools = (await fetch('/api/tools').then((r) => (r.ok ? r.json() : { tools: [] }))) as {
        tools: Array<Record<string, unknown>>;
      };
      const base = serverTools.tools.find((t) => t.id === toolId) || {};
      if (!snap.exists()) {
        await setDoc(ref, {
          title: clampStr(parsedBody.title ?? base.title ?? toolId, 200),
          description: clampStr(parsedBody.description ?? base.description ?? '', 1000),
          category: clampStr(parsedBody.category ?? base.category ?? 'General', 100),
          hub: clampStr(base.hub || 'free', 20),
          kind: clampStr(base.kind || 'financial_scenario', 60),
          provider: clampStr(base.provider || '', 60),
          featured: Boolean(parsedBody.featured ?? base.featured ?? false),
          enabled: parsedBody.enabled !== undefined ? Boolean(parsedBody.enabled) : Boolean(base.enabled ?? true),
          visible: parsedBody.visible !== undefined ? Boolean(parsedBody.visible) : Boolean(base.visible ?? true),
          displayOrder: Number(base.displayOrder || 0),
          methodologyVersion: clampStr(base.methodologyVersion || '1.0.0', 40),
          config: (stripUndefined(parsedBody.config ?? base.config ?? {}) as Record<string, unknown>) || {},
          revision: 1,
          updatedAt: serverTimestamp(),
        });
        await writeAuditLog('free-tools', 'growth_tool_updated', identity.uid, toolId, {
          title: String(parsedBody.title ?? base.title ?? toolId),
        });
        return { ok: true, id: toolId, revision: 1 };
      }
      const cur = snap.data() as Record<string, unknown>;
      const nextRev = Number(cur.revision || 1) + 1;
      await updateDoc(ref, {
        title: clampStr(parsedBody.title ?? cur.title, 200),
        description: clampStr(parsedBody.description ?? cur.description, 1000),
        category: clampStr(parsedBody.category ?? cur.category, 100),
        enabled: parsedBody.enabled !== undefined ? Boolean(parsedBody.enabled) : Boolean(cur.enabled),
        visible: parsedBody.visible !== undefined ? Boolean(parsedBody.visible) : Boolean(cur.visible),
        featured: parsedBody.featured !== undefined ? Boolean(parsedBody.featured) : Boolean(cur.featured),
        config: (stripUndefined(parsedBody.config ?? cur.config ?? {}) as Record<string, unknown>) || {},
        revision: nextRev,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('free-tools', 'growth_tool_updated', identity.uid, toolId, {
        title: String(parsedBody.title ?? cur.title),
      });
      return { ok: true, id: toolId, revision: nextRev };
    }

    if (pathname === '/free-tools/runs' && method === 'GET') {
      const snap = await getDocs(collection(db, 'growth_submissions'));
      const rows = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            tool_id: String(data.toolId || ''),
            status: String(data.status || 'completed'),
            created_at: toIso(data.createdAt),
          };
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 50);
      return { rows };
    }

    if (pathname === '/leads/import' && method === 'POST') {
      if (!hasPermission(identity.role, 'leads', 'write')) {
        throw new AdminApiError(403, 'Write permission denied.', 'forbidden');
      }
      const rows = Array.isArray(parsedBody.rows) ? (parsedBody.rows as Array<Record<string, unknown>>) : [];
      if (!rows.length) throw new AdminApiError(400, 'No CSV rows supplied for import.');

      const existingSnap = await getDocs(query(collection(db, 'records'), where('module', '==', 'leads')));
      const existingPubSnap = await getDocs(collection(db, 'public_leads'));
      const existingEmails = new Set<string>();
      for (const d of existingSnap.docs) {
        const em = String(((d.data() as { body?: { email?: string } }).body?.email) || '').toLowerCase();
        if (em) existingEmails.add(em);
      }
      for (const d of existingPubSnap.docs) {
        const em = String((d.data() as { email?: string }).email || '').toLowerCase();
        if (em) existingEmails.add(em);
      }

      let created = 0;
      let skipped = 0;
      for (const row of rows.slice(0, 500)) {
        const email = clampStr(row.email || row.Email || '', 254).toLowerCase();
        const name = clampStr(row.name || row.Name || row.title || email || 'Imported Contact', 500);
        if (email && existingEmails.has(email)) {
          skipped++;
          continue;
        }
        if (email) existingEmails.add(email);
        const id = newId();
        const bodyObj = {
          name,
          email,
          phone: clampStr(row.phone || row.Phone || '', 40),
          company: clampStr(row.company || row.Company || '', 160),
          service: clampStr(row.service || row.Service || 'CSV Import', 240),
          source: 'csv_import',
          notes: clampStr(row.notes || '', 5000),
        };
        await setDoc(doc(db, 'records', id), {
          module: 'leads',
          title: name,
          slug: '',
          status: 'new',
          body: bodyObj,
          revision: 1,
          ownerId: identity.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'records', id, 'revisions', 'rev_1'), {
          recordId: id,
          module: 'leads',
          revision: 1,
          title: name,
          status: 'new',
          body: bodyObj,
          actorId: identity.uid,
          createdAt: serverTimestamp(),
        });
        created++;
      }
      await writeAuditLog('leads', 'leads_csv_imported', identity.uid, '', {
        title: `Imported ${created} leads (${skipped} skipped)`,
      });
      return { ok: true, created, skipped };
    }

    if (pathname === '/tools/calculate' && method === 'POST') {
      const res = await fetch('/api/admin/tools/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-ND-Request': 'admin' },
        body: options.body || '{}',
      });
      return res.json();
    }

    if (pathname === '/seo/scan' && method === 'POST') {
      const res = await fetch('/api/admin/seo/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-ND-Request': 'admin' },
        body: '{}',
      }).catch(() => null);
      const data = res && res.ok ? await res.json() : { issues: [], source: 'Local workspace HTML check' };
      const id = newId();
      const ts = new Date().toISOString();
      const bodyObj = {
        source: 'Local workspace HTML scan',
        observed_at: ts,
        issues_count: Array.isArray(data.issues) ? data.issues.length : 0,
        issues: Array.isArray(data.issues) ? data.issues : [],
      };
      await setDoc(doc(db, 'records', id), {
        module: 'seo',
        title: `Local SEO Scan (${ts.slice(0, 10)})`,
        slug: '',
        status: bodyObj.issues_count ? 'open' : 'resolved',
        body: bodyObj,
        revision: 1,
        ownerId: identity.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('seo', 'seo_local_scan', identity.uid, id, {
        title: `Local SEO scan (${bodyObj.issues_count} findings)`,
      });
      return { id, ...data };
    }

    // 8. Unified Versioned Module CRUD (/:module, /:module/:id, /:module/:id/history, /:module/:id/restore)
    const historyMatch = pathname.match(/^\/([a-z-]+)\/([^/]+)\/history$/);
    if (historyMatch && method === 'GET') {
      const [, mod, rawId] = historyMatch;
      if (!VALID_CRUD_MODULES.has(mod) || !hasPermission(identity.role, mod, 'read')) {
        throw new AdminApiError(403, 'Access denied.', 'forbidden');
      }
      const recordId = sanitizeId(rawId, mod);
      const [revSnap, auditSnap] = await Promise.all([
        getDocs(query(collection(db, 'records', recordId, 'revisions'), orderBy('revision', 'desc'))),
        getDocs(query(collection(db, 'audit_logs'), where('recordId', '==', recordId))),
      ]);
      const versions = revSnap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const body = (data.body && typeof data.body === 'object' ? data.body : {}) as Record<string, unknown>;
        return {
          id: d.id,
          record_id: recordId,
          module: String(data.module || mod),
          revision: Number(data.revision || 1),
          title: String(data.title || ''),
          status: String(data.status || 'draft'),
          body,
          snapshot: { title: String(data.title || ''), status: String(data.status || 'draft'), body },
          actor_id: String(data.actorId || ''),
          created_at: toIso(data.createdAt),
        };
      });
      const events = auditSnap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            module: String(data.module || mod),
            action: String(data.action || ''),
            actor_id: String(data.actorId || ''),
            record_id: recordId,
            details: (data.details || {}) as Record<string, unknown>,
            created_at: toIso(data.createdAt),
          };
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return { versions, events, revisions: versions, audit: events };
    }

    const restoreMatch = pathname.match(/^\/([a-z-]+)\/([^/]+)\/restore$/);
    if (restoreMatch && method === 'POST') {
      const [, mod, rawId] = restoreMatch;
      if (!VALID_CRUD_MODULES.has(mod) || !hasPermission(identity.role, mod, 'write')) {
        throw new AdminApiError(403, 'Write permission denied.', 'forbidden');
      }
      const recordId = sanitizeId(rawId, mod);
      const targetRev = Number(parsedBody.revision);
      const recSnap = await getDoc(doc(db, 'records', recordId));
      if (!recSnap.exists()) throw new AdminApiError(404, 'Record not found.');
      const revSnap = await getDoc(doc(db, 'records', recordId, 'revisions', `rev_${targetRev}`));
      if (!revSnap.exists()) throw new AdminApiError(404, 'Requested revision not found.');
      const cur = recSnap.data() as Record<string, unknown>;
      const revData = revSnap.data() as Record<string, unknown>;
      const nextRev = Number(cur.revision || 1) + 1;
      const bodyObj = (revData.body && typeof revData.body === 'object' ? revData.body : {}) as Record<string, unknown>;
      const title = clampStr(revData.title || cur.title, 500);
      await updateDoc(doc(db, 'records', recordId), {
        title,
        status: 'draft',
        body: stripUndefined(bodyObj) as Record<string, unknown>,
        revision: nextRev,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'records', recordId, 'revisions', `rev_${nextRev}`), {
        recordId,
        module: mod,
        revision: nextRev,
        title,
        status: 'draft',
        body: stripUndefined(bodyObj) as Record<string, unknown>,
        actorId: identity.uid,
        createdAt: serverTimestamp(),
      });
      await writeAuditLog(mod, 'revision_restored', identity.uid, recordId, {
        title,
        restoredFrom: targetRev,
      });
      const updatedSnap = await getDoc(doc(db, 'records', recordId));
      return serializeRecordDoc(recordId, updatedSnap.data() as Record<string, unknown>);
    }

    const itemMatch = pathname.match(/^\/([a-z-]+)\/([^/]+)$/);
    if (itemMatch) {
      const [, mod, rawId] = itemMatch;
      if (!VALID_CRUD_MODULES.has(mod)) {
        throw new AdminApiError(404, 'Module not found.');
      }
      const recordId = sanitizeId(rawId, mod);

      if (method === 'PATCH') {
        if (!hasPermission(identity.role, mod, 'write')) {
          throw new AdminApiError(403, 'Write permission denied.', 'forbidden');
        }
        const recRef = doc(db, 'records', recordId);
        const recSnap = await getDoc(recRef);

        // Handle updating records captured in public_leads / public_appointments
        if (!recSnap.exists() && mod === 'leads') {
          const pubLeadRef = doc(db, 'public_leads', recordId);
          const pubLeadSnap = await getDoc(pubLeadRef);
          if (pubLeadSnap.exists()) {
            const cur = pubLeadSnap.data() as Record<string, unknown>;
            const bodyIn = (parsedBody.body && typeof parsedBody.body === 'object' ? parsedBody.body : {}) as Record<string, unknown>;
            const nextStatus = clampStr(parsedBody.status ?? cur.status ?? 'new', 30);
            await updateDoc(pubLeadRef, {
              name: clampStr(parsedBody.title ?? bodyIn.name ?? cur.name, 160),
              email: clampStr(bodyIn.email ?? cur.email, 254),
              phone: clampStr(bodyIn.phone ?? cur.phone, 40),
              company: clampStr(bodyIn.company ?? cur.company, 160),
              service: clampStr(bodyIn.service ?? cur.service, 240),
              notes: clampStr(bodyIn.notes ?? cur.notes, 5000),
              payload: stripUndefined(bodyIn) as Record<string, unknown>,
              status: nextStatus,
              updatedAt: serverTimestamp(),
            });
            await writeAuditLog(mod, 'record_updated', identity.uid, recordId, {
              title: String(parsedBody.title ?? cur.name),
              status: nextStatus,
            });
            const refreshed = await getDoc(pubLeadRef);
            return serializePublicLeadAsRecord(recordId, refreshed.data() as Record<string, unknown>);
          }
        }

        if (!recSnap.exists() && (mod === 'appointments' || mod === 'availability')) {
          const pubApptRef = doc(db, 'public_appointments', recordId);
          const pubApptSnap = await getDoc(pubApptRef);
          if (pubApptSnap.exists()) {
            const cur = pubApptSnap.data() as Record<string, unknown>;
            const bodyIn = (parsedBody.body && typeof parsedBody.body === 'object' ? parsedBody.body : {}) as Record<string, unknown>;
            const nextStatus = clampStr(parsedBody.status ?? cur.status ?? 'requested', 30);
            await updateDoc(pubApptRef, {
              name: clampStr(bodyIn.name ?? cur.name, 160),
              email: clampStr(bodyIn.email ?? cur.email, 254),
              phone: clampStr(bodyIn.phone ?? cur.phone, 40),
              company: clampStr(bodyIn.company ?? cur.company, 160),
              service: clampStr(bodyIn.service ?? cur.service, 240),
              solution: clampStr(bodyIn.solution ?? cur.solution, 240),
              industry: clampStr(bodyIn.industry ?? cur.industry, 240),
              preferredDate: clampStr(bodyIn.preferred_date ?? cur.preferredDate, 80),
              startsAt: clampStr(bodyIn.starts_at ?? cur.startsAt, 80),
              timezone: clampStr(bodyIn.timezone ?? cur.timezone, 80),
              notes: clampStr(bodyIn.notes ?? cur.notes, 5000),
              status: nextStatus,
              updatedAt: serverTimestamp(),
            });
            await writeAuditLog(mod, 'record_updated', identity.uid, recordId, {
              title: String(parsedBody.title ?? cur.name),
              status: nextStatus,
            });
            const refreshed = await getDoc(pubApptRef);
            return serializePublicAppointmentAsRecord(recordId, refreshed.data() as Record<string, unknown>);
          }
        }

        if (!recSnap.exists()) throw new AdminApiError(404, 'Record not found.');
        const cur = recSnap.data() as Record<string, unknown>;
        if (parsedBody.revision !== undefined && Number(parsedBody.revision) !== Number(cur.revision)) {
          throw new AdminApiError(
            409,
            'This record was updated elsewhere. Refresh to load the latest revision.',
            'revision_conflict',
          );
        }
        const title = clampStr(parsedBody.title !== undefined ? parsedBody.title : cur.title, 500) || String(cur.title);
        const status = clampStr(parsedBody.status !== undefined ? parsedBody.status : cur.status, 40);
        const rawBody =
          parsedBody.body && typeof parsedBody.body === 'object'
            ? { ...(parsedBody.body as Record<string, unknown>) }
            : { ...((cur.body as Record<string, unknown>) || {}) };
        const baseSlug = rawBody.slug ? slugify(String(rawBody.slug)) : String(cur.slug || '') || slugify(title);
        const slug = mod === 'blog' ? await ensureUniqueBlogSlug(baseSlug, recordId) : baseSlug.slice(0, 180);
        if (slug) rawBody.slug = slug;
        const nextRev = Number(cur.revision || 1) + 1;
        const cleanBody = stripUndefined(rawBody) as Record<string, unknown>;

        try {
          await updateDoc(recRef, {
            title,
            slug,
            status,
            body: cleanBody,
            revision: nextRev,
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'records', recordId, 'revisions', `rev_${nextRev}`), {
            recordId,
            module: String(cur.module || mod),
            revision: nextRev,
            title,
            status,
            body: cleanBody,
            actorId: identity.uid,
            createdAt: serverTimestamp(),
          });
          await writeAuditLog(mod, 'record_updated', identity.uid, recordId, { title, status });
          const updatedSnap = await getDoc(recRef);
          return serializeRecordDoc(recordId, updatedSnap.data() as Record<string, unknown>);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `records/${recordId}`);
        }
      }

      if (method === 'DELETE') {
        if (!hasPermission(identity.role, mod, 'delete')) {
          throw new AdminApiError(403, 'Delete permission denied.', 'forbidden');
        }
        try {
          // Delete from public_leads / public_appointments if applicable
          if (mod === 'leads') {
            const pubLeadSnap = await getDoc(doc(db, 'public_leads', recordId));
            if (pubLeadSnap.exists()) {
              const title = String((pubLeadSnap.data() as { name?: string }).name || recordId);
              await deleteDoc(doc(db, 'public_leads', recordId));
              await writeAuditLog(mod, 'record_deleted', identity.uid, recordId, { title, permanent: true });
              return { ok: true, id: recordId, permanent: true };
            }
          }
          if (mod === 'appointments' || mod === 'availability') {
            const pubApptSnap = await getDoc(doc(db, 'public_appointments', recordId));
            if (pubApptSnap.exists()) {
              const title = String((pubApptSnap.data() as { name?: string }).name || recordId);
              await deleteDoc(doc(db, 'public_appointments', recordId));
              await writeAuditLog(mod, 'record_deleted', identity.uid, recordId, { title, permanent: true });
              return { ok: true, id: recordId, permanent: true };
            }
          }

          const recRef = doc(db, 'records', recordId);
          const recSnap = await getDoc(recRef);
          if (!recSnap.exists()) throw new AdminApiError(404, 'Record not found.');
          const cur = recSnap.data() as Record<string, unknown>;

          // Delete subcollection revisions
          const revSnap = await getDocs(collection(db, 'records', recordId, 'revisions'));
          await Promise.all(revSnap.docs.map((d) => deleteDoc(d.ref)));

          // Delete parent document permanently
          await deleteDoc(recRef);

          // Delete associated comments & keep blog_seeded set so deleted blog posts NEVER re-seed
          if (mod === 'blog') {
            const slug = String(cur.slug || '');
            const keys = [slug, recordId].filter(Boolean);
            if (keys.length) {
              const cmtSnap = await getDocs(query(collection(db, 'blog_comments'), where('postSlug', 'in', keys)));
              await Promise.all(cmtSnap.docs.map((d) => deleteDoc(d.ref)));
            }
            await setDoc(doc(db, 'app_meta', 'blog_seeded'), {
              seeded: true,
              updatedAt: serverTimestamp(),
            });
          }

          await writeAuditLog(mod, 'record_deleted', identity.uid, recordId, {
            title: String(cur.title || recordId),
            slug: String(cur.slug || ''),
            permanent: true,
          });
          return { ok: true, id: recordId, permanent: true };
        } catch (err) {
          if (err instanceof AdminApiError) throw err;
          handleFirestoreError(err, OperationType.DELETE, `records/${recordId}`);
        }
      }
    }

    // Module CSV export (/:module/export)
    const exportMatch = pathname.match(/^\/([a-z-]+)\/export$/);
    if (exportMatch && method === 'GET') {
      const mod = exportMatch[1];
      if (!VALID_CRUD_MODULES.has(mod) || !hasPermission(identity.role, mod, 'read')) {
        throw new AdminApiError(403, 'Export permission denied.', 'forbidden');
      }
      const res = (await this.handleRequest(`/${mod}?size=100`, { method: 'GET' })) as {
        rows: Array<ReturnType<typeof serializeRecordDoc>>;
      };
      const esc = (v: unknown) => {
        const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
        const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
        return `"${safe.replaceAll('"', '""')}"`;
      };
      const csv = [
        ['ID', 'Title', 'Slug', 'Status', 'Revision', 'Created At', 'Updated At', 'Data'].map(esc).join(','),
        ...res.rows.map((r) => [r.id, r.title, r.slug, r.status, r.revision, r.created_at, r.updated_at, r.body].map(esc).join(',')),
      ].join('\n');
      await writeAuditLog(mod, 'records_exported', identity.uid, '', {
        title: `Exported ${res.rows.length} ${mod} records`,
      });
      return new Blob([csv], { type: 'text/csv;charset=utf-8' });
    }

    // Module list & create (/:module)
    const modMatch = pathname.match(/^\/([a-z-]+)$/);
    if (modMatch) {
      const mod = modMatch[1];
      if (!VALID_CRUD_MODULES.has(mod)) {
        throw new AdminApiError(404, 'Module not found.');
      }

      if (method === 'GET') {
        if (!hasPermission(identity.role, mod, 'read')) {
          throw new AdminApiError(403, 'Access denied for this module.', 'forbidden');
        }
        try {
          const snap = await getDocs(query(collection(db, 'records'), where('module', '==', mod)));
          let rows = snap.docs.map((d) => serializeRecordDoc(d.id, d.data() as Record<string, unknown>));

          if (mod === 'leads') {
            const pubLeads = await getDocs(collection(db, 'public_leads'));
            rows = [
              ...rows,
              ...pubLeads.docs.map((d) => serializePublicLeadAsRecord(d.id, d.data() as Record<string, unknown>)),
            ];
          } else if (mod === 'appointments' || mod === 'availability') {
            const pubAppts = await getDocs(collection(db, 'public_appointments'));
            rows = [
              ...rows,
              ...pubAppts.docs.map((d) => serializePublicAppointmentAsRecord(d.id, d.data() as Record<string, unknown>)),
            ];
          }

          const status = (params.get('status') || '').trim();
          const qStr = (params.get('q') || '').trim().toLowerCase();
          const from = (params.get('from') || '').trim();
          const to = (params.get('to') || '').trim();
          const page = Math.max(1, Number(params.get('page')) || 1);
          const size = Math.min(100, Math.max(1, Number(params.get('size')) || 12));

          rows = rows
            .filter((r) => !status || r.status === status)
            .filter((r) => !from || r.created_at >= from)
            .filter((r) => !to || r.created_at <= to)
            .filter(
              (r) =>
                !qStr ||
                r.title.toLowerCase().includes(qStr) ||
                r.slug.toLowerCase().includes(qStr) ||
                JSON.stringify(r.body).toLowerCase().includes(qStr),
            )
            .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

          const total = rows.length;
          return {
            rows: rows.slice((page - 1) * size, page * size),
            total,
            page,
            size,
          };
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, `records(${mod})`);
        }
      }

      if (method === 'POST') {
        if (!hasPermission(identity.role, mod, 'write')) {
          throw new AdminApiError(403, 'Write permission denied.', 'forbidden');
        }
        const title = clampStr(parsedBody.title, 500);
        if (!title) throw new AdminApiError(400, 'Record title is required.');

        let status = clampStr(parsedBody.status || 'draft', 40);
        if (mod === 'blog' && status !== 'archived' && hasPermission(identity.role, 'blog', 'publish')) {
          status = 'published';
        }
        const rawBody =
          parsedBody.body && typeof parsedBody.body === 'object'
            ? { ...(parsedBody.body as Record<string, unknown>) }
            : {};
        const baseSlug = rawBody.slug ? slugify(String(rawBody.slug)) : slugify(title);
        const slug = mod === 'blog' ? await ensureUniqueBlogSlug(baseSlug) : baseSlug.slice(0, 180);
        if (slug) rawBody.slug = slug;

        const id = newId();
        const cleanBody = stripUndefined(rawBody) as Record<string, unknown>;
        try {
          await setDoc(doc(db, 'records', id), {
            module: mod,
            title,
            slug,
            status,
            body: cleanBody,
            revision: 1,
            ownerId: identity.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'records', id, 'revisions', 'rev_1'), {
            recordId: id,
            module: mod,
            revision: 1,
            title,
            status,
            body: cleanBody,
            actorId: identity.uid,
            createdAt: serverTimestamp(),
          });
          await writeAuditLog(mod, 'record_created', identity.uid, id, { title, status });
          const createdSnap = await getDoc(doc(db, 'records', id));
          return serializeRecordDoc(id, createdSnap.data() as Record<string, unknown>);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `records/${id}`);
        }
      }
    }

    throw new AdminApiError(404, `Endpoint ${pathname} not found.`, 'not_found');
  },
};

declare global {
  interface Window {
    __ndFirebasePublic?: typeof firebasePublic;
    __ndFirebaseAdmin?: typeof firebaseAdmin;
  }
}

if (typeof window !== 'undefined') {
  window.__ndFirebasePublic = firebasePublic;
  window.__ndFirebaseAdmin = firebaseAdmin;
}
