import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NodeId } from '@consensus-simulator/core/network';

@Component({
  selector: 'app-node-selector',
  imports: [],
  templateUrl: './node-selector.html',
  styleUrl: './node-selector.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NodeSelector {
  public readonly nodeIds = input<ReadonlyArray<NodeId>>();
  public readonly selectedNodeId = input<NodeId | null>();
  public readonly selected = output<NodeId>();

  protected selectNode(nodeId: NodeId): void {
    this.selected.emit(nodeId);
  }
}
