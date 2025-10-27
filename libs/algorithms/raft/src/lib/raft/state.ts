import { NodeId, SimulatorNodeId } from '@consensus-simulator/network';
import { ImmutablePartialRecord } from '@consensus-simulator/qol';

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
  readonly nextIndex: ImmutablePartialRecord<SimulatorNodeId, number>;
  readonly matchIndex: ImmutablePartialRecord<SimulatorNodeId, number>;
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
