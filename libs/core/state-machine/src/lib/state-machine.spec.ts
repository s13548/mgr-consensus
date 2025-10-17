import { StateMachine, Transitions } from './state-machine';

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
    const stateMachine = new StateMachine<State, Event>(transitions, 'red');
    expect(stateMachine.getCurrentState()).toBe('red');
    stateMachine.send('TIMER');
    expect(stateMachine.getCurrentState()).toBe('green');
    stateMachine.send('TIMER');
    expect(stateMachine.getCurrentState()).toBe('yellow');
    stateMachine.send('TIMER');
    expect(stateMachine.getCurrentState()).toBe('red');
    stateMachine.send('NOT-DEFINED');
    expect(stateMachine.getCurrentState()).toBe('red');
  });
});
