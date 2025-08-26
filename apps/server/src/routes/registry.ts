import { FastifyInstance } from 'fastify';
import { MCPManager } from '../mcp/index.js';
import { q } from '../db.js';


export function registerRegistry(app: FastifyInstance, mcp: MCPManager){
app.get('/registry', async ()=> ({
servers: mcp.listServers(),
tools: mcp.listTools()
}));


app.get('/server-status', async ()=> ({ status: q.listServerStatus.all() }));
}