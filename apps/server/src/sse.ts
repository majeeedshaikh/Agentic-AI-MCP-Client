import { FastifyReply, FastifyRequest } from 'fastify';

/** Read token from Authorization header OR `?token=` query (EventSource can't send headers). */
export function getAuthToken(req: FastifyRequest) {
  const auth = (req.headers.authorization || '').trim();
  const headerToken = auth.startsWith('Bearer ') ? auth.slice(7) : auth;
  const q = (req.query as any) || {};
  return headerToken || q.token || '';
}

/** Initialize SSE. Adds CORS, keepalive ping, and cleans up on disconnect. */
export function sseInit(req: FastifyRequest, reply: FastifyReply) {
  const origin = (req.headers.origin as string) || '*';

  reply.raw.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': origin,
  });

  const emit = (event: string, data?: any) => {
    reply.raw.write(`event: ${event}\n`);
    if (data !== undefined) reply.raw.write(`data: ${JSON.stringify(data)}\n`);
    reply.raw.write('\n');
  };

  // keep the connection warm
  const iv = setInterval(() => emit('ping', Date.now()), 15000);

  // clean up on client disconnect
  req.raw.on('close', () => {
    clearInterval(iv);
    try { reply.raw.end(); } catch {}
  });

  emit('ready');
  return emit;
}
