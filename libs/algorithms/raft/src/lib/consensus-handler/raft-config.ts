export type RaftConfig = {
  readonly batchSize: number;
  readonly followerTimeout: Range;
  readonly leaderHeartbeatInterval: number;
};

export type Range = {
  readonly min: number;
  readonly max: number;
};
