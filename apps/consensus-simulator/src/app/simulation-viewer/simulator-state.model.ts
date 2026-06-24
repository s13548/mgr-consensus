export interface NodeStateMachineState<StateMachineState> {
  readonly oldState: StateMachineState;
  readonly newState: StateMachineState;
}
