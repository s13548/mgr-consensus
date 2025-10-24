export type ClientMessagePayload<Event> = ClientRequest<Event> | ClientResponse;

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
