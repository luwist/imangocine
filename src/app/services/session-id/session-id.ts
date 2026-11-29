import { inject, Service } from '@angular/core';
import { Supabase } from '../supabase';

const GUEST_SESSION_KEY = 'checkout_guest_session_id';

@Service()
export class SessionId {
  private _db = inject(Supabase);
  private _cachedId: string | null = null;
  private _accessToken: string | null = null;

  get accessToken(): string | null {
    return this._accessToken;
  }

  async get() {
    await this._ensureAccessToken();

    if (this._cachedId) return this._cachedId;

    const {
      data: { session },
    } = await this._db.client.auth.getSession();

    const user = session?.user ?? null;

    this._cachedId = user ? user.id : await this._getOrCreateGuestId();

    await this._ensureAccessToken();

    return this._cachedId;
  }

  private async _ensureAccessToken(): Promise<void> {
    if (this._accessToken) return;

    const { data } = await this._db.client.auth.getSession();

    this._accessToken = data.session?.access_token ?? null;
  }

  private async _getOrCreateGuestId() {
    const existing = sessionStorage.getItem(GUEST_SESSION_KEY);

    if (existing) return existing;

    const anonUser = await this._db.client.auth.signInAnonymously();

    this._accessToken = anonUser.data.session?.access_token ?? null;

    const anonId = anonUser.data.user?.id!;

    sessionStorage.setItem(GUEST_SESSION_KEY, anonId);

    return anonId;
  }
}
