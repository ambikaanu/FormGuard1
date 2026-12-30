import type { ActivityRecord, WorkoutPlan } from '../types';
import { generateMockActivities } from '../data/mockData';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password?: string; // simple client-side demo auth only
  isDemo?: boolean;
  goal?: string;
  onboardingComplete: boolean;
  createdAt: string;
}

export interface UserDataBundle {
  activities: ActivityRecord[];
  workouts?: WorkoutPlan[];
  goal?: string;
  onboardingComplete?: boolean;
}

const ACCOUNTS_KEY = 'formguard_accounts_v1';
const ACTIVE_USER_KEY = 'formguard_active_user_id_v1';

export function getUserDataKey(userId: string): string {
  return `formguard_user_${userId}`;
}

const DEMO_ACCOUNT: UserAccount = {
  id: 'demo',
  name: 'Maya Chen',
  email: 'demo@formguard.app',
  isDemo: true,
  goal: 'Injury Prevention',
  onboardingComplete: false,
  createdAt: new Date(Date.now() - 14 * 86_400_000).toISOString(),
};

function readAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return [DEMO_ACCOUNT];
}

function writeAccounts(accounts: UserAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore quota errors
  }
}

export function listAccounts(): UserAccount[] {
  const accounts = readAccounts();
  if (!accounts.some((a) => a.id === 'demo')) {
    const withDemo = [DEMO_ACCOUNT, ...accounts];
    writeAccounts(withDemo);
    return withDemo;
  }
  return accounts;
}

export function getActiveUser(): UserAccount | null {
  try {
    const activeId = localStorage.getItem(ACTIVE_USER_KEY);
    if (!activeId) return null;
    const accounts = listAccounts();
    return accounts.find((a) => a.id === activeId) ?? null;
  } catch {
    return null;
  }
}

export function setActiveUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(ACTIVE_USER_KEY, userId);
    } else {
      localStorage.removeItem(ACTIVE_USER_KEY);
    }
  } catch {
    // ignore
  }
}

export function ensureDemoSeeded(): UserAccount {
  const accounts = listAccounts();
  let demo = accounts.find((a) => a.id === 'demo');
  if (!demo) {
    demo = { ...DEMO_ACCOUNT };
    writeAccounts([demo, ...accounts]);
  }
  const key = getUserDataKey('demo');
  try {
    const existing = localStorage.getItem(key);
    if (!existing) {
      const bundle: UserDataBundle = {
        activities: generateMockActivities(),
        goal: demo.goal,
        onboardingComplete: demo.onboardingComplete,
      };
      localStorage.setItem(key, JSON.stringify(bundle));
    }
  } catch {
    // ignore
  }
  return demo;
}

export function loadUserActivities(userId: string): ActivityRecord[] {
  if (userId === 'demo') {
    ensureDemoSeeded();
  }
  try {
    const raw = localStorage.getItem(getUserDataKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as UserDataBundle;
      if (Array.isArray(parsed.activities)) {
        return parsed.activities;
      }
    }
  } catch {
    // ignore
  }
  if (userId === 'demo') {
    const seeded = generateMockActivities();
    saveUserActivities('demo', seeded);
    return seeded;
  }
  return [];
}

export function saveUserActivities(userId: string, activities: ActivityRecord[]): void {
  try {
    const key = getUserDataKey(userId);
    let existing: Partial<UserDataBundle> = {};
    const raw = localStorage.getItem(key);
    if (raw) {
      existing = JSON.parse(raw) as Partial<UserDataBundle>;
    }
    const next: UserDataBundle = {
      ...existing,
      activities,
    };
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadUserWorkouts(userId: string): WorkoutPlan[] {
  try {
    const raw = localStorage.getItem(getUserDataKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as UserDataBundle;
      if (Array.isArray(parsed.workouts)) return parsed.workouts;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveUserWorkouts(userId: string, workouts: WorkoutPlan[]): void {
  try {
    const key = getUserDataKey(userId);
    let existing: Partial<UserDataBundle> = {};
    const raw = localStorage.getItem(key);
    if (raw) {
      existing = JSON.parse(raw) as Partial<UserDataBundle>;
    }
    const next: UserDataBundle = {
      activities: existing.activities ?? [],
      ...existing,
      workouts,
    };
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

export function resetUserToDemoActivities(userId: string): ActivityRecord[] {
  const seeded = generateMockActivities();
  saveUserActivities(userId, seeded);
  return seeded;
}

export function createUserAccount(input: {
  name: string;
  email: string;
  password?: string;
}): { ok: true; user: UserAccount } | { ok: false; error: string } {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password?.trim() || undefined;

  if (!name) return { ok: false, error: 'Please enter your name.' };
  if (!email || !email.includes('@')) return { ok: false, error: 'Please enter a valid email address.' };

  const accounts = listAccounts();
  if (accounts.some((a) => a.email.toLowerCase() === email)) {
    return { ok: false, error: 'A profile with this email already exists. Try signing in instead.' };
  }

  const id = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const user: UserAccount = {
    id,
    name,
    email,
    password,
    isDemo: false,
    onboardingComplete: false,
    createdAt: new Date().toISOString(),
  };

  writeAccounts([user, ...accounts]);
  // Fresh empty namespaced storage for the new user
  const freshBundle: UserDataBundle = {
    activities: [],
    onboardingComplete: false,
  };
  try {
    localStorage.setItem(getUserDataKey(id), JSON.stringify(freshBundle));
  } catch {
    // ignore
  }
  setActiveUserId(id);
  return { ok: true, user };
}

export function signInUser(input: {
  email: string;
  password?: string;
}): { ok: true; user: UserAccount } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  if (!email) return { ok: false, error: 'Please enter your email address.' };

  const accounts = listAccounts();
  const found = accounts.find((a) => a.email.toLowerCase() === email);
  if (!found) {
    return { ok: false, error: 'No local profile found for that email. Create one to get started.' };
  }
  if (found.password && found.password !== (input.password?.trim() ?? '')) {
    return { ok: false, error: 'Incorrect password for this local profile.' };
  }
  setActiveUserId(found.id);
  return { ok: true, user: found };
}

export function updateUserAccount(
  userId: string,
  patch: Partial<Pick<UserAccount, 'goal' | 'onboardingComplete' | 'name'>>
): UserAccount | null {
  const accounts = listAccounts();
  let updated: UserAccount | null = null;
  const next = accounts.map((a) => {
    if (a.id === userId) {
      updated = { ...a, ...patch };
      return updated;
    }
    return a;
  });
  writeAccounts(next);
  if (updated) {
    try {
      const key = getUserDataKey(userId);
      const raw = localStorage.getItem(key);
      const existing = raw ? (JSON.parse(raw) as UserDataBundle) : { activities: [] };
      localStorage.setItem(
        key,
        JSON.stringify({
          ...existing,
          goal: (updated as UserAccount).goal,
          onboardingComplete: (updated as UserAccount).onboardingComplete,
        })
      );
    } catch {
      // ignore
    }
  }
  return updated;
}
