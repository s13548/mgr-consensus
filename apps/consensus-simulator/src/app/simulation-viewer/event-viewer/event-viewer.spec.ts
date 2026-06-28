import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EventViewer } from './event-viewer';

describe('EventViewer', () => {
  let component: EventViewer;
  let fixture: ComponentFixture<EventViewer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EventViewer],
    }).compileComponents();

    fixture = TestBed.createComponent(EventViewer);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
