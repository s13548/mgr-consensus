import { Log } from './log';
import { throws } from 'node:assert';

describe('log', () => {
  let log: Log<string>;

  beforeEach(() => {
    log = new Log<string>();
  });

  describe('appending entry', () => {
    it('should return correct values for empty log', () => {
      expect(log.getLastLogIndex()).toEqual(0);
      expect(log.getLastLogTerm()).toEqual(0);
      expect(log.getTerm(0)).toEqual(0);
    });

    it('should return correct values for single appended entry', () => {
      log.append('some event 1', 1);

      expect(log.getLastLogIndex()).toEqual(1);
      expect(log.getLastLogTerm()).toEqual(1);
      expect(log.getTerm(0)).toEqual(0);
      expect(log.getTerm(1)).toEqual(1);
      throws(() => log.getEvent(0));
      expect(log.getEvent(1)).toEqual('some event 1');
      expect(log.getEvent(2)).toEqual(null);
    });

    it('should return correct values for multiple appended entries with the same term', () => {
      log.append('some event 1', 1);
      log.append('some event 2', 1);

      expect(log.getLastLogIndex()).toEqual(2);
      expect(log.getLastLogTerm()).toEqual(1);
      expect(log.getTerm(0)).toEqual(0);
      expect(log.getTerm(1)).toEqual(1);
      expect(log.getTerm(2)).toEqual(1);
      throws(() => log.getEvent(0));
      expect(log.getEvent(1)).toEqual('some event 1');
      expect(log.getEvent(2)).toEqual('some event 2');
      expect(log.getEvent(3)).toEqual(null);
    });

    it('should return correct values for multiple appended entries with different terms', () => {
      log.append('some event 1', 1);
      log.append('some event 2', 2);

      expect(log.getLastLogIndex()).toEqual(2);
      expect(log.getLastLogTerm()).toEqual(2);
      expect(log.getTerm(0)).toEqual(0);
      expect(log.getTerm(1)).toEqual(1);
      expect(log.getTerm(2)).toEqual(2);
      throws(() => log.getEvent(0));
      expect(log.getEvent(1)).toEqual('some event 1');
      expect(log.getEvent(2)).toEqual('some event 2');
      expect(log.getEvent(3)).toEqual(null);
    });
  });

  describe('commit and apply', () => {
    it('should return correct values for empty log', () => {
      expect(log.getCommitIndex()).toEqual(0);
      expect(log.getAppliedIndex()).toEqual(0);
    });

    it('should not commit nor mark applied when appending', () => {
      log.append('some event 1', 1);
      log.append('some event 2', 1);
      expect(log.getCommitIndex()).toEqual(0);
      expect(log.getAppliedIndex()).toEqual(0);
    });

    it('should commit appended', () => {
      log.append('some event 1', 1);
      log.commit(1);
      expect(log.getCommitIndex()).toEqual(1);
      expect(log.getAppliedIndex()).toEqual(0);
    });

    it('should not commit not appended', () => {
      log.commit(1);
      expect(log.getCommitIndex()).toEqual(0);
      expect(log.getAppliedIndex()).toEqual(0);
    });
  });
});
