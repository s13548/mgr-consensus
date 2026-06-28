import { Injectable } from '@angular/core';
import { createRaft, RaftConfig } from '@consensus-simulator/algorithms/raft';
import {
  createFiniteStateMachine,
  FiniteStateMachineConfig,
  FiniteStateMachineViewerComponent,
} from '@consensus-simulator/state-machines/finite-state-machine';
import {
  ConsensusHandlerWithUiConfig,
  SimulatorWithUiConfig,
  StateMachineWithUiConfig,
} from './simulation.model';
import {
  createKeyValueStore,
  KeyValueCommand,
  KeyValueState,
  KeyValueStoreViewerComponent,
} from '@consensus-simulator/state-machines/key-value-store';
import { StateMachineInstanceViewer } from '@consensus-simulator/core/state-machine-api';
import { Simulator } from '@consensus-simulator/simulator';
import { NetworkNode, NodeId } from '@consensus-simulator/core/network';

/**
 * Instantiates a simulator, consensus handler, and state machine.
 * Does not store anything.
 */
@Injectable()
export class SimulatorFactory {

  public createSimulator<MessagePayload, StateMachineState, StateMachineEvent>(
    consensusHandlerWithUiConfig: ConsensusHandlerWithUiConfig<
      MessagePayload,
      StateMachineEvent
    >,
    stateMachineWithUiConfig: StateMachineWithUiConfig<
      StateMachineState,
      StateMachineEvent
    >
  ): SimulatorWithUiConfig<
    MessagePayload,
    StateMachineState,
    StateMachineEvent
  > | null {
    const simulator = new Simulator(
      consensusHandlerWithUiConfig.consensusHandlerFactory,
      stateMachineWithUiConfig.stateMachineFactory,
      5,
      new ClientHandler()
    );
    const nodeStateViewerComponent =
      stateMachineWithUiConfig.stateMachineInstanceViewer;
    return {
      simulator,
      nodeStateViewerComponent,
    };
  }

  public createConsensusHandler(): ConsensusHandlerWithUiConfig<any, any> {
    return {
      consensusHandlerFactory: createRaft<unknown>(raftConfig),
    };
  }

  public createStateMachine(
    selectedStateMachineType: null | 'kv' | 'fsm'
  ): StateMachineWithUiConfig<any, any> | null {
    if (selectedStateMachineType === null) {
      throw new Error('StateMachine type not selected');
    }
    switch (selectedStateMachineType) {
      case 'kv':
        return this.createKeyValueStore();
      case 'fsm':
        return this.createFiniteStateMachine();
    }
  }

  private createKeyValueStore(): StateMachineWithUiConfig<
    KeyValueState,
    KeyValueCommand
  > {
    return {
      stateMachineFactory: createKeyValueStore({ a: 34 }),
      stateMachineInstanceViewer: KeyValueStoreViewerComponent,
    };
  }

  private createFiniteStateMachine(): StateMachineWithUiConfig<
    StateMachineState,
    StateMachineEvent
  > {
    type StateMachineViewerType = new <
      State extends PropertyKey,
      Event extends PropertyKey
    >() => StateMachineInstanceViewer<State, Event>;
    const stateMachineFactory = createFiniteStateMachine(stateMachineConfig);
    const stateMachineInstanceViewer: StateMachineViewerType =
      FiniteStateMachineViewerComponent;
    return {
      stateMachineFactory,
      stateMachineInstanceViewer,
    };
  }
}

class ClientHandler implements NetworkNode<unknown> {
  receiveMessage(from: NodeId, payload: unknown): void {
    console.log(
      `Client received message from ${from}: ${JSON.stringify(payload)}`
    );
  }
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
