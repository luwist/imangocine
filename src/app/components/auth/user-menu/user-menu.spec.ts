import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { Access, AuthService, Loyalty } from '@app/services';
import { UserMenu } from './user-menu';

describe('UserMenu', () => {
  let accessLinks: any[];
  let receivedProfile: any;

  beforeEach(async () => {
    accessLinks = [];
    receivedProfile = null;

    await TestBed.configureTestingModule({
      imports: [UserMenu],
      providers: [
        provideRouter([
          { path: 'admin', children: [] },
          { path: 'employee', children: [] },
          { path: '', children: [] },
        ]),
        { provide: AuthService, useValue: { logout: vi.fn() } },
        {
          provide: Access,
          useValue: {
            getContext: async (user: any) => {
              receivedProfile = user;

              return { links: accessLinks, landingRoute: '/' };
            },
          },
        },
        {
          provide: Loyalty,
          useValue: {
            getBalance: vi.fn(async () => 0),
            getRewards: vi.fn(async () => []),
            redeemReward: vi.fn(async () => ({})),
          },
        },
      ],
    }).compileComponents();
  });

  it('detects admins from the profile role or auth metadata', () => {
    const fixture = TestBed.createComponent(UserMenu);

    fixture.componentRef.setInput('user', { role: 'customer' });
    expect(fixture.componentInstance.isAdmin()).toBe(false);

    fixture.componentRef.setInput('user', { role: 'admin' });
    expect(fixture.componentInstance.isAdmin()).toBe(true);

    fixture.componentRef.setInput('user', { user_metadata: { role: 'admin' } });
    expect(fixture.componentInstance.isAdmin()).toBe(true);
  });

  it('detects whether the menu is rendered inside the admin area', async () => {
    const fixture = TestBed.createComponent(UserMenu);
    const router = TestBed.inject(Router);

    fixture.componentRef.setInput('user', { role: 'admin' });
    expect(fixture.componentInstance.isAdminArea).toBe(false);

    await router.navigateByUrl('/admin');
    expect(fixture.componentInstance.isAdminArea).toBe(true);

    await router.navigateByUrl('/');
    expect(fixture.componentInstance.isAdminArea).toBe(false);
  });

  it('detects employees from the profile role or auth metadata', () => {
    const fixture = TestBed.createComponent(UserMenu);

    fixture.componentRef.setInput('user', { role: 'customer' });
    expect(fixture.componentInstance.isEmployee()).toBe(false);

    fixture.componentRef.setInput('user', { role: 'employee' });
    expect(fixture.componentInstance.isEmployee()).toBe(true);

    fixture.componentRef.setInput('user', { user_metadata: { role: 'employee' } });
    expect(fixture.componentInstance.isEmployee()).toBe(true);

    fixture.componentRef.setInput('user', { role: 'customer', role_id: 'role-programacion' });
    expect(fixture.componentInstance.isEmployee()).toBe(true);
  });

  it('detects whether the menu is rendered inside the employee area', async () => {
    const fixture = TestBed.createComponent(UserMenu);
    const router = TestBed.inject(Router);

    fixture.componentRef.setInput('user', { role: 'employee' });
    expect(fixture.componentInstance.isEmployeeArea).toBe(false);

    await router.navigateByUrl('/employee');
    expect(fixture.componentInstance.isEmployeeArea).toBe(true);

    await router.navigateByUrl('/');
    expect(fixture.componentInstance.isEmployeeArea).toBe(false);
  });

  it('shows a button for every section granted to the employee', async () => {
    accessLinks = [
      { section: 'movies', label: 'Películas', icon: 'pi-film', routerLink: '/admin/movies' },
      {
        section: 'validation',
        label: 'Validar entradas y candy',
        icon: 'pi-qrcode',
        routerLink: '/employee/scan',
      },
    ];

    const fixture = TestBed.createComponent(UserMenu);

    fixture.componentRef.setInput('user', {
      id: 'employee-1',
      role: 'employee',
      role_id: 'role-1',
    });
    await fixture.componentInstance.loadAccess();
    fixture.debugElement.query(By.css('.user-menu__trigger')).nativeElement.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const labels = fixture.debugElement
      .queryAll(By.css('.user-menu__admin'))
      .map((element) => element.nativeElement.textContent.trim());

    expect(receivedProfile).toMatchObject({ id: 'employee-1', role: 'employee' });
    expect(labels).toContain('Películas');
    expect(labels).toContain('Validar entradas y candy');
  });
});
