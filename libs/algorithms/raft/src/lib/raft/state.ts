import { NodeId, SimulatorNodeId } from '@consensus-simulator/network';

export function initialNodeState(): NodeState {
  return {
    currentTerm: 0,
    mode: 'follower',
    votedFor: null,
  };
}

export type NodeState = CommonNodeState &
  (LeaderNodeState | CandidateNodeState | FollowerNodeState);

export type LeaderNodeState = CommonNodeState & {
  readonly mode: 'leader';
  readonly nextIndex: Readonly<Record<SimulatorNodeId, number>>;
  readonly matchIndex: Readonly<Record<SimulatorNodeId, number>>;
};


export type CandidateNodeState = CommonNodeState & {
  readonly mode: 'candidate';
  readonly votes: number;
};

export type FollowerNodeState = CommonNodeState & {
  readonly mode: 'follower';
  readonly votedFor: NodeId | null;
};

export type CommonNodeState = {
  readonly currentTerm: number;
};
