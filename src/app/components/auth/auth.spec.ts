import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Auth } from './auth';

describe('Auth', () => {
  let component: Auth;
  let fixture: ComponentFixture<Auth>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Auth],
    }).compileComponents();

    fixture = TestBed.createComponent(Auth);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('rechaza una fecha de nacimiento futura', () => {
    const control = component.registerForm.controls['birthDate'];

    control.setValue('01/01/2100');

    expect(control.hasError('futureDate')).toBe(true);
    expect(component.registerForm.invalid).toBe(true);
  });

  it('acepta una fecha de nacimiento pasada', () => {
    const control = component.registerForm.controls['birthDate'];

    control.setValue('01/01/2000');

    expect(control.valid).toBe(true);
  });
});
