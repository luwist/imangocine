import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MovieProposalDTO } from '@app/dto';
import { MovieProposal } from '@app/services';
import { MovieProposals } from './movie-proposals';

describe('MovieProposals', () => {
  let component: MovieProposals;
  let fixture: ComponentFixture<MovieProposals>;
  let proposalService: {
    getList: ReturnType<typeof vi.fn>;
    review: ReturnType<typeof vi.fn>;
  };
  let router: { navigate: ReturnType<typeof vi.fn> };

  const proposal: MovieProposalDTO = {
    id: 'proposal-1',
    user_id: 'user-1',
    title: 'Película propuesta',
    descripcion: 'Sinopsis enviada por el cliente',
    reason: 'Quiero verla en el cine',
    status: 'pending',
    reviewed_by: null,
    reviewed_at: null,
    created_at: new Date().toISOString(),
    user: { id: 'user-1', first_name: 'Ana', last_name: 'Pérez' },
  };

  beforeEach(async () => {
    proposalService = {
      getList: vi.fn().mockResolvedValue([proposal]),
      review: vi.fn().mockResolvedValue({ ...proposal, status: 'accepted' }),
    };
    router = { navigate: vi.fn().mockResolvedValue(true) };

    await TestBed.configureTestingModule({
      imports: [MovieProposals],
      providers: [
        { provide: MovieProposal, useValue: proposalService },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MovieProposals);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and load proposals', () => {
    expect(component).toBeTruthy();
    expect(component.proposals().length).toBe(1);
    expect(component.pendingCount()).toBe(1);
    expect(component.proposerName(proposal)).toBe('Ana Pérez');
  });

  it('accepts a proposal and opens the create-movie form prefilled by id', async () => {
    await component.review(proposal, true);

    expect(proposalService.review).toHaveBeenCalledWith('proposal-1', true);
    expect(component.proposals()[0].status).toBe('accepted');
    expect(router.navigate).toHaveBeenCalledWith(['/admin', 'movies', 'create'], {
      queryParams: { proposal: 'proposal-1' },
    });
  });

  it('rejects a proposal without navigating', async () => {
    proposalService.review.mockResolvedValue({ ...proposal, status: 'rejected' });

    await component.review(proposal, false);

    expect(proposalService.review).toHaveBeenCalledWith('proposal-1', false);
    expect(component.proposals()[0].status).toBe('rejected');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
