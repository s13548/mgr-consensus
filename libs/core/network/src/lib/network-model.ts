export type SimulatorNodeId = `node-${number}`;
export type ClientNodeId = 'client';
export type NodeId = SimulatorNodeId | ClientNodeId;

export function createSimulatorNodeId(id: number): SimulatorNodeId {
  return `node-${id}`;
}

export function isSimulatorNodeId(nodeId: NodeId): nodeId is SimulatorNodeId {
  return nodeId.startsWith('node-');
}

export function isClientNodeId(nodeId: NodeId): nodeId is ClientNodeId {
  return nodeId === 'client';
}
