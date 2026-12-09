import { appConfig } from '@/app/config/appConfig';
import type { AuthProvider, AuthSession } from '@/types/services';

const LOCAL_GUEST_SESSION: AuthSession = {
  mode: 'local-guest',
  userId: 'local-visitor',
  displayName: 'Local Museum Visitor',
  isCloudSynced: false,
  providerLabel: 'Local Browser Mode (Offline-First)',
};

/**
 * Honest local guest provider used when no external backend (Supabase/Firebase)
 * is configured. Never pretends a local session is a server-authenticated account.
 */
class LocalGuestAuthProvider implements AuthProvider {
  readonly providerName = 'Local Guest Provider';
  readonly isConfigured = false;

  async getSession(): Promise<AuthSession> {
    return LOCAL_GUEST_SESSION;
  }

  async signInWithEmail(): Promise<AuthSession> {
    throw new Error(
      'Cloud authentication is not configured in local mode. Configure VITE_PUBLIC_BACKEND_PROVIDER and provider credentials to enable user accounts.',
    );
  }

  async signOut(): Promise<AuthSession> {
    return LOCAL_GUEST_SESSION;
  }
}

/**
 * Adapter boundary for future Supabase / Firebase Auth integration.
 * Remains safely inactive unless explicitly configured via public env vars.
 */
class FutureCloudAuthAdapter implements AuthProvider {
  readonly providerName: string;
  readonly isConfigured: boolean;

  constructor(provider: 'supabase' | 'firebase') {
    this.providerName = provider === 'supabase' ? 'Supabase Auth (Adapter)' : 'Firebase Auth (Adapter)';
    this.isConfigured = Boolean(appConfig.authEnabled && appConfig.supabaseUrl && appConfig.supabaseAnonKey);
  }

  async getSession(): Promise<AuthSession> {
    return LOCAL_GUEST_SESSION;
  }

  async signInWithEmail(): Promise<AuthSession> {
    if (!this.isConfigured) {
      throw new Error('Cloud authentication provider credentials are not configured yet.');
    }
    throw new Error('Connect @supabase/supabase-js or firebase/auth in src/services/auth/authProvider.ts to complete live sign-in.');
  }

  async signOut(): Promise<AuthSession> {
    return LOCAL_GUEST_SESSION;
  }
}

export function createAuthProvider(): AuthProvider {
  if (appConfig.backendProvider === 'supabase' || appConfig.backendProvider === 'firebase') {
    return new FutureCloudAuthAdapter(appConfig.backendProvider);
  }
  return new LocalGuestAuthProvider();
}

export const authProvider: AuthProvider = createAuthProvider();
