import {
  ClientResponse,
  ConsensusHandler,
} from '@consensus-simulator/core/algorithm-api';
import {
  ClientNodeId,
  isClientNodeId,
  isSimulatorNodeId,
  NodeId,
} from '@consensus-simulator/core/network';
import { RaftMessagePayload } from './raft/payload';
import { initialNodeState, NodeState, NodeStateMode } from './raft/state';
import { Log } from './raft/log';
import { Timer } from '@consensus-simulator/core/clock';
import { onAppendEntries } from './raft/message-handlers/append-entries';
import {
  createMessageHandlerActions,
  MessageHandlerActions,
  RaftConsensusHandlerActions,
} from './raft/message-handler-actions';
import { onRequestVoteResponse } from './raft/message-handlers/request-vote-response';
import { onRequestVote } from './raft/message-handlers/request-vote';
import { onFollowerTimer } from './raft/timers/follower-timer';
import { onLeaderTimer } from './raft/timers/leader-timer';
import { onAppendEntriesResponse } from './raft/message-handlers/append-entries-response';
import { onBackgroundApplyTimer } from './raft/timers/background-apply-timer';
import { RaftConfig } from './raft-config';
import { randomInt } from '@consensus-simulator/core/qol';

type PendingClientRequest = {
  readonly clientId: ClientNodeId;
  readonly requestId: string;
  readonly logIndex: number;
};

export class RaftConsensusHandler<Event>
  implements ConsensusHandler<RaftMessagePayload<Event>>
{
  private readonly messageHandlerActions: MessageHandlerActions<Event>;
  private readonly log = new Log<Event>();
  private nodeState: NodeState = initialNodeState();
  private readonly nodeTimer: Timer<NodeStateMode>;
  private readonly applyTimer: Timer<void>;

  private pendingClientRequests: PendingClientRequest[] = [];

  constructor(
    private readonly consensusHandlerActions: RaftConsensusHandlerActions<Event>,
    private readonly config: RaftConfig
  ) {
    this.messageHandlerActions = createMessageHandlerActions<Event>(
      consensusHandlerActions,
      this.log,
      () => this.nodeState,
      (newState: NodeState) => this.updateState(newState),
      () => this.setupNodeTimer(),
      () => this.setupApplyTimer(),
      this.config.batchSize
    );
    const timerSubRegistry =
      this.consensusHandlerActions.getTimerRegistry('raft');
    this.nodeTimer = timerSubRegistry.register(
      'nodeTimer',
      (param: NodeStateMode) => this.executeNodeTimer(param)
    );
    this.applyTimer = timerSubRegistry.register('applyTimer', () =>
      this.executeApplyTimer()
    );
    this.setupNodeTimer();
  }

  onMessage(from: NodeId, payload: RaftMessagePayload<Event>): void {
    switch (payload.type) {
      case 'RequestVote':
        if (isSimulatorNodeId(from)) {
          onRequestVote(from, payload, this.messageHandlerActions);
        }
        return;
      case 'RequestVoteResponse':
        if (isSimulatorNodeId(from)) {
          onRequestVoteResponse(payload, this.messageHandlerActions);
        }
        return;
      case 'AppendEntries':
        if (isSimulatorNodeId(from)) {
          onAppendEntries(from, payload, this.messageHandlerActions);
        }
        return;
      case 'AppendEntriesResponse':
        if (isSimulatorNodeId(from)) {
          onAppendEntriesResponse(from, payload, this.messageHandlerActions);
        }
        return;
      case 'InstallSnapshot':
        if (isSimulatorNodeId(from)) {
          // todo
          throw new Error('not implemented');
        }
        return;
      case 'InstallSnapshotResponse':
        if (isSimulatorNodeId(from)) {
          // todo
          throw new Error('not implemented');
        }
        return;
      case 'ClientRequest':
        if (isClientNodeId(from)) {
          if (this.nodeState.mode !== 'leader') {
            this.sendClientResponse(from, payload.requestId, false);
            return;
          }
          this.log.append(payload.event, this.nodeState.currentTerm);
          const pendingClientRequest: PendingClientRequest = {
            clientId: from,
            requestId: payload.requestId,
            logIndex: this.log.getLastLogIndex(),
          };
          this.pendingClientRequests.push(pendingClientRequest);
        }
        return;
      case 'ClientResponse':
        throw new Error('Raft node should not receive ClientResponse');
      default:
        return payload;
    }
  }

  private updateState(newState: NodeState): void {
    this.consensusHandlerActions.log(
      'update state\n',
      this.nodeState,
      '\n->\n',
      newState,
      '\n'
    );
    this.nodeState = newState;
  }

  private setupNodeTimer(): void {
    this.consensusHandlerActions.log('setup timer', this.nodeState);
    this.nodeTimer.cancelAll();
    let delay: number;
    switch (this.nodeState.mode) {
      case 'follower':
        delay = randomInt(
          this.config.followerTimeout.min,
          this.config.followerTimeout.max
        );
        break;
      case 'candidate':
        // todo
        return;
      case 'leader':
        delay = this.config.leaderHeartbeatInterval;
        break;
    }
    this.nodeTimer.schedule(delay, this.nodeState.mode);
  }

  private executeNodeTimer(setupMode: NodeStateMode): void {
    if (setupMode !== this.nodeState.mode) {
      throw new Error(
        `nodeTimer was set up with mode ${setupMode} but current mode is ${this.nodeState.mode}`
      );
    }
    switch (this.nodeState.mode) {
      case 'leader':
        this.consensusHandlerActions.log('leader sending heartbeat');
        onLeaderTimer(this.messageHandlerActions);
        return;
      case 'follower':
        this.consensusHandlerActions.log('timeout on heartbeat from leader');
        onFollowerTimer(this.messageHandlerActions);
        return;
      case 'candidate':
        // todo
        return;
    }
  }

  private setupApplyTimer(): void {
    if (!this.applyTimer.anyWaiting()) {
      this.applyTimer.schedule(1, undefined);
    }
  }

  private executeApplyTimer(): void {
    onBackgroundApplyTimer(this.messageHandlerActions);

    const appliedIndex = this.log.getAppliedIndex();
    const toRespond = this.pendingClientRequests.filter(
      (request) => appliedIndex >= request.logIndex
    );
    const toRetain = this.pendingClientRequests.filter(
      (request) => appliedIndex < request.logIndex
    );

    toRespond.forEach((pendingClientRequest: PendingClientRequest) =>
      this.sendClientResponse(
        pendingClientRequest.clientId,
        pendingClientRequest.requestId,
        true
      )
    );
    this.pendingClientRequests = toRetain;
  }

  private sendClientResponse(
    clientId: ClientNodeId,
    requestId: string,
    success: boolean
  ): void {
    const msg: ClientResponse = {
      type: 'ClientResponse',
      requestId,
      success,
    };
    this.consensusHandlerActions.sendMessage(clientId, msg);
  }
}
