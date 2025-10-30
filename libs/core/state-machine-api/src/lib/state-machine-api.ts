export interface StateMachine<State, Event> {
  readonly getCurrentState: () => State;
  readonly getAvailableTransitions: () => ReadonlyArray<Event>;
  readonly apply: (event: Event) => boolean;
}

export interface StateMachineFactory<State, Event> {
  readonly create: () => StateMachine<State, Event>;
}
