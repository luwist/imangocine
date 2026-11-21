import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComboItemsEditor } from './combo-items-editor';

describe('ComboItemsEditor', () => {
  let component: ComboItemsEditor;
  let fixture: ComponentFixture<ComboItemsEditor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComboItemsEditor],
    }).compileComponents();

    fixture = TestBed.createComponent(ComboItemsEditor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
