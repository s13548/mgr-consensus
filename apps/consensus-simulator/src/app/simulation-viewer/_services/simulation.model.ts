import { Simulator } from '@consensus-simulator/simulator';
import { Type } from '@angular/core';
import {
  StateMachineFactory,
  StateMachineInstanceViewer,
} from '@consensus-simulator/core/state-machine-api';
import {
  ClientMessagePayload,
  ConsensusHandlerFactory,
} from '@consensus-simulator/core/algorithm-api';

export type SimulatorWithUiConfig<
  MessagePayload,
  StateMachineState,
  StateMachineEvent
> = {
  readonly simulator: Simulator<
    MessagePayload,
    StateMachineState,
    StateMachineEvent
  >;
  readonly nodeStateViewerComponent: Type<
    StateMachineInstanceViewer<StateMachineState, StateMachineEvent>
  >;
};

export type StateMachineWithUiConfig<StateMachineState, StateMachineEvent> = {
  readonly stateMachineFactory: StateMachineFactory<
    StateMachineState,
    StateMachineEvent
  >;
  readonly stateMachineInstanceViewer: Type<
    StateMachineInstanceViewer<StateMachineState, StateMachineEvent>
  >;
};

export type ConsensusHandlerWithUiConfig<MessagePayload, Event> = {
  readonly consensusHandlerFactory: ConsensusHandlerFactory<
    MessagePayload | ClientMessagePayload<Event>,
    Event
  >;
};
