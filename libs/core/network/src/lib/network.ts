import { NodeId, SimulatorNodeId } from './network-model';
import {
  NetworkNode,
  NetworkNodeActions,
  NetworkNodeFactory,
} from './network-node';

export class Network<MessagePayload> {
  private readonly nodes: ReadonlyMap<NodeId, NetworkNode<MessagePayload>>;

  constructor(
    nodeIds: ReadonlyArray<SimulatorNodeId>,
    nodeFactory: NetworkNodeFactory<MessagePayload>
  ) {
    this.nodes = new Map(
      nodeIds.map((nodeId) => {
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

  public sendClientMessage(): void {
    // todo
  }

  private send(from: NodeId, to: NodeId, payload: MessagePayload): void {
    const node = this.nodes.get(to);
    if (!node) {
      throw new Error(`Node ${to} not found`);
    }
    node.receiveMessage(from, payload);
  }
}

interface Message<MessagePayload> {
  readonly from: NodeId;
  readonly to: NodeId;
  readonly timestamp: number;
  readonly payload: MessagePayload;
}
