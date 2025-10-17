export class StateMachine<
  State extends PropertyKey,
  Event extends PropertyKey
> {
  private currentState: State;

  public constructor(
    private readonly transitions: Transitions<State, Event>,
    readonly initialState: State
  ) {
    this.currentState = initialState;
  }

  getCurrentState(): State {
    return this.currentState;
  }

  send(event: Event): void {
    const transitionsFromCurrent = this.transitions[this.currentState];
    if (!transitionsFromCurrent) {
      return;
    }
    const nextState = transitionsFromCurrent[event];
    if (!nextState) {
      return;
    }
    this.currentState = nextState;
  }
}

export type Transitions<
  State extends PropertyKey,
  Event extends PropertyKey
> = {
  readonly [K in State]?: {
    readonly [K in Event]?: State;
  };
};
