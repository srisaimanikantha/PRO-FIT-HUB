import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

const USERS_KEY = 'pfh_v2_users';
const CURRENT_USER_KEY = 'pfh_v2_current_user';

const SEED_USERS = [
  {
    id: 'usr-admin',
    name: 'Mani (Admin)',
    email: 'Mani@admin.com',
    password: 'admin123',
    role: 'admin',
    phone: '+91 98765 00001',
    joinedAt: '2026-01-15T09:00:00.000Z',
    lastLogin: '2026-12-08T10:00:00.000Z',
    blocked: false,
    addresses: [
      {
        id: 'addr-a1',
        label: 'HQ Warehouse',
        street: '42 Ironworks Tower, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560038',
      },
    ],
  },
  {
    id: 'usr-demo',
    name: 'Mani Athlete',
    email: 'Mani@user.com',
    password: 'user123',
    role: 'user',
    phone: '+91 98765 43210',
    joinedAt: '2026-03-10T11:30:00.000Z',
    lastLogin: '2026-12-07T18:20:00.000Z',
    blocked: false,
    addresses: [
      {
        id: 'addr-u1',
        label: 'Home Gym',
        street: '18 Skyline Residency, Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pinCode: '400050',
      },
    ],
  },
];

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function normalizeUsersList(list) {
  const source = Array.isArray(list) && list.length > 0 ? list : SEED_USERS;
  return source.map((u, idx) => ({
    ...u,
    joinedAt: u.joinedAt || (u.role === 'admin' ? '2026-01-15T09:00:00.000Z' : `2026-06-${String(Math.min(28, idx + 10)).padStart(2, '0')}T10:00:00.000Z`),
    lastLogin: u.lastLogin || u.joinedAt || null,
    blocked: u.role === 'admin' ? false : Boolean(u.blocked),
    addresses: Array.isArray(u.addresses) ? u.addresses : [],
  }));
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(() => normalizeUsersList(readJSON(USERS_KEY, SEED_USERS)));
  const [currentUser, setCurrentUser] = useState(() => {
    const storedUser = readJSON(CURRENT_USER_KEY, null);
    if (!storedUser) return null;
    const allUsers = normalizeUsersList(readJSON(USERS_KEY, SEED_USERS));
    const match = allUsers.find((u) => u.id === storedUser.id);
    if (!match || (match.blocked && match.role !== 'admin')) {
      return null;
    }
    const clean = { ...match };
    delete clean.password;
    return clean;
  });

  useEffect(() => {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch {
      // ignore quota errors
    }
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
    } catch {
      // ignore quota errors
    }
  }, [currentUser]);

  // Keep active session valid if a non-admin account is deleted or blocked
  useEffect(() => {
    if (!currentUser) return;
    const match = users.find((u) => u.id === currentUser.id);
    if (!match || (match.blocked && match.role !== 'admin')) {
      setCurrentUser(null);
    }
  }, [users, currentUser]);

  const login = useCallback(
    (email, password, expectedRole = null) => {
      const normalized = (email || '').trim().toLowerCase();
      if (!normalized || !normalized.includes('@')) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (!password) {
        return { ok: false, error: 'Password is required.' };
      }

      const found = users.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password
      );
      if (!found) {
        return { ok: false, error: 'Invalid email or password.' };
      }
      if (found.blocked && found.role !== 'admin') {
        return { ok: false, error: 'Your account is blocked. Contact support.' };
      }
      if (expectedRole && found.role !== expectedRole) {
        return {
          ok: false,
          error:
            expectedRole === 'admin'
              ? 'This account is not an Admin. Use the User Login tab.'
              : 'Admin credentials detected. Please sign in via the Admin Login tab.',
        };
      }

      const loginTime = new Date().toISOString();
      setUsers((prev) =>
        prev.map((u) => (u.id === found.id ? { ...u, lastLogin: loginTime } : u))
      );
      const safeUser = { ...found, lastLogin: loginTime };
      delete safeUser.password;
      setCurrentUser(safeUser);
      return { ok: true, user: safeUser };
    },
    [users]
  );

  const register = useCallback(
    ({ name, email, password, phone }) => {
      const normalized = (email || '').trim().toLowerCase();
      if (!name || name.trim().length < 2) {
        return { ok: false, error: 'Full name must be at least 2 characters.' };
      }
      if (!normalized.includes('@')) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (!password || password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' };
      }
      if (users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      const nowIso = new Date().toISOString();
      const created = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: normalized,
        password,
        role: 'user',
        phone: (phone || '').trim(),
        joinedAt: nowIso,
        lastLogin: nowIso,
        blocked: false,
        addresses: [],
      };
      setUsers((prev) => [...prev, created]);

      const safeUser = { ...created };
      delete safeUser.password;
      setCurrentUser(safeUser);
      return { ok: true, user: safeUser };
    },
    [users]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
  }, []);

  const updateUserProfile = useCallback(
    (updates) => {
      if (!currentUser) return;
      const next = { ...currentUser, ...updates };
      setCurrentUser(next);
      setUsers((prev) =>
        prev.map((u) => (u.id === currentUser.id ? { ...u, ...updates } : u))
      );
    },
    [currentUser]
  );

  const toggleBlockUser = useCallback(
    (userId) => {
      const target = users.find((u) => u.id === userId);
      if (!target) return { ok: false, error: 'User not found.' };
      if (target.role === 'admin') {
        return { ok: false, error: 'Admin accounts cannot be blocked.' };
      }
      if (currentUser && target.id === currentUser.id) {
        return { ok: false, error: 'You cannot block your own account.' };
      }
      const nextBlocked = !target.blocked;
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, blocked: nextBlocked } : u))
      );
      return { ok: true, blocked: nextBlocked, user: { ...target, blocked: nextBlocked } };
    },
    [users, currentUser]
  );

  const deleteUserAccount = useCallback(
    (userId) => {
      const target = users.find((u) => u.id === userId);
      if (!target) return { ok: false, error: 'User not found.' };
      if (target.role === 'admin') {
        return { ok: false, error: 'Admin accounts cannot be deleted.' };
      }
      if (currentUser && target.id === currentUser.id) {
        return { ok: false, error: 'You cannot delete your own account.' };
      }
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      return { ok: true, user: target };
    },
    [users, currentUser]
  );

  return (
    <AuthContext.Provider
      value={{
        users,
        currentUser,
        login,
        register,
        logout,
        updateUserProfile,
        toggleBlockUser,
        deleteUserAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

