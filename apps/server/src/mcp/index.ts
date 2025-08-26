import { MCPProcess } from './process.js';


export type ToolRegistryItem = { server: string; name: string; description?: string; inputSchema?: any };


export class MCPManager {
private procs: MCPProcess[] = [];


constructor(config: Array<{name:string;command:string;args?:string[];env?:Record<string,string>;cwd?:string}>){
this.procs = config.map(c=> new MCPProcess(c));
}


startAll(){ this.procs.forEach(p=> p.start()); }
listServers(){ return this.procs.map(p=> ({ name: p.getName(), status: p.getStatus() })); }
listTools(): ToolRegistryItem[]{
return this.procs.flatMap(p=> p.getTools().map(t=> ({ server: p.getName(), ...t })));
}
getProcessByTool(toolName:string){
// toolName is unique per server; we match by exact name
for (const p of this.procs){
if (p.getTools().some(t=> t.name === toolName)) return p;
}
return undefined;
}
}