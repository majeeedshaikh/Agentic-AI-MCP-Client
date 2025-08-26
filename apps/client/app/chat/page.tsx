'use client';
import { useEffect, useRef, useState } from 'react';
import { API, authHeaders } from '@/lib/api';
import { TracePane } from '../../components/TracePane';
import UploadButton from '../../components/UploadButton';

type Trace = { kind: 'plan'|'tool_selected'|'tool_result'|'merge', payload: any };

export default function ChatPage() {
  const [chatId, setChatId] = useState('');
  const [input, setInput] = useState('');
  const [msgs, setMsgs] = useState<{role:'user'|'assistant',content:string}[]>([]);
  const [trace, setTrace] = useState<Trace[]>([]);
  const [inputRows, setInputRows] = useState(1);
  const [isThinking, setIsThinking] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  function logout() {
    localStorage.clear();
    window.location.href = '/login';
  }

  useEffect(() => {
    console.log('Creating new chat...');
    console.log('API URL:', API);
    const headers = { ...authHeaders() };
    console.log('Request headers:', headers);
    
    fetch(`${API}/chats`, {
      method: 'POST',
      headers
    }).then(async r => {
      console.log('Chat creation response status:', r.status);
      const text = await r.text();
      console.log('Response text:', text);
      try {
        const j = JSON.parse(text);
        console.log('Chat created with ID:', j.id);
        setChatId(j.id);
      } catch (e) {
        console.error('Failed to parse JSON:', e);
        console.log('Raw response:', text);
      }
    }).catch(err => {
      console.error('Error creating chat:', err);
    });
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, isThinking]);

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      const scrollHeight = inputRef.current.scrollHeight;
      const newRows = Math.min(Math.max(1, Math.ceil(scrollHeight / 24)), 6); // Max 6 rows
      setInputRows(newRows);
      inputRef.current.style.height = `${scrollHeight}px`;
    }
  }, [input]);

  async function send(){
    console.log('Send function called');
    const text = input.trim();
    if (!text || !chatId) {
      console.log('Early return - text:', text, 'chatId:', chatId);
      return;
    }
    console.log('Sending message:', text, 'to chat:', chatId);
    setMsgs(m => [...m, { role:'user', content:text }]);
    setInput('');
    setInputRows(1);
    setIsThinking(true);

    const buf: Trace[] = [];
    const token = localStorage.getItem('token') || '';
    console.log('Token:', token ? 'present' : 'missing');
    
    const streamUrl = `${API}/chats/${chatId}/stream?q=${encodeURIComponent(text)}&token=${encodeURIComponent(token)}`;
    console.log('Stream URL:', streamUrl);
    
    const es = new EventSource(streamUrl);

    es.addEventListener('open', () => {
      console.log('EventSource opened');
    });

    es.addEventListener('error', (e) => {
      console.error('EventSource error:', e);
      setIsThinking(false);
    });

    es.addEventListener('trace', (e:any) => {
      console.log('Trace event received:', e.data);
      const j = JSON.parse((e as MessageEvent).data);
      buf.push(j); setTrace([...buf]);
    });
    es.addEventListener('final', (e:any) => {
      console.log('Final event received:', e.data);
      const j = JSON.parse((e as MessageEvent).data);
      setMsgs(m => [...m, { role:'assistant', content:j.text }]);
      setIsThinking(false);
      es.close();
    });
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="grid gap-4 grid-cols-[300px_minmax(0,1fr)_420px] h-full max-h-screen">
      {/* Left — Tool Registry */}
      <aside className="giki-card p-4 overflow-auto">
        <div className="text-sm font-bold text-[hsl(var(--giki-light-blue))] mb-3 flex items-center gap-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
          Tool Registry
        </div>
        <Registry />
      </aside>

      {/* Center — Chat */}
      <section className="flex flex-col gap-4 h-full max-h-screen">
        {/* Chat Messages Area - Fixed height, scrollable */}
        <div 
          ref={listRef} 
          className="giki-card p-4 overflow-y-auto"
          style={{ 
            height: 'calc(100vh - 200px)',
            maxHeight: 'calc(100vh - 200px)',
            minHeight: '400px'
          }}
        >
          {msgs.length === 0 && !isThinking && (
            <div className="text-sm text-[hsl(var(--giki-light-gray))] text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 bg-[hsl(var(--giki-blue)/0.1)] rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-[hsl(var(--giki-light-gray))]" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="font-medium text-[hsl(var(--giki-light-blue))] mb-2">Welcome to GIKI Assistant!</div>
              <div className="text-xs text-[hsl(var(--giki-gray))]">
                Try: <code className="bg-[hsl(var(--giki-blue)/0.1)] px-2 py-1 rounded">Create a folder demo-ext; GET https://example.com; compute (10^2)/5; merge.</code>
              </div>
            </div>
          )}
          
          <div className="space-y-4">
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role==='user' ? 'justify-end' : 'justify-start'} chat-message`}>
                <div className={`${m.role==='user'
                    ? 'bg-gradient-to-r from-[hsl(var(--giki-blue))] to-[hsl(var(--giki-accent))] text-white'
                    : 'bg-white/10 text-white border border-[hsl(var(--giki-blue)/0.2)]'
                  } px-4 py-3 rounded-2xl max-w-[75%] shadow-lg`}>
                  <div className="whitespace-pre-wrap">{m.content}</div>
                </div>
              </div>
            ))}
            
            {/* Thinking/Planning Animation */}
            {isThinking && (
              <div className="flex justify-start chat-message">
                <div className="bg-white/10 text-white border border-[hsl(var(--giki-blue)/0.2)] px-4 py-3 rounded-2xl max-w-[75%] shadow-lg">
                  <div className="flex items-center gap-2">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-[hsl(var(--giki-blue))] rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-[hsl(var(--giki-blue))] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-[hsl(var(--giki-blue))] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                    <span className="text-[hsl(var(--giki-light-blue))] text-sm font-medium">Thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Input Area - Fixed at bottom */}
        <div className="giki-card p-3 flex-shrink-0">
          <div className="flex items-end gap-2">
            <UploadButton onUpload={(fileUrl, fileName, fileType) => setInput(v => `${v}\n[Uploaded ${fileType}: ${fileName}](${fileUrl})`)} disabled={isThinking} />
            
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                className="giki-input w-full resize-none"
                placeholder="Ask me anything..."
                value={input}
                onChange={(e)=>setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                rows={inputRows}
                disabled={isThinking}
                style={{ 
                  minHeight: '44px',
                  maxHeight: '144px', // 6 rows * 24px
                  overflowY: 'auto'
                }}
              />
            </div>
            
            <button
              onClick={send}
              disabled={!input.trim() || !chatId || isThinking}
              className="giki-btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* Right — Agent Trace - Fixed height, scrollable */}
      <aside className="giki-card p-4 overflow-y-auto" style={{ 
        height: 'calc(100vh - 120px)',
        maxHeight: 'calc(100vh - 120px)'
      }}>
        <div className="text-sm font-bold text-[hsl(var(--giki-light-blue))] mb-3 flex items-center gap-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
          Agent Trace
        </div>
        <TracePane events={trace} />
      </aside>
    </div>
  );
}

function Registry(){
  const [data, setData] = useState<{servers:any[], tools:any[]}>({ servers:[], tools:[] });
  const [expandedServers, setExpandedServers] = useState<Set<string>>(new Set());

  useEffect(()=>{ 
    fetch(`${API}/registry`, { headers: { ...authHeaders() } })
      .then(r=>r.json())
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
    <div className="space-y-4 text-sm">
      <div className="space-y-1">
        {data.servers.map((server:any)=>{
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
    </div>
  );
}


