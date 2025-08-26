import { FastifyInstance } from 'fastify';
import { nanoid } from 'nanoid';
import { q } from '../db.js';

export function registerAuth(app: FastifyInstance) {
  // POST /auth/login
  app.post('/auth/login', async (req, reply) => {
    const body = req.body as any;
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim();

    if (!name || !email) {
      reply.code(400).send({ error: 'name and email required' });
      return;
    }

    // use YOUR existing query name
    const user = q.findUser.get(name, email);
    if (!user) {
      reply.code(401).send({ error: 'invalid credentials' });
      return;
    }

    const token = nanoid();
    console.log('Generated token:', token);
    console.log('Token length:', token.length);
    q.createSession.run(token, user.id);

    // allow browser CORS
    reply.header('Access-Control-Allow-Origin', (req.headers.origin as string) || '*');
    reply.send({ token });
  });
}
