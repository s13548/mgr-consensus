import { StateMachine } from '@consensus-simulator/core/state-machine-api';
import { KeyValueCommand, KeyValueState } from './model';

export class KeyValueStore
  implements StateMachine<KeyValueState, KeyValueCommand>
{
  private state: KeyValueState;

  constructor(initialState: KeyValueState) {
    this.state = { ...initialState };
  }

  public getCurrentState(): KeyValueState {
    return this.state;
  }

  public apply(command: KeyValueCommand): boolean {
    switch (command.type) {
      case 'set':
        return this.setValue(command.key, command.value);
      case 'clear':
        return this.clearValue(command.key);
    }
  }

  private setValue(key: string, value: number): boolean {
    if (this.state[key] === value) {
      return false;
    }
    this.state = {
      ...this.state,
      [key]: value,
    };
    return true;
  }

  private clearValue(key: string): boolean {
    if (!this.state[key]) {
      return false;
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { [key]: _unused, ...newState } = this.state;
    this.state = newState;
    return true;
  }
}
