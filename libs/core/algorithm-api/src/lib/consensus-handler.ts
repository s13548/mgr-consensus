import { NodeId, SimulatorNodeId } from '@consensus-simulator/network';
import { Timer, TimerActions } from '@consensus-simulator/clock';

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
  readonly schedule: (delay: number, action: TimerActions) => Timer;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly log: (...data: any[]) => void;
}

export interface ConsensusHandler<MessagePayload> {
  readonly onMessage: (from: NodeId, payload: MessagePayload) => void;
}
