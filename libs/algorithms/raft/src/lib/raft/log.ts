interface ActualLogEntry<Event> {
  readonly term: number;
  readonly event: Event;
}

type LogEntry<Event> = ActualLogEntry<Event> | null;

export class Log<Event> {
  private readonly entries: LogEntry<Event>[] = [];
  private beforeEntries: BeforeEntries = {
    index: 0,
    term: 0,
  };
  private commitIndex = 0;
  private appliedIndex = 0;

  public getLastLogIndex(): number {
    return this.beforeEntries.index + this.entries.length;
  }

  public getLastLogTerm(): number {
    return (
      this.entries[this.entries.length - 1]?.term ?? this.beforeEntries.term
    );
  }

  public getTerm(index: number): number | null {
    throwIfValueInvalid(index, 'index');
    if (index > this.beforeEntries.index) {
      const entryIdx = index - this.beforeEntries.index - 1;
      return this.entries[entryIdx]?.term ?? null;
    } else if (index === this.beforeEntries.index) {
      return this.beforeEntries.term;
    } else {
      throw new Error(`Index ${index} is out of range`);
    }
  }

  public getEvent(index: number): Event | null {
    throwIfValueInvalid(index, 'index');
    if (index > this.beforeEntries.index) {
      const entryIdx = index - this.beforeEntries.index - 1;
      return this.entries[entryIdx]?.event ?? null;
    } else {
      throw new Error(`Index ${index} is out of range`);
    }
  }

  public getCommitIndex(): number {
    return this.commitIndex;
  }

  public getAppliedIndex(): number {
    return this.appliedIndex;
  }

  public append(event: Event, term: number): void {
    throwIfValueInvalid(term, 'term');
    this.entries.push({ event, term });
  }

  public deleteLastEntry(): void {
    if (this.getLastLogIndex() <= this.getCommitIndex()) {
      throw new Error('Cannot delete last entry - already committed');
    }
    if (this.entries.length === 0) {
      throw new Error('Cannot delete last entry - log is empty');
    }
    this.entries.pop();
  }

  public commit(newCommitIndex: number): boolean {
    throwIfValueInvalid(newCommitIndex, 'index');
    const oldCommitIndex = this.commitIndex;
    if (newCommitIndex < oldCommitIndex) {
      throw new Error(
        `Cannot commit - invalid commit index [newCommitIndex(${newCommitIndex}) < oldCommitIndex(${oldCommitIndex})]`
      );
    } else if (newCommitIndex === oldCommitIndex) {
      return false;
    } else {
      this.commitIndex = newCommitIndex;
      return true;
    }
  }
}

type BeforeEntries = {
  readonly term: number;
  readonly index: number;
};

function throwIfValueInvalid(value: number, valueName: 'index' | 'term'): void {
  if (!Number.isInteger(value)) {
    throw new Error(`Value of "${valueName}" must be an integer, was ${value}`);
  }
  if (value < 0) {
    throw new Error(`Value of "${valueName}" must be a non-negative number, was ${value}`);
  }
}
