const nodeIdPrefix = 'node-';
const clientNodeId = 'client';

export type SimulatorNodeId = `${typeof nodeIdPrefix}${number}`;
export type ClientNodeId = typeof clientNodeId;
export type NodeId = SimulatorNodeId | ClientNodeId;

export function createSimulatorNodeId(id: number): SimulatorNodeId {
  return `${nodeIdPrefix}${id}`;
}

export function isSimulatorNodeId(nodeId: NodeId): nodeId is SimulatorNodeId {
  if (!nodeId.startsWith(nodeIdPrefix)) {
    return false;
  }
  return !isNaN(Number(nodeId.slice(nodeIdPrefix.length)));
}

export function isClientNodeId(nodeId: NodeId): nodeId is ClientNodeId {
  return nodeId === clientNodeId;
}
