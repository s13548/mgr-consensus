import { getRecordKeys } from '@consensus-simulator/qol';

export class StateMachine<
  State extends PropertyKey,
  Event extends PropertyKey
> {
  private currentState: State;

  public constructor(
    private readonly transitions: Transitions<State, Event>,
    initialState: State
  ) {
    this.currentState = initialState;
  }

  getCurrentState(): State {
    return this.currentState;
  }

  getAvailableTransitions(): ReadonlyArray<Event> {
    const transitionsFromCurrent = this.transitions[this.currentState];
    if (!transitionsFromCurrent) {
      return [];
    }
    return getRecordKeys(transitionsFromCurrent);
  }

  send(event: Event): boolean {
    const transitionsFromCurrent = this.transitions[this.currentState];
    if (!transitionsFromCurrent) {
      return false;
    }
    const nextState = transitionsFromCurrent[event];
    if (!nextState) {
      return false;
    }
    if (this.currentState === nextState) {
      return false;
    }
    this.currentState = nextState;
    return true;
  }
}

export type Transitions<
  State extends PropertyKey,
  Event extends PropertyKey
> = Readonly<Record<State, Readonly<Partial<Record<Event, State>>>>>;
