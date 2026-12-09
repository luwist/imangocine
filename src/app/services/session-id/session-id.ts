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
    const {
      data: { session },
    } = await this._db.client.auth.getSession();

    this._accessToken = session?.access_token ?? null;

    const user = session?.user ?? null;

    if (user && !user.is_anonymous) {
      this._cachedId = user.id;
      return this._cachedId;
    }

    const guestId = sessionStorage.getItem(GUEST_SESSION_KEY);

    if (this._cachedId && this._cachedId === guestId) return this._cachedId;
    if (guestId) {
      this._cachedId = guestId;
      return this._cachedId;
    }

    this._cachedId = await this._getOrCreateGuestId();

    const { data } = await this._db.client.auth.getSession();
    this._accessToken = data.session?.access_token ?? this._accessToken;

    return this._cachedId;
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
