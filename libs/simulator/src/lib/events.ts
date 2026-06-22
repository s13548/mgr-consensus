import { SimulatorNodeId } from '@consensus-simulator/core/network';

export type ConsensusHandlerEvent<State> =
  | ConsensusHandlerLogEvent
  | ConsensusHandlerStateMachineTransitionEvent<State>;

export type ConsensusHandlerLogEvent = {
  readonly type: 'node-log';
  readonly nodeId: SimulatorNodeId;
  readonly timestamp: number;
  readonly message: string;
};

export type ConsensusHandlerStateMachineTransitionEvent<State> = {
  readonly type: 'state-machine-transition';
  readonly nodeId: SimulatorNodeId;
  readonly timestamp: number;
  readonly oldState: State;
  readonly newState: State;
};
