import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { VisualNode } from '../network-visualizer.model';
import { NodeId } from '@consensus-simulator/core/network';
import { NgClass } from '@angular/common';

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'g[app-vis-node]',
  templateUrl: './vis-node.component.svg',
  styleUrl: './vis-node.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass],
})
export class VisNodeComponent {
  public readonly node = input.required<VisualNode>();
  public readonly selectedNodeId = input.required<NodeId | null>();
  public readonly radius = input.required<number>();
}
