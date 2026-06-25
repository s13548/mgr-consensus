import {InputSignal, OutputEmitterRef} from "@angular/core";

export interface StateMachineInstanceViewer<StateMachineState, StateMachineEvent> {
  readonly nodeState: InputSignal<
    NodeStateMachineState<StateMachineState> | undefined
  >;
  readonly stateMachineEvent: OutputEmitterRef<StateMachineEvent>;
}

export interface NodeStateMachineState<StateMachineState> {
  readonly oldState: StateMachineState;
  readonly newState: StateMachineState;
}
