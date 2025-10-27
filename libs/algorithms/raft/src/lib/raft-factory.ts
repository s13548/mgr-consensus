import {
  ConsensusHandler,
  ConsensusHandlerActions,
  ConsensusHandlerFactory,
} from '@consensus-simulator/algorithm-api';
import { RaftMessagePayload } from './raft/payload';
import { RaftConsensusHandler } from './raft';

export function createRaft<Event>(
  batchSize: number
): ConsensusHandlerFactory<RaftMessagePayload<Event>, Event> {
  return new RaftConsensusHandlerFactoryImpl<Event>(batchSize);
}

class RaftConsensusHandlerFactoryImpl<Event>
  implements ConsensusHandlerFactory<RaftMessagePayload<Event>, Event>
{
  constructor(private readonly batchSize: number) {}

  public create(
    actions: ConsensusHandlerActions<RaftMessagePayload<Event>, Event>
  ): ConsensusHandler<RaftMessagePayload<Event>> {
    return new RaftConsensusHandler<Event>(actions, this.batchSize);
  }
}
