import { Transitions } from './transitions';

export interface StateMachineConfig<
  State extends PropertyKey,
  Event extends PropertyKey
> {
  readonly initialState: State;
  readonly transitions: Transitions<State, Event>;
}
