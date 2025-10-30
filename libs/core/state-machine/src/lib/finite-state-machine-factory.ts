import {
  StateMachine,
  StateMachineFactory,
} from '@consensus-simulator/state-machine-api';
import { FiniteStateMachine } from './finite-state-machine';
import { StateMachineConfig } from './config';

export function createFiniteStateMachine<
  State extends PropertyKey,
  Event extends PropertyKey
>(config: StateMachineConfig<State, Event>): StateMachineFactory<State, Event> {
  return new FiniteStateMachineFactoryImpl(config);
}

class FiniteStateMachineFactoryImpl<
  State extends PropertyKey,
  Event extends PropertyKey
> implements StateMachineFactory<State, Event>
{
  constructor(private readonly config: StateMachineConfig<State, Event>) {}

  public create(): StateMachine<State, Event> {
    return new FiniteStateMachine(
      this.config.transitions,
      this.config.initialState
    );
  }
}
