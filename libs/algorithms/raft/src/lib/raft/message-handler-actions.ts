import { SimulatorNodeId } from '@consensus-simulator/network';
import { Log } from './log';
import { NodeState } from './state';
import {
  AppendEntries,
  AppendEntriesResponse,
  RaftMessagePayload,
  RequestVote,
  RequestVoteResponse,
} from './payload';
import { ConsensusHandlerActions } from '@consensus-simulator/algorithm-api';
import { mapGetOrDefault } from '@consensus-simulator/qol';

export type RaftConsensusHandlerActions<Event> = ConsensusHandlerActions<
  RaftMessagePayload<Event>,
  Event
>;

export interface MessageHandlerActions<Event> {
  readonly getCurrentState: () => NodeState;
  readonly getLastLogIndex: () => number;
  readonly getLastLogTerm: () => number;
  readonly getTermAtLogIndex: (index: number) => number | null;
  readonly getMajorityVotes: () => number;
  readonly getOtherNodeIds: () => ReadonlyArray<SimulatorNodeId>;
  readonly getCandidateVotes: () => number | null;
  readonly becomeFollower: (newCurrentTerm: number) => void;
  readonly becomeCandidate: () => void;
  readonly becomeLeader: () => void;
  readonly setupNodeTimer: () => void;
  readonly setupApplyTimer: () => void;
  readonly markVotedFor: (nodeId: SimulatorNodeId) => void;
  readonly addCandidateVote: () => void;
  readonly appendEntry: (event: Event, term: number) => void;
  readonly deleteLastEntry: () => void;
  readonly commit: (commitIndex: number) => void;
  readonly applyNext: () => boolean;
  readonly decrementNextIndex: (nodeId: SimulatorNodeId) => void;
  readonly incrementMatchAndNextIndex: (nodeId: SimulatorNodeId) => void;
  readonly sendRequestVote: (to: SimulatorNodeId) => void;
  readonly sendRequestVoteResponse: (
    to: SimulatorNodeId,
    voteGranted: boolean
  ) => void;
  readonly sendAppendEntries: (
    to: SimulatorNodeId,
    entries: ReadonlyArray<Entry<Event>>
  ) => void;
  readonly sendAppendEntriesResponse: (
    to: SimulatorNodeId,
    success: boolean
  ) => void;
}

export interface Entry<Event> {
  readonly term: number;
  readonly event: Event;
}

export class MessageHandlerActionsImpl<Event>
  implements MessageHandlerActions<Event>
{
  constructor(
    private readonly actions: RaftConsensusHandlerActions<Event>,
    private readonly log: Log<Event>,
    private readonly stateProvider: StateProvider,
    private readonly stateUpdater: StateUpdater,
    private readonly nodeTimerSetup: TimerSetup,
    private readonly applyTimerSetup: TimerSetup
  ) {}

  getCurrentState(): NodeState {
    return this.stateProvider();
  }

  getLastLogIndex(): number {
    return this.log.getLastLogIndex();
  }

  getLastLogTerm(): number {
    return this.log.getLastLogTerm();
  }

  getTermAtLogIndex(index: number): number | null {
    return this.log.getTerm(index);
  }

  getMajorityVotes(): number {
    return Math.floor(this.actions.getAllNodes().length / 2) + 1;
  }

  getOtherNodeIds(): ReadonlyArray<SimulatorNodeId> {
    const myId = this.actions.getMyId();
    return this.actions
      .getAllNodes()
      .filter((nodeId: SimulatorNodeId) => nodeId !== myId);
  }

  getCandidateVotes(): number | null {
    const currentState = this.stateProvider();
    if (currentState.mode !== 'candidate') {
      return null;
    }
    return currentState.votes;
  }

  becomeFollower(newCurrentTerm: number): void {
    this.stateUpdater({
      currentTerm: newCurrentTerm,
      mode: 'follower',
      votedFor: null,
    });
  }

  becomeCandidate(): void {
    const currentState = this.stateProvider();
    if (currentState.mode !== 'follower') {
      throw new Error('Cannot become candidate - not in follower mode');
    }
    this.stateUpdater({
      currentTerm: currentState.currentTerm + 1,
      mode: 'candidate',
      votes: 1,
    });
  }

  becomeLeader(): void {
    const currentState = this.stateProvider();
    if (currentState.mode !== 'candidate') {
      throw new Error('Cannot become leader - not in candidate mode');
    }
    this.stateUpdater({
      currentTerm: currentState.currentTerm,
      mode: 'leader',
      nextIndex: new Map(),
      matchIndex: new Map(),
    });
  }

  setupNodeTimer(): void {
    this.nodeTimerSetup();
  }

  setupApplyTimer(): void {
    this.applyTimerSetup();
  }

  markVotedFor(nodeId: SimulatorNodeId): void {
    const currentState = this.stateProvider();
    if (currentState.mode !== 'follower') {
      throw new Error('Cannot mark voted for - not in follower mode');
    }
    if (currentState.votedFor !== null && currentState.votedFor !== nodeId) {
      throw new Error(
        `Cannot mark voted for - already voted for ${currentState.votedFor}`
      );
    }
    this.stateUpdater({
      currentTerm: currentState.currentTerm,
      mode: 'follower',
      votedFor: nodeId,
    });
  }

  addCandidateVote(): void {
    const currentState = this.stateProvider();
    if (currentState.mode !== 'candidate') {
      throw new Error('Cannot add vote - not in candidate mode');
    }
    this.stateUpdater({
      currentTerm: currentState.currentTerm,
      mode: 'candidate',
      votes: currentState.votes + 1,
    });
  }

  appendEntry(event: Event, term: number): void {
    this.log.append(event, term);
  }

  deleteLastEntry(): void {
    this.log.deleteLastEntry();
  }

  commit(commitIndex: number): void {
    const lastLogIndex = this.log.getLastLogIndex();
    const newCommitIndex = Math.min(lastLogIndex, commitIndex);
    const anyCommitted = this.log.commit(newCommitIndex);
    if (anyCommitted) {
      this.applyTimerSetup();
    }
  }

  applyNext(): boolean {
    const commitIndex = this.log.getCommitIndex();
    const appliedIndex = this.log.getAppliedIndex();
    if (commitIndex > appliedIndex) {
      const nextEventIdx = commitIndex + 1;
      const event = this.log.getEvent(nextEventIdx);
      if (event === null) {
        throw new Error(
          `Cannot apply next event - no next event at index ${nextEventIdx} [commitIndex(${commitIndex}) < appliedIndex(${appliedIndex})]`
        );
      }
      this.actions.applyEvent(event);
      return true;
    }
    return false;
  }

  decrementNextIndex(nodeId: SimulatorNodeId): void {
    const state = this.stateProvider();
    const lastLogIndex = this.log.getLastLogIndex();
    if (state.mode !== 'leader') {
      throw new Error('Cannot decrement next index - not in leader mode');
    }
    const nextIndex = new Map(state.nextIndex);
    const oldNextIndexValue = mapGetOrDefault(nextIndex, nodeId, lastLogIndex);
    const newNextIndexValue = Math.max(0, oldNextIndexValue - 1);
    nextIndex.set(nodeId, newNextIndexValue);
    this.stateUpdater({
      currentTerm: state.currentTerm,
      mode: 'leader',
      nextIndex,
      matchIndex: state.matchIndex,
    });
  }

  incrementMatchAndNextIndex(nodeId: SimulatorNodeId): void {
    const state = this.stateProvider();
    const lastLogIndex = this.log.getLastLogIndex();
    if (state.mode !== 'leader') {
      throw new Error(
        'Cannot increment match and next index - not in leader mode'
      );
    }
    const nextIndex = new Map(state.nextIndex);
    const matchIndex = new Map(state.matchIndex);
    const oldNextIndexValue = mapGetOrDefault(nextIndex, nodeId, lastLogIndex);
    const oldMatchIndexValue = mapGetOrDefault(matchIndex, nodeId, 0);
    const newMatchIndexValue = Math.max(
      oldMatchIndexValue + 1,
      oldNextIndexValue
    );
    const newNextIndexValue = newMatchIndexValue + 1;
    nextIndex.set(nodeId, newNextIndexValue);
    matchIndex.set(nodeId, newMatchIndexValue);
    this.stateUpdater({
      currentTerm: state.currentTerm,
      mode: 'leader',
      nextIndex,
      matchIndex,
    });
  }

  sendRequestVote(to: SimulatorNodeId): void {
    const msg = createRequestVote(this.stateProvider, this.log);
    this.actions.sendMessage(to, msg);
  }

  sendRequestVoteResponse(to: SimulatorNodeId, voteGranted: boolean): void {
    const msg = createRequestVoteResponse(this.stateProvider, voteGranted);
    this.actions.sendMessage(to, msg);
  }

  sendAppendEntries(
    to: SimulatorNodeId,
    entries: ReadonlyArray<Entry<Event>>
  ): void {
    const msg = createAppendEntries(this.stateProvider, this.log, entries);
    this.actions.sendMessage(to, msg);
  }

  sendAppendEntriesResponse(to: SimulatorNodeId, success: boolean): void {
    const msg = createAppendEntriesResponse(this.stateProvider, success);
    this.actions.sendMessage(to, msg);
  }
}

type StateProvider = () => NodeState;
type StateUpdater = (state: NodeState) => void;
type TimerSetup = () => void;

function createRequestVote(
  stateProvider: StateProvider,
  log: Log<unknown>
): RequestVote {
  return {
    type: 'RequestVote',
    term: stateProvider().currentTerm,
    lastLogIndex: log.getLastLogIndex(),
    lastLogTerm: log.getLastLogTerm(),
  };
}

function createRequestVoteResponse(
  stateProvider: StateProvider,
  voteGranted: boolean
): RequestVoteResponse {
  return {
    type: 'RequestVoteResponse',
    term: stateProvider().currentTerm,
    voteGranted,
  };
}

function createAppendEntries<Event>(
  stateProvider: StateProvider,
  log: Log<unknown>,
  entries: ReadonlyArray<Entry<Event>>
): AppendEntries<Event> {
  const state = stateProvider();
  return {
    type: 'AppendEntries',
    term: state.currentTerm,
    prevLogIndex: log.getLastLogIndex(),
    prevLogTerm: log.getLastLogTerm(),
    entries,
    leaderCommit: log.getCommitIndex(),
  };
}

function createAppendEntriesResponse(
  stateProvider: StateProvider,
  success: boolean
): AppendEntriesResponse {
  return {
    type: 'AppendEntriesResponse',
    term: stateProvider().currentTerm,
    success,
  };
}
