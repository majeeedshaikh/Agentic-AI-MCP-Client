import { spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';

import { FramedJsonRpc } from './protocol.js';
import { q } from '../db.js';

let nextId = 1; const rid = () => nextId++;

type ToolDef = { name: string; description?: string; inputSchema?: any };

type ServerCfg = { name: string; command: string; args?: string[]; env?: Record<string,string>; cwd?: string };

type Pending = { resolve: (v:any)=>void; reject:(e:any)=>void };

export class MCPProcess {
  private proc?: ChildProcessWithoutNullStreams;
  private rpc?: FramedJsonRpc;
  private pending = new Map<number, Pending>();
  private tools: ToolDef[] = [];
  private status: 'Disconnected' | 'Respawning' | 'Connected' = 'Disconnected';
  private backoff = 250;

  constructor(private cfg: ServerCfg) {}

  getName(){ return this.cfg.name; }
  getTools(){ return this.tools; }
  getStatus(){ return this.status; }

  start(){ this.spawn(); }
  stop(){ this.proc?.kill('SIGTERM'); }

  private spawn(){
    this.status = 'Respawning';
    q.upsertServerStatus.run(this.cfg.name, this.status, null, null);
    this.proc = spawn(this.cfg.command, this.cfg.args ?? [], {
      env: { ...process.env, ...(this.cfg.env||{}) },
      cwd: this.cfg.cwd,
      stdio: ['pipe','pipe','pipe']
    });

    this.rpc = new FramedJsonRpc((buf)=> this.proc!.stdin.write(buf));
    this.proc.stdout.on('data', (d)=> this.rpc!.feed(d));
    this.proc.stderr.on('data', (d)=> process.stderr.write(`[${this.cfg.name}] ${d}`));

    this.rpc.on('message', (msg:any)=> this.onMessage(msg));
    this.rpc.on('error', (e)=> console.error('RPC error', e));

    this.proc.on('exit', ()=> this.onExit());

    // Initialize → list tools
    this.initialize().catch(()=>{});
  }

  private onExit(){
    this.status = 'Disconnected';
    q.upsertServerStatus.run(this.cfg.name, this.status, null, null);
    setTimeout(()=> this.spawn(), this.backoff);
    this.backoff = Math.min(this.backoff*2, 5000);
  }

  private onMessage(msg:any){
    if (msg.id && (msg.result || msg.error)){
      const p = this.pending.get(msg.id);
      if (p){
        this.pending.delete(msg.id);
        msg.error ? p.reject(msg.error) : p.resolve(msg.result);
      }
    }
  }

  private request(method:string, params:any){
    const id = rid();
    const p = new Promise((resolve,reject)=> this.pending.set(id,{resolve,reject}));
    this.rpc!.send({ jsonrpc:'2.0', id, method, params });
    return p;
  }

  private async initialize(){
    try {
      await this.request('initialize', {
        protocolVersion: '2024-11-05',
        capabilities: { tools: { listChanged: true } },
        clientInfo: { name: 'mcp-client-v1', version: '0.1.0' }
      });
      const res:any = await this.request('tools/listTools', {});
      this.tools = (res.tools || []).map((t:any)=> ({ name: t.name, description: t.description, inputSchema: t.inputSchema }));
      this.status = 'Connected';
      this.backoff = 250;
      q.upsertServerStatus.run(this.cfg.name, this.status, new Date().toISOString(), this.proc?.pid ?? null);
    } catch(e){
      console.error('initialize/listTools failed', e);
      this.proc?.kill('SIGKILL');
    }
  }

  async callTool(name:string, args:any, timeoutMs=15000){
    const start = Date.now();
    
    // Increase timeout for GIKI Chatbot tools
    const actualTimeout = (name === 'ask_giki' || name === 'rebuild_index') ? 60000 : timeoutMs;
    
    const res = await Promise.race([
      this.request('tools/callTool', { name, arguments: args }),
      new Promise((_,rej)=> setTimeout(()=> rej(new Error('timeout')), actualTimeout))
    ]);
    const duration = Date.now() - start;
    return { res, duration };
  }
}
