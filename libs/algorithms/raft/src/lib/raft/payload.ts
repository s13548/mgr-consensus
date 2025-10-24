export type RequestVote = {
  readonly type: 'RequestVote';
  readonly term: number;
  readonly lastLogIndex: number;
  readonly lastLogTerm: number;
};

export type RequestVoteResponse = {
  readonly type: 'RequestVoteResponse';
  readonly term: number;
  readonly voteGranted: boolean;
};

export type AppendEntries<Event> = {
  readonly type: 'AppendEntries';
  readonly term: number;
  readonly prevLogIndex: number;
  readonly prevLogTerm: number;
  readonly entries: ReadonlyArray<LogEntry<Event>>;
  readonly leaderCommit: number;
};

export type LogEntry<Event> = {
  readonly term: number;
  readonly event: Event;
};

export type AppendEntriesResponse = {
  readonly type: 'AppendEntriesResponse';
  readonly term: number;
  readonly success: boolean;
};

export type InstallSnapshot = {
  readonly type: 'InstallSnapshot';
  // todo
};

export type InstallSnapshotResponse = {
  readonly type: 'InstallSnapshotResponse';
  // todo
};

export type ClientRequest<Event> = {
  readonly type: 'ClientRequest';
  readonly event: Event;
  readonly requestId: string;
};

export type ClientResponse = {
  readonly type: 'ClientResponse';
  readonly success: boolean;
  readonly requestId: string;
};

export type RaftMessagePayload<Event> =
  | RequestVote
  | RequestVoteResponse
  | AppendEntries<Event>
  | AppendEntriesResponse
  | InstallSnapshot
  | InstallSnapshotResponse
  | ClientRequest<Event>
  | ClientResponse;
