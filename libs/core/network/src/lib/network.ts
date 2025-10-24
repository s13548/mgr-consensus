import { NodeId, SimulatorNodeId } from './network-model';
import {
  NetworkNode,
  NetworkNodeActions,
  NetworkNodeFactory,
} from './network-node';
import { Clock } from '@consensus-simulator/clock';
import { Observable, Subject } from 'rxjs';

export class Network<MessagePayload> {
  private readonly nodes: ReadonlyMap<NodeId, NetworkNode<MessagePayload>>;
  private readonly eventsSubject = new Subject<NetworkEvent<MessagePayload>>();

  constructor(
    private readonly clock: Clock,
    nodeIds: ReadonlyArray<SimulatorNodeId>,
    nodeFactory: NetworkNodeFactory<MessagePayload>
  ) {
    this.nodes = new Map(
      nodeIds.map((nodeId: SimulatorNodeId) => {
        const networkNodeActions: NetworkNodeActions<MessagePayload> = {
          send: (to, payload) => {
            this.send(nodeId, to, payload);
          },
          getAllNodes: () => {
            return nodeIds;
          },
        };
        const node = nodeFactory.create(networkNodeActions, nodeId);
        return [nodeId, node];
      })
    );
  }

  public getEvents(): Observable<NetworkEvent<MessagePayload>> {
    return this.eventsSubject.asObservable();
  }

  public sendClientMessage(): void {
    // todo
  }

  private send(from: NodeId, to: NodeId, payload: MessagePayload): void {
    const node = this.nodes.get(to);
    if (!node) {
      throw new Error(`Node ${to} not found`);
    }
    const delay = 1;
    this.eventsSubject.next({
      type: 'message-sent',
      from,
      to,
      timestamp: this.clock.getTicksElapsed(),
      estimatedReceive: this.clock.getTicksElapsed() + delay,
      payload,
    });
    this.clock.startTimer(delay, () => {
      this.eventsSubject.next({
        type: 'message-received',
        from,
        to,
        timestamp: this.clock.getTicksElapsed(),
        payload,
      });
      node.receiveMessage(from, payload);
    });
  }
}

export type NetworkEvent<MessagePayload> =
  | {
      readonly type: 'message-sent';
      readonly from: NodeId;
      readonly to: NodeId;
      readonly timestamp: number;
      readonly estimatedReceive: number;
      readonly payload: MessagePayload;
    }
  | {
      readonly type: 'message-received';
      readonly from: NodeId;
      readonly to: NodeId;
      readonly timestamp: number;
      readonly payload: MessagePayload;
    };
