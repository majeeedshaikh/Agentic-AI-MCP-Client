'use client';
import { useEffect, useState } from 'react';
import { API, authHeaders } from '@/lib/api';

export function ToolRegistry() {
  const [data, setData] = useState<any>({ servers: [], tools: [] });
  const [expandedServers, setExpandedServers] = useState<Set<string>>(new Set());

  useEffect(() => { 
    fetch(`${API}/registry`, { headers: { ...authHeaders() } })
      .then(r => r.json())
      .then(setData); 
  }, []);

  const toggleServer = (serverName: string) => {
    const newExpanded = new Set(expandedServers);
    if (newExpanded.has(serverName)) {
      newExpanded.delete(serverName);
    } else {
      newExpanded.add(serverName);
    }
    setExpandedServers(newExpanded);
  };

  const getServerTools = (serverName: string) => {
    return data.tools.filter((tool: any) => tool.server === serverName);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Connected':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'Respawning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-red-500/20 text-red-400 border-red-500/30';
    }
  };

  return (
    <div className="giki-card p-4 text-sm">
      <h3 className="text-sm font-bold text-[hsl(var(--giki-light-blue))] mb-4 flex items-center gap-2">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
        </svg>
        Tool Registry
      </h3>
      
      <div className="space-y-2">
        {data.servers.map((server: any) => {
          const isExpanded = expandedServers.has(server.name);
          const serverTools = getServerTools(server.name);
          
          return (
            <div key={server.name} className={`tool-server ${isExpanded ? 'expanded' : ''} p-2 rounded-lg`}>
              <div 
                className="flex items-center justify-between cursor-pointer hover:bg-[hsl(var(--giki-blue)/0.1)] p-2 rounded-lg transition-all duration-200"
                onClick={() => toggleServer(server.name)}
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white">{server.name}</span>
                  <span className={`giki-badge ${getStatusColor(server.status)}`}>
                    {server.status}
                  </span>
                </div>
                <button className="text-[hsl(var(--giki-light-blue))] hover:text-[hsl(var(--giki-accent))] transition-transform duration-200">
                  <svg 
                    className={`w-4 h-4 transform transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`} 
                    fill="currentColor" 
                    viewBox="0 0 20 20"
                  >
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
              
              {isExpanded && (
                <div className="mt-2 ml-4 animate-slide-up">
                  <div className="border-l-2 border-[hsl(var(--giki-blue)/0.3)] pl-3 space-y-1">
                    {serverTools.length > 0 ? (
                      serverTools.map((tool: any) => (
                        <div key={`${tool.server}:${tool.name}`} className="text-[hsl(var(--giki-light-gray))] text-xs py-1">
                          <span className="font-medium">{tool.name}</span>
                          <span className="text-[hsl(var(--giki-gray))] ml-1">({tool.server})</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-[hsl(var(--giki-gray))] text-xs py-1">No tools available</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {data.servers.length === 0 && (
        <div className="text-[hsl(var(--giki-light-gray))] text-xs text-center py-4">
          No servers connected
        </div>
      )}
    </div>
  );
}
