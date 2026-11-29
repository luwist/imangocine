import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MyTickets } from './my-tickets';

describe('MyTickets', () => {
  let component: MyTickets;
  let fixture: ComponentFixture<MyTickets>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyTickets],
    }).compileComponents();

    fixture = TestBed.createComponent(MyTickets);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('calcula el crédito a devolver sumando el total pagado y el crédito usado', () => {
    expect(component.creditAmount({ total: 80, credit_used: 20 })).toBe(100);
  });
});
