import { NodeId } from '@consensus-simulator/core/network';

export type VisualNode = {
  readonly id: NodeId;
  readonly x: number;
  readonly y: number;
};

export type VisualEdge = {
  readonly from: VisualNode;
  readonly to: VisualNode;
};

export type VisualMessage = {
  readonly id: string;
  readonly x: number;
  readonly y: number;
};
