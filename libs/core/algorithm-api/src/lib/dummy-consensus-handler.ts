import {
  ConsensusHandler,
  ConsensusHandlerActions,
  ConsensusHandlerFactory,
} from '@consensus-simulator/core/algorithm-api';
import { NodeId } from '@consensus-simulator/core/network';

export function createDummyConsensusHandler<Event>(): ConsensusHandlerFactory<
  DummyPayload,
  Event
> {
  return new DummyConsensusHandlerFactory<Event>();
}

class DummyConsensusHandlerFactory<Event>
  implements ConsensusHandlerFactory<DummyPayload, Event>
{
  public create(
    actions: ConsensusHandlerActions<DummyPayload, Event>
  ): ConsensusHandler<DummyPayload> {
    return new DummyConsensusHandler(actions);
  }
}

class DummyConsensusHandler<Event> implements ConsensusHandler<DummyPayload> {
  constructor(
    private readonly actions: ConsensusHandlerActions<DummyPayload, Event>
  ) {}

  public onMessage(from: NodeId, payload: DummyPayload): void {
    this.actions.log('dummy handle', from, payload);
  }
}

export type DummyPayload = { type: 'dummy' };
