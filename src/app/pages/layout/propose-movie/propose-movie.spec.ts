import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthService, MovieProposal } from '@app/services';
import { ProposeMovie } from './propose-movie';

describe('ProposeMovie', () => {
  let component: ProposeMovie;
  let fixture: ComponentFixture<ProposeMovie>;
  let proposalService: {
    getPendingByUserId: ReturnType<typeof vi.fn>;
    getListByUserId: ReturnType<typeof vi.fn>;
    add: ReturnType<typeof vi.fn>;
  };

  const authService = {
    getCurrentProfile: vi.fn().mockResolvedValue({ id: 'user-1', email: 'cliente@test.com' }),
  };

  beforeEach(async () => {
    proposalService = {
      getPendingByUserId: vi.fn().mockResolvedValue(null),
      getListByUserId: vi.fn().mockResolvedValue([]),
      add: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ProposeMovie],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: MovieProposal, useValue: proposalService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProposeMovie);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and load the current user', () => {
    expect(component).toBeTruthy();
    expect(component.currentUser()?.id).toBe('user-1');
    expect(component.canSubmit()).toBe(true);
  });

  it('submits a proposal and blocks a second one while pending', async () => {
    proposalService.add.mockResolvedValue({
      id: 'proposal-1',
      user_id: 'user-1',
      title: 'Pelí nueva',
      descripcion: 'Una historia',
      reason: 'Quiero verla en pantalla grande',
      status: 'pending',
      reviewed_by: null,
      reviewed_at: null,
      created_at: new Date().toISOString(),
    });

    component.form.setValue({
      title: 'Pelí nueva',
      descripcion: 'Una historia',
      reason: 'Quiero verla en pantalla grande',
    });

    await component.onSubmit();

    expect(proposalService.add).toHaveBeenCalledWith({
      user_id: 'user-1',
      title: 'Pelí nueva',
      descripcion: 'Una historia',
      reason: 'Quiero verla en pantalla grande',
    });
    expect(component.pending()?.id).toBe('proposal-1');
    expect(component.canSubmit()).toBe(false);
    expect(component.success()).toContain('pendiente de revisión');
  });

  it('shows an error when the service rejects the proposal', async () => {
    proposalService.add.mockRejectedValue(new Error('Ya tenés una propuesta pendiente.'));

    component.form.setValue({ title: 'Película', descripcion: 'Descripción', reason: 'Motivo' });

    await component.onSubmit();

    expect(component.error()).toBe('Ya tenés una propuesta pendiente.');
  });
});
