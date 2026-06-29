import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import {
  isSimulatorNodeId,
  NodeId,
  SimulatorNodeId,
} from '@consensus-simulator/core/network';
import {
  VisualEdge,
  VisualMessage,
  VisualNode,
} from './network-visualizer.model';
import { VisNodeComponent } from './vis-node/vis-node.component';
import { VisEdgeComponent } from './vis-edge/vis-edge.component';
import { MessageInTransit } from '../simulator-state';

const width = 2000;
const height = 800;
const centerX = width / 2;
const centerY = height / 2;
const radius = Math.min(width, height) / 2 - 100;

@Component({
  selector: 'app-network-visualizer',
  imports: [VisNodeComponent, VisEdgeComponent],
  templateUrl: './network-visualizer.component.svg',
  styleUrl: './network-visualizer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NetworkVisualizerComponent {
  public readonly lastTick = input.required<number | null>();
  public readonly nodeIds = input.required<ReadonlyArray<NodeId>>();
  public readonly messagesInTransit =
    input.required<ReadonlyArray<MessageInTransit<unknown>>>();
  public readonly selectedNodeId = input.required<NodeId | null>();
  public readonly selected = output<NodeId | null>();
  private readonly simulatorNodeIds = computed<ReadonlyArray<SimulatorNodeId>>(
    () => this.nodeIds().filter((nodeId) => isSimulatorNodeId(nodeId))
  );
  protected readonly viewBox = signal<string>(
    `0 0 ${width} ${height}`
  ).asReadonly();
  protected readonly nodeRadius = computed<number>(
    () => (radius * Math.sin(Math.PI / this.simulatorNodeIds().length)) / 2
  );

  protected readonly nodes = computed<ReadonlyArray<VisualNode>>(() =>
    prepareNodes(this.simulatorNodeIds())
  );

  protected readonly edges = computed<ReadonlyArray<VisualEdge>>(() =>
    prepareEdges(this.nodes())
  );
  protected readonly messages = computed<ReadonlyArray<VisualMessage>>(() =>
    prepareMessages(
      this.messagesInTransit(),
      this.nodes(),
      this.lastTick(),
      this.nodeRadius()
    )
  );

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

function prepareNodes(
  simulatorNodeIds: ReadonlyArray<SimulatorNodeId>
): VisualNode[] {
  const count = simulatorNodeIds.length;
  return simulatorNodeIds.map((id, index) => {
    const angle = (2 * Math.PI * index) / count - 0.5 * Math.PI;
    return {
      id,
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
    };
  });
}

function prepareEdges(nodes: ReadonlyArray<VisualNode>): VisualEdge[] {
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
}

function prepareMessages(
  messages: ReadonlyArray<MessageInTransit<unknown>>,
  nodes: ReadonlyArray<VisualNode>,
  lastTick: number | null,
  nodeRadius: number
): VisualMessage[] {
  return messages.map((message) => {
    const from =
      nodes.find((node) => node.id === message.from) ??
      throwNodeNotFound(message.from);
    const to =
      nodes.find((node) => node.id === message.to) ??
      throwNodeNotFound(message.to);
    return prepareMessage(message, from, to, lastTick ?? 0, nodeRadius);
  });
}

function prepareMessage(
  message: MessageInTransit<unknown>,
  from: VisualNode,
  to: VisualNode,
  lastTick: number,
  nodeRadius: number
): VisualMessage {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const t =
    Math.max(lastTick - message.timestamp, Number.EPSILON) /
    (message.estimatedReceive - message.timestamp);
  const a = nodeRadius + t * (dist - 2 * nodeRadius);
  const x = from.x + (dx * a) / dist;
  const y = from.y + (dy * a) / dist;
  return { id: message.messageId, x, y };
}

function throwNodeNotFound(nodeId: NodeId): VisualNode {
  throw new Error(`Node with id ${nodeId} not found`);
}
