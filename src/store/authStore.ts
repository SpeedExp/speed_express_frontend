'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';
import type { AccountType, AdminPermission } from '@/lib/permissions';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  isSuperAdmin: boolean;
  accountType?: AccountType;
  adminPermissions?: AdminPermission[];
  emailVerified: boolean;
  phoneVerified: boolean;
  hasPassword?: boolean;
  status: string;
}

export interface ActiveOrg {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  role: string;
  walletBalance: number;
  permissions: string[];
}

export interface MembershipItem {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: string;
  status: string;
}

interface AuthState {
  user: AuthUser | null;
  activeOrganization: ActiveOrg | null;
  memberships: MembershipItem[];
  loading: boolean;
  initialized: boolean;
  setSession: (payload: {
    user: AuthUser;
    activeOrganization: ActiveOrg;
    memberships: MembershipItem[];
    sessionToken?: string;
  }) => void;
  clearSession: () => void;
  fetchMe: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  activeOrganization: null,
  memberships: [],
  loading: false,
  initialized: false,

  setSession: (payload) => {
    if (typeof window !== 'undefined' && payload.sessionToken) {
      window.sessionStorage.setItem('sx_token', payload.sessionToken);
    }
    set({
      user: payload.user,
      activeOrganization: payload.activeOrganization,
      memberships: payload.memberships,
      initialized: true,
      loading: false,
    });
  },

  clearSession: () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem('sx_token');
    }
    set({
      user: null,
      activeOrganization: null,
      memberships: [],
      initialized: true,
      loading: false,
    });
  },

  fetchMe: async () => {
    set({ loading: true });
    try {
      const res = await api.get<{
        user: AuthUser;
        activeOrganization: ActiveOrg;
        memberships: MembershipItem[];
      }>('/auth/me');
      set({
        user: res.data.user,
        activeOrganization: res.data.activeOrganization,
        memberships: res.data.memberships,
        loading: false,
        initialized: true,
      });
    } catch {
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem('sx_token');
      }
      set({
        user: null,
        activeOrganization: null,
        memberships: [],
        loading: false,
        initialized: true,
      });
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // clear locally even if network fails
    }
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem('sx_token');
    }
    set({
      user: null,
      activeOrganization: null,
      memberships: [],
      initialized: true,
      loading: false,
    });
  },
}));
