import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TicketCard } from './ticket-card';

describe('TicketCard', () => {
  let component: TicketCard;
  let fixture: ComponentFixture<TicketCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TicketCard],
    }).compileComponents();

    fixture = TestBed.createComponent(TicketCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('order', {
      id: 'order-1',
      code: 'IMC-123',
      total: 0,
      subtotal: 0,
      discount_amount: 0,
      tickets: [],
      order_items: [],
      showtimes: {
        movies: { title: 'Película', poster: '' },
        rooms: { name: 'Sala 1' },
      },
    });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
