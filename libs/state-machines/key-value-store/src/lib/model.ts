export type KeyValueState = Readonly<Record<string, number>>;

export type KeyValueCommand = KeyValueCommandSet | KeyValueCommandClear;

type KeyValueCommandSet = {
  readonly type: 'set';
  readonly key: string;
  readonly value: number;
};

type KeyValueCommandClear = {
  readonly type: 'clear';
  readonly key: string;
};
