import { FastifyInstance, FastifyRequest } from 'fastify';
import { nanoid } from 'nanoid';
import { q } from '../db.js';
import { sseInit, getAuthToken } from '../sse.js';
import { MCPManager } from '../mcp/index.js';
import { executePlan, makePlan, mergeAnswer } from '../orchestrator.js';

export function registerChats(app: FastifyInstance, mcp: MCPManager) {
  app.get('/chats', async (req) => {
    const sess = (req as any).session;
    return { chats: q.listChats.all(sess.userId) };
  });

  app.post('/chats', async (req) => {
    const sess = (req as any).session;
    console.log('Chat creation - session:', sess);
    if (!sess || !sess.userId) {
      console.log('No session or userId, returning 400');
      return { error: 'No valid session' };
    }
    const id = nanoid();
    console.log('Creating chat with ID:', id, 'for user:', sess.userId);
    q.createChat.run(id, sess.userId);
    return { id };
  });

  app.delete('/chats/:id', async (req) => {
    const id = (req.params as any).id;
    q.deleteChat.run(id);
    return { ok: true };
  });

  app.get('/chats/:id/messages', async (req) => {
    const id = (req.params as any).id;
    return { messages: q.listMessages.all(id) };
  });

  // === SSE stream (EventSource-friendly auth + CORS) ===
  app.get('/chats/:id/stream', async (req: FastifyRequest, reply) => {
    const id = (req.params as any).id;
    const qtext = (req.query as any).q || '';

    // Accept token from header OR from ?token= (EventSource can’t send headers)
    const token = getAuthToken(req); // <-- available if you want to validate
    const sess = (req as any).session; // may be undefined for EventSource

    // Initialize SSE (sets CORS, keepalive ping, and cleanup on disconnect)
    const emit = sseInit(req, reply);

    // Persist the user message
    const msgId = nanoid();
    q.insertMessage.run(msgId, id, 'user', qtext);

    try {
      const tools = mcp.listTools();

      // Plan → Execute → Merge, while streaming trace events
      const plan = await makePlan(qtext, tools, (e, p) => emit(e, p));
      const results = await executePlan(plan, mcp, id, (e, p) => emit(e, p));
      const final = await mergeAnswer(qtext, results, (e, p) => emit(e, p));

      // Persist assistant final and send it to client
      const aId = nanoid();
      q.insertMessage.run(aId, id, 'assistant', final);
      emit('final', { text: final });
    } catch (e: any) {
      emit('final', { text: 'Sorry, an error occurred: ' + (e?.message || String(e)) });
    }
  });
}
