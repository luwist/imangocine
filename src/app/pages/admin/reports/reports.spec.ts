import { TestBed } from '@angular/core/testing';
import { Supabase } from '@app/services';
import { Reports } from './reports';

describe('Reports', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Reports],
      providers: [{ provide: Supabase, useValue: { client: {} } }],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(Reports);

    expect(fixture.componentInstance).toBeTruthy();
  });
});
