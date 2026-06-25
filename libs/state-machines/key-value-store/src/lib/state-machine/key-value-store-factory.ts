import {
  StateMachine,
  StateMachineFactory,
} from '@consensus-simulator/core/state-machine-api';
import { KeyValueCommand, KeyValueState } from './model';
import { KeyValueStore } from './key-value-store';

export function createKeyValueStore(
  initialState: KeyValueState
): StateMachineFactory<KeyValueState, KeyValueCommand> {
  return new KeyValueStoreFactory(initialState);
}

class KeyValueStoreFactory
  implements StateMachineFactory<KeyValueState, KeyValueCommand>
{
  constructor(private readonly initialState: KeyValueState) {}

  create(): StateMachine<KeyValueState, KeyValueCommand> {
    return new KeyValueStore(this.initialState);
  }
}
