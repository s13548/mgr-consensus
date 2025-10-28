export interface NodeStateMachineState<StateMachineState, StateMachineEvent> {
  readonly oldState: StateMachineState;
  readonly newState: StateMachineState;
  readonly availableTransitions: ReadonlyArray<StateMachineEvent>;
}
