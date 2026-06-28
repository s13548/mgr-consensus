import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { isSimulatorNodeId, NodeId } from '@consensus-simulator/core/network';
import { VisualEdge, VisualNode } from './network-visualizer.model';
import { VisNodeComponent } from './vis-node/vis-node.component';
import { VisEdgeComponent } from './vis-edge/vis-edge.component';

@Component({
  selector: 'app-network-visualizer',
  imports: [VisNodeComponent, VisEdgeComponent],
  templateUrl: './network-visualizer.component.svg',
  styleUrl: './network-visualizer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NetworkVisualizerComponent {
  public readonly nodeIds = input<ReadonlyArray<NodeId>>([]);
  public readonly selectedNodeId = input<NodeId | null>(null);
  public readonly selected = output<NodeId | null>();

  protected readonly nodes = computed<ReadonlyArray<VisualNode>>(() => {
    const ids = this.nodeIds().filter((nodeId) => isSimulatorNodeId(nodeId));
    const count = ids.length;

    const centerX = 1000;
    const centerY = 400;
    const radius = 300;

    return ids.map((id, index) => {
      const angle = (2 * Math.PI * index) / count - 0.5 * Math.PI;
      return {
        id,
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
      };
    });
  });

  protected readonly edges = computed<ReadonlyArray<VisualEdge>>(() => {
    const nodes = this.nodes();
    const ret: VisualEdge[] = [];
    nodes.forEach((fromNode) => {
      nodes.forEach((toNode) => {
        ret.push({
          from: fromNode,
          to: toNode,
        });
      });
    });
    return ret;
  });

  protected onNodeClick(nodeId: NodeId, event: Event): void {
    event.stopPropagation();
    if (!this.selectedNodeId() || this.selectedNodeId() === nodeId) {
      this.selected.emit(nodeId);
    } else {
      this.selected.emit(null);
      setTimeout(() => this.selected.emit(nodeId), 500);
    }
  }

  protected onBackgroundClick(event: Event) {
    event.stopPropagation();
    this.selected.emit(null);
  }
}
