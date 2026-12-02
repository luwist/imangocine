import { Component, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { Supabase } from '@app/services';
import { ButtonModule } from '@openng/optimus-ui/button';
import { AvatarModule } from '@openng/optimus-ui/avatar';
import { User } from '@supabase/supabase-js';
import { Auth } from '../auth';

@Component({
  imports: [RouterLink, ButtonModule, AvatarModule, Auth],
  selector: 'app-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {
  currentUser = signal<User | null>(null);
  scrolled = signal(false);

  private _supabaseService = inject(Supabase);
  private _router = inject(Router);

  constructor() {
    this._router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.scrolled.set(false);
        queueMicrotask(() => this.scrolled.set(window.scrollY > 4));
      });
  }

  async ngOnInit() {
    this.scrolled.set(window.scrollY > 4);

    const user = await this._supabaseService.getUser();

    this.currentUser.set(user);
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    this.scrolled.set(window.scrollY > 4);
  }
}
