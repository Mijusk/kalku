/** Lo justo de la plataforma de Cloudflare que se usa aquí, para no añadir una dependencia solo por los tipos. */
interface CfWebSocket extends WebSocket {
  accept(): void;
}
declare const WebSocketPair: { new (): { 0: CfWebSocket; 1: CfWebSocket } };
interface ResponseInit {
  webSocket?: CfWebSocket;
}
interface DurableObjectId {
  readonly name?: string;
}
interface DurableObjectNamespace {
  idFromName(name: string): DurableObjectId;
  get(id: DurableObjectId): { fetch(request: Request): Promise<Response> };
  jurisdiction(name: 'eu'): DurableObjectNamespace;
}
