import { getRecordKeys } from '@consensus-simulator/qol';
import { StateMachine } from '@consensus-simulator/state-machine-api';
import { Transitions } from './transitions';

export class FiniteStateMachine<
  State extends PropertyKey,
  Event extends PropertyKey
> implements StateMachine<State, Event>
{
  private currentState: State;

  public constructor(
    private readonly transitions: Transitions<State, Event>,
    initialState: State
  ) {
    this.currentState = initialState;
  }

  public getCurrentState(): State {
    return this.currentState;
  }

  public getAvailableTransitions(): ReadonlyArray<Event> {
    const transitionsFromCurrent = this.transitions[this.currentState];
    if (!transitionsFromCurrent) {
      return [];
    }
    return getRecordKeys(transitionsFromCurrent);
  }

  public apply(event: Event): boolean {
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
