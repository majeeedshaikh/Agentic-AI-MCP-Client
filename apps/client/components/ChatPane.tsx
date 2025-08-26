'use client';
import { useEffect, useState, useRef } from 'react';
import { API, authHeaders } from '@/lib/api';
import UploadButton from './UploadButton';
import { TracePane } from './TracePane';
import { ToolRegistry } from './ToolRegistry';

export type TraceItem = { kind: 'plan'|'tool_selected'|'tool_result'|'merge'; payload: any };

export default function ChatPane() {
  const [chatId, setChatId] = useState<string>('');
  const [input, setInput] = useState('');
  const [inputRows, setInputRows] = useState(1);
  const [events, setEvents] = useState<TraceItem[]>([]);
  const [messages, setMessages] = useState<{ role: 'user'|'assistant', content: string }[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetch(`${API}/chats`, { method: 'POST', headers: { 'Content-Type':'application/json', ...authHeaders() } })
      .then(r => r.json()).then(j => setChatId(j.id));
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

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

  async function send() {
    if (!chatId || !input.trim()) return;
    const text = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    const buf: TraceItem[] = [];
    setEvents([...buf]);

    const es = new EventSource(`${API}/chats/${chatId}/stream?q=${encodeURIComponent(text)}`);
    es.addEventListener('trace', (e: any) => {
      const j = JSON.parse((e as MessageEvent).data);
      buf.push(j);
      setEvents([...buf]);
    });
    es.addEventListener('final', (e: any) => {
      const j = JSON.parse((e as MessageEvent).data);
      setMessages(prev => [...prev, { role: 'assistant', content: j.text }]);
      es.close();
    });
    setInput('');
    setInputRows(1);
  }

  function onUploaded(fileUrl: string, fileName: string, fileType: string) { 
    setInput(prev => `${prev}\n[Uploaded ${fileType}: ${fileName}](${fileUrl})`); 
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="container-app gap-4 p-4">
      {/* Left */}
      <div className="space-y-4">
        <div className="giki-card p-4">
          <div className="text-sm font-bold text-[hsl(var(--giki-gold))] mb-2">Chats</div>
          <div className="text-xs text-[hsl(var(--giki-gold)/0.6)]">New chat created automatically</div>
        </div>
        <ToolRegistry />
      </div>

      {/* Center */}
      <div className="flex flex-col gap-4 h-full">
        <div 
          ref={listRef}
          className="giki-card flex-1 overflow-y-auto p-4"
          style={{ height: 'calc(100vh - 200px)' }}
        >
          {messages.length === 0 && (
            <div className="text-[hsl(var(--giki-gold)/0.6)] text-sm text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 bg-[hsl(var(--giki-gold)/0.1)] rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-[hsl(var(--giki-gold)/0.6)]" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="font-medium text-[hsl(var(--giki-gold))] mb-2">Welcome to GIKI Assistant!</div>
              <div className="text-xs text-[hsl(var(--giki-gold)/0.4)]">
                Ask me to run tools, e.g. "Create a folder demo-ext; GET https://example.com; compute (10^2)/5; merge."
              </div>
            </div>
          )}
          
          <div className="space-y-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role==='user' ? 'justify-end' : 'justify-start'} chat-message`}>
                <div className={`${m.role==='user'
                    ? 'bg-gradient-to-r from-[hsl(var(--giki-gold))] to-[hsl(var(--giki-gold-dark))] text-black'
                    : 'bg-white/10 text-white border border-[hsl(var(--giki-gold)/0.2)]'
                  } px-4 py-3 rounded-2xl max-w-[75%] shadow-lg`}>
                  <div className="whitespace-pre-wrap">{m.content}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="giki-card p-3 flex-shrink-0">
          <div className="flex items-end gap-2">
            <UploadButton onUpload={onUploaded} disabled={!chatId} />
            
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                className="giki-input w-full resize-none"
                placeholder="Ask me anything..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                rows={inputRows}
                style={{ 
                  minHeight: '44px',
                  maxHeight: '144px', // 6 rows * 24px
                  overflowY: 'auto'
                }}
              />
            </div>
            
            <button 
              onClick={send} 
              disabled={!input.trim() || !chatId}
              className="giki-btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Right */}
      <div className="giki-card p-4 overflow-y-auto" style={{ height: 'calc(100vh - 120px)' }}>
        <div className="text-sm font-bold text-[hsl(var(--giki-gold))] mb-4 flex items-center gap-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
          Agent Trace
        </div>
        <TracePane events={events} />
      </div>
    </div>
  );
}
