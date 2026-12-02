import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Header } from '@app/components';

@Component({
  imports: [RouterOutlet, Header],
  selector: 'app-layout',
  styleUrl: './layout.scss',
  templateUrl: './layout.html',
})
export class Layout {
  readonly overlayHeader = signal(false);

  private _router = inject(Router);

  constructor() {
    this.overlayHeader.set(this._usesOverlayHeader(this._router.url));

    this._router.events
      .pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe((event) => this.overlayHeader.set(this._usesOverlayHeader(event.urlAfterRedirects)));
  }

  private _usesOverlayHeader(url: string): boolean {
    const path = url.split('?')[0];

    return path === '/' || path.startsWith('/movie/');
  }
}
