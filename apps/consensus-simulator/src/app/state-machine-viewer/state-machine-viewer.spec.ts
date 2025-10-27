import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StateMachineViewer } from './state-machine-viewer';

describe('StateMachineViewer', () => {
  let component: StateMachineViewer;
  let fixture: ComponentFixture<StateMachineViewer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StateMachineViewer]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StateMachineViewer);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
