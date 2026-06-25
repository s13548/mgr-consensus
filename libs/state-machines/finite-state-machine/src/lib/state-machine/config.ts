import { Transitions } from './transitions';

export interface FiniteStateMachineConfig<
  State extends PropertyKey,
  Event extends PropertyKey
> {
  readonly initialState: State;
  readonly transitions: Transitions<State, Event>;
}
