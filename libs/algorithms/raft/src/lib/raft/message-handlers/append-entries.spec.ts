import { SimulatorNodeId } from '@consensus-simulator/core/network';
import { MessageHandlerActions } from '../message-handler-actions';
import { onAppendEntries } from './append-entries';
import { AppendEntries } from '../payload';

describe('onAppendEntries', () => {
  const from: SimulatorNodeId = 'node-1';
  const messageHandlerActions: jest.Mocked<MessageHandlerActions<string>> = {
    addCandidateVote: jest.fn(),
    appendEntry: jest.fn(),
    becomeCandidate: jest.fn(),
    becomeFollower: jest.fn(),
    becomeLeader: jest.fn(),
    deleteLastEntry: jest.fn(),
    commit: jest.fn(),
    applyNext: jest.fn(),
    decrementNextIndex: jest.fn(),
    incrementMatchAndNextIndex: jest.fn(),
    getCandidateVotes: jest.fn(),
    getCurrentState: jest.fn(),
    getLastLogIndex: jest.fn(),
    getLastLogTerm: jest.fn(),
    getMajorityVotes: jest.fn(),
    getOtherNodeIds: jest.fn(),
    getTermAtLogIndex: jest.fn(),
    markVotedFor: jest.fn(),
    sendAppendEntries: jest.fn(),
    sendAppendEntriesResponse: jest.fn(),
    sendRequestVote: jest.fn(),
    sendRequestVoteResponse: jest.fn(),
    setupApplyTimer: jest.fn(),
    setupNodeTimer: jest.fn(),
  };

  it('', () => {
    // given:
    const payload: AppendEntries<string> = {
      type: 'AppendEntries',
      term: 6,
      prevLogIndex: 20,
      prevLogTerm: 5,
      entries: [],
      leaderCommit: 18,
    };
    messageHandlerActions.getCurrentState.mockReturnValue({
      currentTerm: 1,
      mode: 'follower',
      votedFor: null,
    });
    messageHandlerActions.getTermAtLogIndex.mockReturnValue(5);
    // when:
    onAppendEntries(from, payload, messageHandlerActions);
    // then:
    expect(messageHandlerActions.getCurrentState).toHaveBeenCalledTimes(1);
    expect(messageHandlerActions.becomeFollower).toHaveBeenCalledWith(6);
    expect(messageHandlerActions.becomeFollower).toHaveBeenCalledTimes(1);
    expect(messageHandlerActions.setupNodeTimer).toHaveBeenCalledTimes(1);
    expect(messageHandlerActions.getTermAtLogIndex).toHaveBeenCalledWith(20);
    expect(messageHandlerActions.getTermAtLogIndex).toHaveBeenCalledTimes(1);
    expect(messageHandlerActions.commit).toHaveBeenCalledTimes(1);
    expect(
      messageHandlerActions.sendAppendEntriesResponse
    ).toHaveBeenCalledWith(from, true);
    expect(
      messageHandlerActions.sendAppendEntriesResponse
    ).toHaveBeenCalledTimes(1);
    expectNotCalled(
      messageHandlerActions,
      'getCurrentState',
      'becomeFollower',
      'setupNodeTimer',
      'getTermAtLogIndex',
      'commit',
      'sendAppendEntriesResponse'
    );
  });
});

function expectNotCalled<T extends { [K in keyof T]: T[K] }>(
  mock: T,
  ...methods: (keyof T)[]
): void {
  const entries = Object.entries(mock) as [keyof T, T[keyof T]][];
  entries.forEach(([methodName, fn]) => {
    if (!methods.includes(methodName)) {
      try {
        expect(fn).not.toHaveBeenCalled();
      } catch (err) {
        console.error(
          `Method ${String(methodName)} was called when not expected`
        );
        throw err;
      }
    }
  });
}
