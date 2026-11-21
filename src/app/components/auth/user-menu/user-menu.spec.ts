import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService, Loyalty } from '@app/services';
import { UserMenu } from './user-menu';

describe('UserMenu', () => {
  beforeEach(async () => {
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
});
