import {ChangeDetectionStrategy, Component, signal, Type, viewChild,} from '@angular/core';
import {RouterModule} from '@angular/router';
import {Simulator} from '@consensus-simulator/simulator';
import {createRaft, RaftConfig,} from '@consensus-simulator/algorithms/raft';
import {NetworkNode, NodeId} from '@consensus-simulator/core/network';
import {doWithErrorHandling} from '@consensus-simulator/core/qol';
import {
  createFiniteStateMachine,
  FiniteStateMachineConfig
} from '@consensus-simulator/state-machines/finite-state-machine';
import {
  createKeyValueStore,
  KeyValueCommand,
  KeyValueState,
} from '@consensus-simulator/state-machines/key-value-store';
import {SimulationViewerComponent} from './simulation-viewer/simulation-viewer.component';
import {
  StateMachineInstanceViewer
} from "../../../../libs/core/state-machine-api/src/lib/components/state-machine-instance-viewer";
import {
  KeyValueStoreViewerComponent
} from "../../../../libs/state-machines/key-value-store/src/lib/components/key-value-store-viewer/key-value-store-viewer.component";
import {FormsModule} from "@angular/forms";
import {StateMachineFactory} from "@consensus-simulator/core/state-machine-api";
import {
  FiniteStateMachineViewerComponent
} from "../../../../libs/state-machines/finite-state-machine/src/lib/components/finite-state-machine-viewer/finite-state-machine-viewer.component";
import {ClientMessagePayload, ConsensusHandlerFactory} from "@consensus-simulator/core/algorithm-api";

@Component({
  imports: [RouterModule, SimulationViewerComponent, FormsModule],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected selectedStateMachineType: 'kv' | 'fsm' | null = null;
  protected readonly errors = signal<ReadonlyArray<Error>>([]);
  protected readonly keepRunning = signal(false);
  protected readonly simulatorWithUiConfig =
    // todo: something better than 'any'?
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    signal<SimulatorWithUiConfig<any, any, any> | null>(null);
  private readonly simulationViewer = viewChild.required(
    SimulationViewerComponent
  );

  protected runUntilEvent(): void {
    const simulatorWithUiConfig = this.simulatorWithUiConfig();
    doWithErrorHandling(
      () =>
        simulatorWithUiConfig?.simulator?.doTicks({
          type: 'until-next-event',
          maxTicks: 10000,
        }),
      (err) => this.onError(err)
    );
  }

  protected runTicks(ticks: number): void {
    const simulatorWithUiConfig = this.simulatorWithUiConfig();
    doWithErrorHandling(
      () => simulatorWithUiConfig?.simulator?.doTicks({type: 'ticks', ticks}),
      (err) => this.onError(err)
    );
  }

  protected startRunningConstantly(): void {
    this.keepRunning.set(true);
    this.runConstantly();
  }

  protected stopRunningConstantly(): void {
    this.keepRunning.set(false);
  }

  private runConstantly(): void {
    window.setTimeout(() => {
      this.runTicks(1);
      if (this.keepRunning()) {
        this.runConstantly();
      }
    }, 10);
  }

  protected createSimulator(): void {
    const simulatorWithUiConfig = doWithErrorHandling(
      () => {
        const raft = createRaft<unknown>(raftConfig);
        const stateMachineWithUiConfig = this.createStateMachine();
        if (!stateMachineWithUiConfig) {
          return null;
        }
        return this._createSimulator(
          {consensusHandlerFactory: raft},
          stateMachineWithUiConfig
        );
      },
      (err) => this.onError(err)
    );
    if (simulatorWithUiConfig === null) {
      this.simulatorWithUiConfig.set(null);
      return;
    }
    this.errors.set([]);
    this.simulatorWithUiConfig.set(simulatorWithUiConfig);
    this.simulationViewer().reset();
  }

  private _createSimulator<MessagePayload, StateMachineState, StateMachineEvent>(
    consensusHandlerWithUiConfig: ConsensusHandlerWithUiConfig<MessagePayload, StateMachineEvent>,
    stateMachineWithUiConfig: StateMachineWithUiConfig<StateMachineState, StateMachineEvent>
  ): SimulatorWithUiConfig<MessagePayload, StateMachineState, StateMachineEvent> | null {
    const simulator = new Simulator(
      consensusHandlerWithUiConfig.consensusHandlerFactory,
      stateMachineWithUiConfig.stateMachineFactory,
      5,
      new ClientHandler()
    );
    const nodeStateViewerComponent = stateMachineWithUiConfig.stateMachineInstanceViewer;
    return {
      simulator,
      nodeStateViewerComponent,
    };
  }

  private createStateMachine(): StateMachineWithUiConfig<any, any> | null {
    if (this.selectedStateMachineType === null) {
      return null;
    }
    switch (this.selectedStateMachineType) {
      case 'kv':
        return this.createKeyValueStore();
      case 'fsm':
        return this.createFiniteStateMachine();
    }
  }

  private createKeyValueStore(): StateMachineWithUiConfig<KeyValueState, KeyValueCommand> {
    return {
      stateMachineFactory: createKeyValueStore({a: 34}),
      stateMachineInstanceViewer: KeyValueStoreViewerComponent,
    };
  }

  private createFiniteStateMachine():
    StateMachineWithUiConfig<StateMachineState, StateMachineEvent> {
    type StateMachineViewerType = new <State extends PropertyKey, Event extends PropertyKey>() => StateMachineInstanceViewer<State, Event>;
    const stateMachineFactory = createFiniteStateMachine(stateMachineConfig);
    const stateMachineInstanceViewer: StateMachineViewerType = FiniteStateMachineViewerComponent;
    return {
      stateMachineFactory,
      stateMachineInstanceViewer,
    };
  }

  private onError(err: Error): void {
    console.error(err);
    this.errors.update((errors) => [...errors, err]);
  }
}

const raftConfig: RaftConfig = {
  batchSize: 2,
  followerTimeout: {min: 150, max: 300},
  leaderHeartbeatInterval: 50,
};

type StateMachineEvent = 'evt1' | 'evt2';
type StateMachineState = 'state1' | 'state2';

type SimulatorWithUiConfig<
  MessagePayload,
  StateMachineState,
  StateMachineEvent
> = {
  readonly simulator: Simulator<
    MessagePayload,
    StateMachineState,
    StateMachineEvent
  >;
  readonly nodeStateViewerComponent: Type<
    StateMachineInstanceViewer<StateMachineState, StateMachineEvent>
  >;
};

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

type StateMachineWithUiConfig<StateMachineState, StateMachineEvent> = {
  readonly stateMachineFactory: StateMachineFactory<StateMachineState, StateMachineEvent>;
  readonly stateMachineInstanceViewer: Type<
    StateMachineInstanceViewer<StateMachineState, StateMachineEvent>
  >;
}

type ConsensusHandlerWithUiConfig<MessagePayload, Event> = {
  readonly consensusHandlerFactory: ConsensusHandlerFactory<MessagePayload | ClientMessagePayload<Event>, Event>;
}

class ClientHandler implements NetworkNode<unknown> {
  receiveMessage(from: NodeId, payload: unknown): void {
    console.log(
      `Client received message from ${from}: ${JSON.stringify(payload)}`
    );
  }
}
