import {
  ClientResponse,
  ConsensusHandler,
} from '@consensus-simulator/algorithm-api';
import {
  ClientNodeId,
  isClientNodeId,
  isSimulatorNodeId,
  NodeId,
} from '@consensus-simulator/network';
import { RaftMessagePayload } from './raft/payload';
import { initialNodeState, NodeState } from './raft/state';
import { Log } from './raft/log';
import { Timer } from '@consensus-simulator/clock';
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
  private timeoutTimer: Timer | null = null;
  private applyTimer: Timer | null = null;

  private pendingClientRequests: PendingClientRequest[] = [];

  constructor(
    private readonly consensusHandlerActions: RaftConsensusHandlerActions<Event>,
    batchSize: number
  ) {
    this.messageHandlerActions = createMessageHandlerActions<Event>(
      consensusHandlerActions,
      this.log,
      () => this.nodeState,
      (newState: NodeState) => this.updateState(newState),
      () => this.setupNodeTimer(),
      () => this.setupApplyTimer(),
      batchSize
    );
    this.setupFollowerTimeoutTimer();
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
    this.timeoutTimer?.cancel();
    this.timeoutTimer = null;
    switch (this.nodeState.mode) {
      case 'follower':
        this.setupFollowerTimeoutTimer();
        return;
      case 'candidate':
        // todo
        return;
      case 'leader':
        this.setupLeaderTimeoutTimer();
        return;
    }
  }

  private setupFollowerTimeoutTimer(): void {
    const followerTimeout = calcFollowerTimeout();
    this.timeoutTimer = this.consensusHandlerActions.schedule(
      followerTimeout,
      () => {
        this.timeoutTimer = null;
        this.consensusHandlerActions.log('timeout on heartbeat from leader');
        onFollowerTimer(this.messageHandlerActions);
      }
    );
  }

  private setupLeaderTimeoutTimer(): void {
    this.timeoutTimer = this.consensusHandlerActions.schedule(50, () => {
      this.timeoutTimer = null;
      this.consensusHandlerActions.log('leader sending heartbeat');
      onLeaderTimer(this.messageHandlerActions);
    });
  }

  private setupApplyTimer(): void {
    if (this.applyTimer) {
      // already running
      return;
    }
    this.applyTimer = this.consensusHandlerActions.schedule(1, () => {
      this.applyTimer = null;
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
    });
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

function calcFollowerTimeout(): number {
  const randomPart = Math.random() * 150;
  return 150 + randomPart;
}
