import Fastify, { /* add these types */ FastifyRequest, FastifyReply } from 'fastify';


import cors from '@fastify/cors'; 
import { registerAuth } from './routes/auth.js';
import uploadRoutes from './routes/upload.js';
import { registerChats } from './routes/chats.js';
import { registerRegistry } from './routes/registry.js';
import { MCPManager } from './mcp/index.js';
import { q } from './db.js';


const app = Fastify({ logger: false });
// --- CORS (manual, no plugin) ---
app.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
  const origin = (req.headers.origin as string) || '*';
  reply.header('Access-Control-Allow-Origin', origin);
  reply.header('Vary', 'Origin');
});

app.options('/*', async (req: FastifyRequest, reply: FastifyReply) => {
  const origin = (req.headers.origin as string) || '*';
  reply
    .header('Access-Control-Allow-Origin', origin)
    .header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    .header('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS')
    .status(204)
    .send();
});
// --- end CORS block ---

// Session check (skip OPTIONS + /auth/login)
app.addHook('preHandler', async (req: FastifyRequest, reply: FastifyReply) => {
  console.log('PreHandler - Method:', req.method, 'URL:', req.url);
  
  if (req.method === 'OPTIONS' || req.url.startsWith('/auth/login')) return;

  const auth = (req.headers.authorization || '').trim();
  const headerToken = auth.startsWith('Bearer ') ? auth.slice(7) : auth;
  const qToken = (req.query as any)?.token || '';
  const token = headerToken || qToken;
  console.log('Auth check - URL:', req.url, 'Token:', token ? token.substring(0, 10) + '...' : 'missing');
  
  if (!token) return reply.code(401).send({ error: 'missing token' });

  const sess = q.getSession.get(token);
  console.log('Session lookup result:', sess ? `user_id: ${sess.user_id}` : 'not found');
  if (!sess) return reply.code(401).send({ error: 'invalid token' });
  (req as any).session = { token, userId: sess.user_id };
});

registerAuth(app);


import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const servers = JSON.parse(readFileSync(join(__dirname, '../mcp-servers.json'), 'utf8'));
console.log('MCP_SERVERS config:', servers);
console.log('Server count:', servers.length);
const mcp = new MCPManager(servers);
mcp.startAll();


app.register(uploadRoutes);
registerRegistry(app, mcp);
registerChats(app, mcp);


const port = Number(process.env.PORT || 7070);
app.listen({ port, host: '0.0.0.0' }).then(()=> console.log('Server on', port));