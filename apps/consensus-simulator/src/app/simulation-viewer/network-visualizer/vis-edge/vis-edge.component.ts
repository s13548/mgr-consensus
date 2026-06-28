import { Component, input } from '@angular/core';
import { VisualEdge } from '../network-visualizer.model';

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'g[app-vis-edge]',
  templateUrl: './vis-edge.component.svg',
  styleUrls: ['./vis-edge.component.scss'],
})
export class VisEdgeComponent {
  public readonly edge = input.required<VisualEdge>();
}
