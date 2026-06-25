import { NodeId, SimulatorNodeId } from '@consensus-simulator/core/network';
import { ImmutablePartialRecord } from '@consensus-simulator/core/qol';

export function initialNodeState(): NodeState {
  return {
    currentTerm: 0,
    mode: 'follower',
    votedFor: null,
  };
}

export type NodeStateMode = 'leader' | 'candidate' | 'follower';

export type NodeState = CommonNodeState &
  (LeaderNodeState | CandidateNodeState | FollowerNodeState);

export type LeaderNodeState = CommonNodeState & {
  readonly mode: NodeStateMode & 'leader';
  readonly nextIndex: ImmutablePartialRecord<SimulatorNodeId, number>;
  readonly matchIndex: ImmutablePartialRecord<SimulatorNodeId, number>;
};

export type CandidateNodeState = CommonNodeState & {
  readonly mode: NodeStateMode & 'candidate';
  readonly votes: number;
};

export type FollowerNodeState = CommonNodeState & {
  readonly mode: NodeStateMode & 'follower';
  readonly votedFor: NodeId | null;
};

export type CommonNodeState = {
  readonly currentTerm: number;
  readonly mode: NodeStateMode;
};
