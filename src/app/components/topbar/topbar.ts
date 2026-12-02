import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { AuthService, Supabase } from '@app/services';
import { Notifications } from '../notifications/notifications';
import { UserMenu } from '../auth/user-menu/user-menu';

@Component({
  imports: [CommonModule, Notifications, UserMenu],
  selector: 'app-topbar',
  styleUrl: './topbar.scss',
  templateUrl: './topbar.html',
})
export class Topbar {
  private readonly _supabaseService = inject(Supabase);
  private readonly _authService = inject(AuthService);
  private readonly _destroyRef = inject(DestroyRef);

  currentUser = signal<any>(null);

  currentDate = new Date();

  async ngOnInit() {
    await this._loadCurrentProfile();

    const { data } = this._supabaseService.authChanges((event, session) => {
      if (event === 'SIGNED_OUT' || !session || session.user.is_anonymous) {
        this.currentUser.set(null);

        return;
      }

      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        void this._loadCurrentProfile();
      }
    });

    this._destroyRef.onDestroy(() => {
      data.subscription.unsubscribe();
    });
  }

  private async _loadCurrentProfile(): Promise<void> {
    try {
      this.currentUser.set(await this._authService.getCurrentProfile());
    } catch {
      this.currentUser.set(null);
    }
  }
}
