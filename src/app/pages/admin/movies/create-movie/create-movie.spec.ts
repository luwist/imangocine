import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { GenreService, MovieProposal } from '@app/services';
import { CreateMovie } from './create-movie';

describe('CreateMovie', () => {
  let component: CreateMovie;
  let fixture: ComponentFixture<CreateMovie>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateMovie],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateMovie);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('CreateMovie from an accepted proposal', () => {
  let component: CreateMovie;
  let fixture: ComponentFixture<CreateMovie>;

  const proposalService = {
    getById: vi.fn().mockResolvedValue({
      id: 'proposal-1',
      user_id: 'user-1',
      title: 'Película propuesta',
      descripcion: 'Sinopsis enviada',
      reason: 'Quiero verla en el cine',
      status: 'accepted',
      reviewed_by: null,
      reviewed_at: null,
      created_at: new Date().toISOString(),
    }),
  };

  const genreService = { getList: vi.fn().mockResolvedValue([]) };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateMovie],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ proposal: 'proposal-1' }) } },
        },
        { provide: MovieProposal, useValue: proposalService },
        { provide: GenreService, useValue: genreService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateMovie);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('prefills title and synopsis with the submitted data', () => {
    expect(proposalService.getById).toHaveBeenCalledWith('proposal-1');
    expect(component.form.controls.title.value).toBe('Película propuesta');
    expect(component.form.controls.synopsis.value).toBe('Sinopsis enviada');
    expect(component.proposal()?.reason).toBe('Quiero verla en el cine');
  });
});
