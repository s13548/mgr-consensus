import { FiniteStateMachine } from './finite-state-machine';
import { Transitions } from './transitions';

describe('StateMachine', () => {
  it('should do basic transitions', () => {
    type State = 'red' | 'green' | 'yellow' | 'not-defined';
    type Event = 'TIMER' | 'NOT-DEFINED';
    const transitions: Transitions<State, Event> = {
      red: {
        TIMER: 'green',
      },
      green: {
        TIMER: 'yellow',
      },
      yellow: {
        TIMER: 'red',
      },
    };
    const stateMachine = new FiniteStateMachine<State, Event>(
      transitions,
      'red'
    );
    expect(stateMachine.getCurrentState()).toBe('red');
    stateMachine.apply('TIMER');
    expect(stateMachine.getCurrentState()).toBe('green');
    stateMachine.apply('TIMER');
    expect(stateMachine.getCurrentState()).toBe('yellow');
    stateMachine.apply('TIMER');
    expect(stateMachine.getCurrentState()).toBe('red');
    stateMachine.apply('NOT-DEFINED');
    expect(stateMachine.getCurrentState()).toBe('red');
  });
});
