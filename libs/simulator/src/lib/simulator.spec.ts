import { Simulator } from './simulator';
import { fakeAsync, tick } from '@angular/core/testing';
import {
  createRaft,
  RaftConfig,
  RaftMessagePayload,
} from '@consensus-simulator/algorithms/raft';
import { NetworkNode, NodeId } from '@consensus-simulator/core/network';
import { ClientRequest } from '@consensus-simulator/core/algorithm-api';
import {
  createFiniteStateMachine,
  FiniteStateMachineConfig,
} from '@consensus-simulator/state-machines/finite-state-machine';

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
  const raft = createRaft<StateMachineEvent>(raftConfig);
  const fsm = createFiniteStateMachine(stateMachineConfig);
  const clientHandler: NetworkNode<RaftMessagePayload<StateMachineEvent>> = {
    receiveMessage: (
      from: NodeId,
      payload: RaftMessagePayload<StateMachineEvent>
    ) => handleClientMessage(from, payload),
  };
  return new Simulator<
    RaftMessagePayload<StateMachineEvent>,
    StateMachineState,
    StateMachineEvent
  >(raft, fsm, 5, clientHandler);
}

function handleClientMessage(
  from: NodeId,
  payload: RaftMessagePayload<StateMachineEvent>
): void {
  console.log(
    `Client received message from ${from}: ${JSON.stringify(payload)}`
  );
}

const raftConfig: RaftConfig = {
  batchSize: 2,
  followerTimeout: { min: 150, max: 300 },
  leaderHeartbeatInterval: 50,
};

type StateMachineEvent = 'evt1' | 'evt2';
type StateMachineState = 'state1' | 'state2';

const stateMachineConfig: FiniteStateMachineConfig<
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
