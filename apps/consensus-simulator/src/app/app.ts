import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
  Type,
  viewChild,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { Simulator } from '@consensus-simulator/simulator';
import {
  createRaft,
  RaftConfig,
  RaftMessagePayload,
} from '@consensus-simulator/algorithms/raft';
import { NetworkNode, NodeId } from '@consensus-simulator/core/network';
import { doWithErrorHandling } from '@consensus-simulator/core/qol';
import { FiniteStateMachineConfig } from '@consensus-simulator/state-machines/finite-state-machine';
import {
  createKeyValueStore,
  KeyValueCommand,
  KeyValueState,
} from '@consensus-simulator/state-machines/key-value-store';
import { SimulationViewerComponent } from './simulation-viewer/simulation-viewer.component';
import { StateMachineViewer } from './simulation-viewer/state-machine-viewer.interface';
import { NodeStateMachineState } from './simulation-viewer/simulator-state.model';

@Component({
  imports: [RouterModule, SimulationViewerComponent],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly simulationViewer = viewChild.required(
    SimulationViewerComponent
  );
  protected readonly errors = signal<ReadonlyArray<Error>>([]);
  protected readonly keepRunning = signal(false);
  protected readonly simulatorWithUiConfig =
    // todo: something better than 'any'?
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    signal<SimulatorWithUiConfig<any, any, any> | null>(null);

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
      () => simulatorWithUiConfig?.simulator?.doTicks({ type: 'ticks', ticks }),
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
    const simulator: Simulator<
      RaftMessagePayload<KeyValueCommand>,
      KeyValueState,
      KeyValueCommand
    > | null = doWithErrorHandling(
      () => {
        const raft = createRaft<KeyValueCommand>(raftConfig);
        const fsm = createKeyValueStore({ a: 34 });
        const clientHandler: NetworkNode<RaftMessagePayload<KeyValueCommand>> =
          {
            receiveMessage: (
              from: NodeId,
              payload: RaftMessagePayload<KeyValueCommand>
            ) => this.handleClientMessage(from, payload),
          };
        return new Simulator<
          RaftMessagePayload<KeyValueCommand>,
          KeyValueState,
          KeyValueCommand
        >(raft, fsm, 5, clientHandler);
      },
      (err) => this.onError(err)
    );
    if (simulator === null) {
      this.simulatorWithUiConfig.set(null);
      return;
    }
    const nodeStateViewerComponent = MyTestComponent;
    const simulatorWithUiConfig: SimulatorWithUiConfig<
      RaftMessagePayload<KeyValueCommand>,
      KeyValueState,
      KeyValueCommand
    > = {
      simulator,
      nodeStateViewerComponent,
    };
    this.errors.set([]);
    this.simulatorWithUiConfig.set(simulatorWithUiConfig);
    this.simulationViewer().reset();
  }

  private handleClientMessage(
    from: NodeId,
    payload: RaftMessagePayload<unknown>
  ): void {
    console.log(
      `Client received message from ${from}: ${JSON.stringify(payload)}`
    );
  }

  private onError(err: Error): void {
    console.error(err);
    this.errors.update((errors) => [...errors, err]);
  }
}

const raftConfig: RaftConfig = {
  batchSize: 2,
  followerTimeout: { min: 150, max: 300 },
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
    StateMachineViewer<StateMachineState, StateMachineEvent>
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

@Component({
  selector: 'app-test-component',
  template: `
    <div style="display: flex; flex-direction: row; gap: 1rem;">
      <b>Node state:</b>
      <span>Previous: {{ jsonStateOld() }}</span>
      <div></div>
      <span>Current: {{ jsonStateNew() }}</span>
    </div>
    <div style="display: flex; flex-direction: row; gap: 1rem;">
      <b>Connection from client:</b>
      <input #varName type="text" />
      <input #varValue type="number" />
      <button
        (click)="
          onSendRequested(varName.value, parseInt(varValue.value));
          varName.value = '';
          varValue.value = ''
        "
      >
        send
      </button>
    </div>
  `,
})
class MyTestComponent
  implements StateMachineViewer<KeyValueState, KeyValueCommand>
{
  public readonly nodeState = input<NodeStateMachineState<KeyValueState>>();
  public readonly stateMachineEvent = output<KeyValueCommand>();
  protected readonly jsonStateOld = computed(() =>
    JSON.stringify(this.nodeState()?.oldState)
  );
  protected readonly jsonStateNew = computed(() =>
    JSON.stringify(this.nodeState()?.newState)
  );

  protected onSendRequested(key: string, value: number): void {
    this.stateMachineEvent.emit({
      type: 'set',
      key,
      value,
    });
  }

  protected readonly parseInt = Number.parseInt;
}
