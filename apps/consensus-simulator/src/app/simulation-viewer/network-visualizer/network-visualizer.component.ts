import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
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
  protected readonly viewBox = signal<string>(
    `0 0 ${width} ${height}`
  ).asReadonly();
  protected readonly nodeRadius = computed<number>(
    () => (radius * Math.sin(Math.PI / this.simulatorNodeIds().length)) / 2
  );
  protected readonly scale = signal<number>(1);
  protected readonly translateX = signal<number>(0);
  protected readonly translateY = signal<number>(0);
  private readonly svg = viewChild.required('svg', {
    read: ElementRef<SVGElement>,
  });

  private dragging = false;
  private moved = false;
  private lastX = 0;
  private lastY = 0;

  public resetPanAndZoom(): void {
    this.translateX.set(0);
    this.translateY.set(0);
    this.scale.set(1);
  }

  onPointerDown(event: PointerEvent) {
    this.dragging = true;
    this.moved = false;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    (event.target as Element).setPointerCapture(event.pointerId);
  }

  onPointerMove(event: PointerEvent) {
    if (!this.dragging) return;

    const dx = event.clientX - this.lastX;
    const dy = event.clientY - this.lastY;

    this.translateX.update((translateX) => translateX + dx);
    this.translateY.update((translateY) => translateY + dy);

    this.lastX = event.clientX;
    this.lastY = event.clientY;

    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
      this.moved = true;
    }
  }

  onPointerUp(event: PointerEvent) {
    event.preventDefault();
    this.dragging = false;
  }

  onWheel(event: WheelEvent) {
    event.preventDefault();

    const svg = this.svg().nativeElement;
    const pt = svg.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;

    const p = pt.matrixTransform(svg.getScreenCTM().inverse());

    const oldScale = this.scale();
    const factor = event.deltaY < 0 ? 1.1 : 0.9;

    this.scale.set(Math.min(10, Math.max(0.2, oldScale * factor)));

    // Zoom around cursor
    this.translateX.set(
      p.x - (p.x - this.translateX()) * (this.scale() / oldScale)
    );
    this.translateX.set(
      p.y - (p.y - this.translateX()) * (this.scale() / oldScale)
    );
  }

  protected onBackgroundClick(event: Event) {
    event.stopPropagation();
    event.preventDefault();
    if (this.moved) {
      return;
    }
    this.selected.emit(null);
  }

  protected onNodeClick(nodeId: NodeId, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    if (this.moved) {
      return;
    }
    this.selected.emit(nodeId);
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
