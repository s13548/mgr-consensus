import { NodeId, SimulatorNodeId } from './network-model';
import {
  NetworkNode,
  NetworkNodeActions,
  NetworkNodeFactory,
} from './network-node';
import {
  ReadonlyClock,
  Timer,
  TimerSubRegistry,
} from '@consensus-simulator/core/clock';
import { Observable, ReplaySubject } from 'rxjs';

export class Network<MessagePayload> {
  private readonly nodes: ReadonlyMap<NodeId, NetworkNode<MessagePayload>>;
  private readonly eventsSubject = new ReplaySubject<
    NetworkEvent<MessagePayload>
  >();
  private readonly nodeCreatedEventTimer: Timer<NodeCreatedTimerParam>;
  private readonly deliverMessageTimer: Timer<
    DeliverMessageTimerParam<MessagePayload>
  >;
  private nextMessageId = 0;

  constructor(
    private readonly clock: ReadonlyClock,
    private readonly timerSubRegistry: TimerSubRegistry,
    nodeIds: ReadonlyArray<SimulatorNodeId>,
    nodeFactory: NetworkNodeFactory<MessagePayload>,
    clientHandler: NetworkNode<MessagePayload>
  ) {
    this.nodeCreatedEventTimer = this.timerSubRegistry.register(
      'nodeCreatedEventTimer',
      (param: NodeCreatedTimerParam) => {
        this.eventsSubject.next(createNodeCreatedEvent(param));
      }
    );
    this.deliverMessageTimer = this.timerSubRegistry.register(
      'deliverMessageTimer',
      (param: DeliverMessageTimerParam<MessagePayload>) =>
        this.deliverMessage(param.messageId, param.from, param.to, param.payload)
    );
    const nodes: Map<NodeId, NetworkNode<MessagePayload>> = new Map(
      nodeIds.map((nodeId: SimulatorNodeId) => {
        const node = this.createNode(nodeId, nodeIds, nodeFactory);
        this.notifyNodeCreated(nodeId);
        return [nodeId, node];
      })
    );
    nodes.set('client', clientHandler);
    this.notifyNodeCreated('client');
    this.nodes = nodes;
  }

  public getEvents(): Observable<NetworkEvent<MessagePayload>> {
    return this.eventsSubject.asObservable();
  }

  public sendClientMessage(to: SimulatorNodeId, payload: MessagePayload): void {
    this.send('client', to, payload);
  }

  private createNode(
    nodeId: SimulatorNodeId,
    nodeIds: ReadonlyArray<SimulatorNodeId>,
    nodeFactory: NetworkNodeFactory<MessagePayload>
  ): NetworkNode<MessagePayload> {
    const networkNodeActions: NetworkNodeActions<MessagePayload> = {
      send: (to, payload) => {
        this.send(nodeId, to, payload);
      },
      getAllNodes: () => {
        return nodeIds;
      },
    };
    return nodeFactory.create(networkNodeActions, nodeId);
  }

  private notifyNodeCreated(nodeId: NodeId): void {
    this.nodeCreatedEventTimer.schedule(0, {
      nodeId: nodeId,
      timestamp: this.clock.getTicksElapsed(),
    });
  }

  private send(from: NodeId, to: NodeId, payload: MessagePayload): void {
    const delay = 10;
    const messageId = `message-${this.nextMessageId++}`;
    this.eventsSubject.next({
      type: 'message-sent',
      messageId,
      from,
      to,
      timestamp: this.clock.getTicksElapsed(),
      estimatedReceive: this.clock.getTicksElapsed() + delay,
      payload,
    });
    this.deliverMessageTimer.schedule(delay, { messageId, from, to, payload });
  }

  private deliverMessage(
    messageId: string,
    from: NodeId,
    to: NodeId,
    payload: MessagePayload
  ): void {
    const node = this.nodes.get(to);
    if (!node) {
      throw new Error(`Node "${to}" not found`);
    }
    this.eventsSubject.next({
      type: 'message-received',
      messageId,
      from,
      to,
      timestamp: this.clock.getTicksElapsed(),
      payload,
    });
    node.receiveMessage(from, payload);
  }
}

type NodeCreatedTimerParam = {
  readonly nodeId: NodeId;
  readonly timestamp: number;
};

type DeliverMessageTimerParam<MessagePayload> = {
  readonly messageId: string;
  readonly from: NodeId;
  readonly to: NodeId;
  readonly payload: MessagePayload;
};

export type NetworkEvent<MessagePayload> =
  | MessageSentEvent<MessagePayload>
  | MessageSentReceivedEvent<MessagePayload>
  | NodeCreatedEvent;

type NodeCreatedEvent = {
  readonly type: 'node-created';
  readonly nodeId: NodeId;
  readonly timestamp: number;
};

type MessageSentEvent<MessagePayload> = {
  readonly type: 'message-sent';
  readonly messageId: string;
  readonly from: NodeId;
  readonly to: NodeId;
  readonly timestamp: number;
  readonly estimatedReceive: number;
  readonly payload: MessagePayload;
};
type MessageSentReceivedEvent<MessagePayload> = {
  readonly type: 'message-received';
  readonly messageId: string;
  readonly from: NodeId;
  readonly to: NodeId;
  readonly timestamp: number;
  readonly payload: MessagePayload;
};

function createNodeCreatedEvent(
  param: NodeCreatedTimerParam
): NodeCreatedEvent {
  return {
    type: 'node-created',
    nodeId: param.nodeId,
    timestamp: param.timestamp,
  };
}
