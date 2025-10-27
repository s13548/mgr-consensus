import { SimulatorNodeId } from '@consensus-simulator/network';

export type ConsensusHandlerEvent<State, Event> =
  | ConsensusHandlerLogEvent
  | ConsensusHandlerStateMachineTransitionEvent<State, Event>;

export type ConsensusHandlerLogEvent = {
  readonly type: 'node-log';
  readonly nodeId: SimulatorNodeId;
  readonly timestamp: number;
  readonly message: string;
};

export type ConsensusHandlerStateMachineTransitionEvent<State, Event> = {
  readonly type: 'state-machine-transition';
  readonly nodeId: SimulatorNodeId;
  readonly timestamp: number;
  readonly oldState: State;
  readonly newState: State;
  readonly availableTransitions: ReadonlyArray<Event>;
};
