import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, Order, Review, Supabase } from '@app/services';
import { MyMovies } from './my-movies';

describe('MyMovies', () => {
  let component: MyMovies;
  let fixture: ComponentFixture<MyMovies>;

  const authStub = { getCurrentProfile: vi.fn(async () => ({ id: 'user-1' }) as any) };
  const orderStub = { getListByUserId: vi.fn(async (): Promise<any[]> => []) };
  const reviewStub = { getListByUserId: vi.fn(async (): Promise<any[]> => []) };
  const supabaseStub = {
    authChanges: vi.fn(() => ({
      data: { subscription: { unsubscribe: vi.fn() } },
    })),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyMovies],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authStub },
        { provide: Order, useValue: orderStub },
        { provide: Review, useValue: reviewStub },
        { provide: Supabase, useValue: supabaseStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MyMovies);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('maps watched orders with the user rating', async () => {
    orderStub.getListByUserId.mockResolvedValueOnce([
      {
        id: 'order-1',
        code: 'IM-1',
        status: 'paid',
        created_at: '2026-01-01T00:00:00.000Z',
        showtimes: {
          starts_at: '2026-01-02T00:00:00.000Z',
          rooms: { name: 'Sala 1' },
          movies: {
            id: 'movie-1',
            title: 'Matrix',
            slug: 'matrix',
            poster: 'https://example.com/matrix.jpg',
            duration: 136,
          },
        },
        tickets: [{ seat_code: 'A1' }],
      },
    ]);
    reviewStub.getListByUserId.mockResolvedValueOnce([
      { id: 'review-1', movie_id: 'movie-1', rating: 4 },
    ]);

    await (component as any)._loadHistory();

    expect(orderStub.getListByUserId).toHaveBeenCalledWith('user-1');
    expect(component.history().length).toBe(1);
    expect(component.history()[0].title).toBe('Matrix');
    expect(component.history()[0].rating).toBe(4);
    expect(component.history()[0].seatCodes).toEqual(['A1']);
  });
});
