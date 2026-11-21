import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CreateShowtime } from './create-showtime';

describe('CreateShowtime', () => {
  let component: CreateShowtime;
  let fixture: ComponentFixture<CreateShowtime>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateShowtime],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateShowtime);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
