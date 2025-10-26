import { Simulator } from './simulator';
import { fakeAsync, tick } from '@angular/core/testing';
import { StateMachineConfig } from './state-machine-config';
import {
  RaftConsensusHandlerFactoryImpl,
  RaftMessagePayload,
} from '@consensus-simulator/raft';
import { NodeId } from '@consensus-simulator/network';
import { ClientRequest } from '@consensus-simulator/algorithm-api';

describe('simulator', () => {
  it('should work', fakeAsync(() => {
    const simulator = createSimulator();
    tick(100000);
    const msg: ClientRequest<StateMachineEvent> = {
      type: 'ClientRequest',
      event: 'evt1',
      requestId: '123',
    };
    simulator.sendClientMessage('node-1', msg);
  }));
});

function createSimulator(): Simulator<
  RaftMessagePayload<StateMachineEvent>,
  StateMachineState,
  StateMachineEvent
> {
  return new Simulator(
    new RaftConsensusHandlerFactoryImpl<StateMachineEvent>(2),
    stateMachineConfig,
    5,
    {
      receiveMessage: (
        from: NodeId,
        payload: RaftMessagePayload<StateMachineEvent>
      ) => handleClientMessage(from, payload),
    }
  );
}

function handleClientMessage(
  from: NodeId,
  payload: RaftMessagePayload<StateMachineEvent>
): void {
  console.log(
    `Client received message from ${from}: ${JSON.stringify(payload)}`
  );
}

type StateMachineEvent = 'evt1' | 'evt2';
type StateMachineState = 'state1' | 'state2';

const stateMachineConfig: StateMachineConfig<
  StateMachineState,
  StateMachineEvent
> = {
  initialState: 'state1',
  transitions: {
    state1: {
      evt1: 'state2',
    },
    state2: {
      evt2: 'state1',
    },
  },
};
