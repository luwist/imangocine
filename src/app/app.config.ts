import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { provideOptimus } from '@openng/optimus-ui/config';
import { CustomPresent } from './theme/theme';
import localeEsAR from '@angular/common/locales/es-AR';
import { registerLocaleData } from '@angular/common';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

registerLocaleData(localeEsAR);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'top',
        anchorScrolling: 'enabled',
      }),
    ),
    provideOptimus({
      theme: { preset: CustomPresent, options: { darkModeSelector: true } },
      ripple: true,
    }),
    { provide: LOCALE_ID, useValue: 'es-AR' },
    provideCharts(withDefaultRegisterables()),
  ],
};
