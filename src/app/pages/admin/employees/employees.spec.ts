import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Select } from '@openng/optimus-ui/select';
import { AuthService, EyeColor, Role as RoleService, Supabase, User } from '@app/services';
import { Employees } from './employees';

describe('Employees', () => {
  let component: Employees;
  let fixture: ComponentFixture<Employees>;
  let assignToUser: ReturnType<typeof vi.fn>;

  const employee = {
    id: 'emp-1',
    role: 'employee',
    role_id: null as string | null,
    first_name: 'Ana',
    email: 'ana@example.com',
  };

  beforeEach(async () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      })),
    });

    assignToUser = vi.fn().mockResolvedValue(undefined);

    await TestBed.configureTestingModule({
      imports: [Employees],
    })
      .overrideProvider(User, {
        useValue: { getListByRole: vi.fn().mockResolvedValue([{ ...employee }]) },
      })
      .overrideProvider(EyeColor, { useValue: { getList: vi.fn().mockResolvedValue([]) } })
      .overrideProvider(RoleService, {
        useValue: {
          getList: vi.fn().mockResolvedValue([{ id: 'role-1', name: 'Gerente' }]),
          getPermissions: vi.fn().mockResolvedValue([]),
          assignToUser,
        },
      })
      .overrideProvider(AuthService, { useValue: {} })
      .overrideProvider(Supabase, { useValue: { client: {} } })
      .compileComponents();

    fixture = TestBed.createComponent(Employees);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('assigns a role and updates the row', async () => {
    await component.onRoleChange({ value: 'role-1' }, component.employees()[0]);

    expect(assignToUser).toHaveBeenCalledWith('emp-1', 'role-1');
    expect(component.employees()[0].role_id).toBe('role-1');
  });

  it('emits the role id when an option is clicked', async () => {
    const select = fixture.debugElement.query(By.directive(Select));

    select.nativeElement.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();

    const options = fixture.debugElement.queryAll(By.css('.p-select-option'));
    expect(options.length).toBe(2);

    options[1].nativeElement.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(assignToUser).toHaveBeenCalledWith('emp-1', 'role-1');
    expect(component.employees()[0].role_id).toBe('role-1');
  });

  it('restores the previous role and shows the error when the assignment fails', async () => {
    assignToUser.mockRejectedValueOnce(new Error('RLS bloqueó el update'));

    await component.onRoleChange({ value: 'role-1' }, component.employees()[0]);

    expect(component.employees()[0].role_id).toBeNull();
    expect(component.error()).toContain('RLS bloqueó el update');
  });
});
