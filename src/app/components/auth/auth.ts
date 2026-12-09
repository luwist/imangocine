import { Component, DestroyRef, inject, isDevMode, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Access, AuthService, EyeColor, Supabase } from '@app/services';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DrawerModule } from '@openng/optimus-ui/drawer';
import { SelectModule } from '@openng/optimus-ui/select';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { InputMaskModule } from '@openng/optimus-ui/inputmask';
import { birthDateValidator } from '@app/validators';
import { ToastModule } from '@openng/optimus-ui/toast';
import { MessageService } from '@openng/optimus-ui/api';
import { AvatarUploader } from '../ui';
import { Notifications } from '../notifications/notifications';
import { EUserRole } from '@app/enums';
import { UserMenu } from './user-menu/user-menu';

@Component({
  imports: [
    ReactiveFormsModule,
    DrawerModule,
    InputTextModule,
    ButtonModule,
    SelectModule,
    InputMaskModule,
    AvatarUploader,
    UserMenu,
    Notifications,
    ToastModule,
  ],
  providers: [MessageService],
  selector: 'app-auth',
  styleUrl: './auth.scss',
  templateUrl: './auth.html',
})
export class Auth implements OnInit {
  private _router = inject(Router);
  private _supabaseService = inject(Supabase);
  private _eyeColorService = inject(EyeColor);
  private _authService = inject(AuthService);
  private _access = inject(Access);
  private _destroyRef = inject(DestroyRef);
  private _messageService = inject(MessageService);

  currentUser = signal<any>(null);
  visible = signal(false);
  view = signal<'login' | 'register'>('login');
  isRegisterLoading = signal(false);
  isLoginLoading = signal(false);

  bloodType = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  eyeColors = signal<any[]>([]);

  // readonly showTestUsers = isDevMode();
  readonly showTestUsers = true;
  readonly testUsers = [
    { label: 'Admin', email: 'jvilchez@imangocine.com', password: 'imangocine2026' },
    { label: 'Martin Aguirre', email: 'maguirre@imangocine.com', password: '123456' },
    { label: 'Juan Perez', email: 'jperez@imangocine.com', password: '123456' },
    { label: 'Peter Parker', email: 'pparker@gmail.com', password: '123456' },
    { label: 'Renata Paredes', email: 'rparedes@gmail.com', password: '123456' },
    { label: 'Thiago Silva', email: 'tsilva@gmail.com', password: '123456' },
  ];

  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', Validators.required),
  });

  registerForm = new FormGroup({
    firstName: new FormControl('', Validators.required),
    lastName: new FormControl('', Validators.required),
    birthDate: new FormControl('', [Validators.required, birthDateValidator]),
    bloodType: new FormControl('', Validators.required),
    eyeColor: new FormControl('', Validators.required),
    vacationDays: new FormControl(0, [Validators.required, Validators.min(0), Validators.max(45)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', Validators.required),
    avatar: new FormControl(null, Validators.required),
  });

  async ngOnInit(): Promise<void> {
    const eyeColors = await this._eyeColorService.getList();

    this.eyeColors.set(eyeColors);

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

  getLoginFormControl(controlName: string) {
    return this.loginForm.get(controlName);
  }

  getRegisterFormControl(controlName: string) {
    return this.registerForm.get(controlName);
  }

  openDrawer(): void {
    this.visible.set(true);

    this.loginForm.reset();
    this.registerForm.reset();
  }

  goToRegister(): void {
    this.view.set('register');
  }

  backToLogin(): void {
    this.view.set('login');
  }

  fillTestUser(user: { email: string; password: string }): void {
    this.loginForm.patchValue({ email: user.email, password: user.password });
  }

  close(): void {
    this.visible.set(false);
  }

  onHide(): void {
    this.view.set('login');
  }

  onfileSelected(file: any) {
    this.registerForm.patchValue({
      avatar: file,
    });
  }

  async onLogin() {
    try {
      if (this.loginForm.invalid) {
        this.loginForm.markAllAsTouched();

        return;
      }

      const data = this.loginForm.getRawValue();

      if (!data.email || !data.password) return;

      this.loginForm.markAsPending();

      this.isLoginLoading.set(true);

      await this._authService.login({
        email: data.email,
        password: data.password,
      });

      const destination = await this._access.getLandingRoute();

      if (destination !== '/') {
        await this._router.navigateByUrl(destination);
      }

      this.close();
    } catch {
      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'El correo electrónico o la contraseña ingresados no son correctos.',
      });
    } finally {
      this.isLoginLoading.set(false);
    }
  }

  async onRegister() {
    try {
      const data = this.registerForm.getRawValue();

      this.registerForm.markAsPending();

      this.isRegisterLoading.set(true);

      await this._authService.register(data, EUserRole.Customer);

      await this._loadCurrentProfile();
    } catch (error) {
      const detail =
        error instanceof Error && error.message.includes('already registered')
          ? 'Ya existe una cuenta con ese correo electrónico.'
          : 'No se pudo crear la cuenta. Intentá de nuevo.';

      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail,
      });
    } finally {
      this.isRegisterLoading.set(false);

      this.visible.set(false);
    }
  }
}
