import { NodeId, SimulatorNodeId } from '@consensus-simulator/core/network';
import { TimerSubRegistry } from '@consensus-simulator/core/clock';

export interface ConsensusHandlerFactory<MessagePayload, Event> {
  readonly create: (
    actions: ConsensusHandlerActions<MessagePayload, Event>
  ) => ConsensusHandler<MessagePayload>;
}

export interface ConsensusHandlerActions<MessagePayload, Event> {
  readonly getMyId: () => SimulatorNodeId;
  readonly sendMessage: (to: NodeId, payload: MessagePayload) => void;
  readonly applyEvent: (event: Event) => void;
  readonly getAllNodes: () => ReadonlyArray<SimulatorNodeId>;
  readonly getTimerRegistry: (id: string) => TimerSubRegistry;
  readonly log: (...data: unknown[]) => void;
}

export interface ConsensusHandler<MessagePayload> {
  readonly onMessage: (from: NodeId, payload: MessagePayload) => void;
}
