import { NodeStateMachineState } from './simulator-state.model';
import { InputSignal, OutputEmitterRef } from '@angular/core';

export interface StateMachineViewer<StateMachineState, StateMachineEvent> {
  readonly nodeState: InputSignal<
    NodeStateMachineState<StateMachineState> | undefined
  >;
  readonly stateMachineEvent: OutputEmitterRef<StateMachineEvent>;
}
