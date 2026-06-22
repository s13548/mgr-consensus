import { ClientMessagePayload } from '@consensus-simulator/core/algorithm-api';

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

export type AppendEntriesResponse = AppendEntriesResponseCommon &
  (AppendEntriesResponseSuccess | AppendEntriesResponseFailure);

type AppendEntriesResponseCommon = {
  readonly type: 'AppendEntriesResponse';
  readonly term: number;
  readonly success: boolean;
};

type AppendEntriesResponseSuccess = AppendEntriesResponseCommon & {
  readonly success: true;
  readonly matchIndex: number; // todo: not in original spec, decide if should be included
};

type AppendEntriesResponseFailure = {
  readonly success: false;
};

export type InstallSnapshot = {
  readonly type: 'InstallSnapshot';
  // todo
};

export type InstallSnapshotResponse = {
  readonly type: 'InstallSnapshotResponse';
  // todo
};

export type RaftMessagePayload<Event> =
  | RequestVote
  | RequestVoteResponse
  | AppendEntries<Event>
  | AppendEntriesResponse
  | InstallSnapshot
  | InstallSnapshotResponse
  | ClientMessagePayload<Event>;
