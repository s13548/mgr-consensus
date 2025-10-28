import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NodeSelector } from './node-selector';

describe('NodeSelector', () => {
  let component: NodeSelector;
  let fixture: ComponentFixture<NodeSelector>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NodeSelector]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NodeSelector);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
