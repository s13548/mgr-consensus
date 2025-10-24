import { NodeId, SimulatorNodeId } from './network-model';

export interface NetworkNode<MessagePayload> {
  readonly receiveMessage: (from: NodeId, payload: MessagePayload) => void;
}

export interface NetworkNodeFactory<MessagePayload> {
  readonly create: (
    networkNodeActions: NetworkNodeActions<MessagePayload>,
    nodeId: SimulatorNodeId
  ) => NetworkNode<MessagePayload>;
}

export interface NetworkNodeActions<MessagePayload> {
  readonly send: (to: NodeId, payload: MessagePayload) => void;
  readonly getAllNodes: () => ReadonlyArray<SimulatorNodeId>;
}
