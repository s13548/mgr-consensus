import {
  ConsensusHandler,
  ConsensusHandlerActions,
  ConsensusHandlerFactory,
} from '@consensus-simulator/core/algorithm-api';
import { RaftMessagePayload } from './raft/payload';
import { RaftConsensusHandler } from './raft';
import { RaftConfig } from './raft-config';

export function createRaft<Event>(
  config: RaftConfig
): ConsensusHandlerFactory<RaftMessagePayload<Event>, Event> {
  return new RaftConsensusHandlerFactoryImpl<Event>(config);
}

class RaftConsensusHandlerFactoryImpl<Event>
  implements ConsensusHandlerFactory<RaftMessagePayload<Event>, Event>
{
  constructor(private readonly config: RaftConfig) {}

  public create(
    actions: ConsensusHandlerActions<RaftMessagePayload<Event>, Event>
  ): ConsensusHandler<RaftMessagePayload<Event>> {
    return new RaftConsensusHandler<Event>(actions, this.config);
  }
}
