'use client';
import { useState } from 'react';
import { TraceItem } from './ChatPane';

const getTraceIcon = (kind: string) => {
  switch (kind) {
    case 'plan':
      return (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
        </svg>
      );
    case 'tool_selected':
      return (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      );
    case 'tool_result':
      return (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      );
    case 'merge':
      return (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
        </svg>
      );
    default:
      return (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
        </svg>
      );
  }
};

const getTraceColor = (kind: string) => {
  switch (kind) {
    case 'plan':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'tool_selected':
      return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    case 'tool_result':
      return 'bg-green-500/20 text-green-400 border-green-500/30';
    case 'merge':
      return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
};

const getTraceTitle = (kind: string, payload: any) => {
  switch (kind) {
    case 'plan':
      return payload.title || 'Planning Strategy';
    case 'tool_selected':
      return `Selected: ${payload.name || payload.tool || 'Unknown Tool'}`;
    case 'tool_result':
      // Check if the tool actually succeeded
      const isSuccess = payload.result?.ok !== false && 
                       (payload.result?.result !== undefined || 
                        payload.result?.rows !== undefined ||
                        payload.result?.email !== undefined);
      return isSuccess ? '✅ Success' : '❌ Failed';
    case 'merge':
      return 'Merging Results';
    default:
      return 'Processing';
  }
};

const getTraceSummary = (kind: string, payload: any) => {
  switch (kind) {
    case 'plan':
      return payload.title || 'Planning next steps...';
    case 'tool_selected':
      const args = payload.arguments || payload.args || {};
      const argStr = Object.keys(args).length > 0 
        ? `with ${Object.keys(args).join(', ')}` 
        : '';
      return `Using ${payload.name || payload.tool} ${argStr}`;
    case 'tool_result':
      // Check if the tool actually succeeded
      const success = payload.result?.ok !== false && 
                     (payload.result?.result !== undefined || 
                      payload.result?.rows !== undefined ||
                      payload.result?.email !== undefined);
      if (success) {
        const duration = payload.durationMs ? ` (${payload.durationMs}ms)` : '';
        return `Tool executed successfully${duration}`;
      }
      return 'Tool execution failed';
    case 'merge':
      return 'Combining results from multiple tools';
    default:
      return 'Processing step';
  }
};

export function TracePane({ events }: { events: TraceItem[] }) {
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  const toggleItem = (index: number) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedItems(newExpanded);
  };

  return (
    <div className="h-full overflow-y-auto">
      {events.length === 0 ? (
        <div className="text-[hsl(var(--giki-light-gray))] text-xs text-center py-8">
          <div className="w-12 h-12 mx-auto mb-3 bg-[hsl(var(--giki-blue)/0.1)] rounded-full flex items-center justify-center">
            <svg className="w-6 h-6 text-[hsl(var(--giki-light-gray))]" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="font-medium text-[hsl(var(--giki-light-blue))] mb-1">Waiting for activity...</div>
          <div className="text-xs text-[hsl(var(--giki-gray))]">Agent trace will appear here</div>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event, index) => {
            const isExpanded = expandedItems.has(index);
            const isLast = index === events.length - 1;
            
            return (
              <div key={index} className="relative animate-fade-in">
                {/* Connection line */}
                {!isLast && (
                  <div className="absolute left-6 top-10 w-0.5 h-8 bg-gradient-to-b from-[hsl(var(--giki-blue)/0.5)] to-[hsl(var(--giki-blue)/0.2)]"></div>
                )}
                
                {/* Event card */}
                <div className={`relative ml-6 bg-white/5 border border-[hsl(var(--giki-blue)/0.2)] rounded-lg p-3 hover:bg-white/10 transition-all duration-200 ${isExpanded ? 'ring-2 ring-[hsl(var(--giki-blue)/0.3)]' : ''}`}>
                  {/* Header */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getTraceColor(event.kind)}`}>
                        {getTraceIcon(event.kind)}
                      </div>
                      <div>
                        <div className="text-white font-medium text-sm">
                          {getTraceTitle(event.kind, event.payload)}
                        </div>
                        <div className="text-[hsl(var(--giki-light-gray))] text-xs">
                          {event.kind.replace('_', ' ')}
                        </div>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => toggleItem(index)}
                      className="text-[hsl(var(--giki-light-gray))] hover:text-[hsl(var(--giki-light-blue))] transition-colors p-1"
                    >
                      <svg 
                        className={`w-4 h-4 transform transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} 
                        fill="currentColor" 
                        viewBox="0 0 20 20"
                      >
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                  
                  {/* Summary */}
                  <div className="text-[hsl(var(--giki-light-gray))] text-xs mb-2">
                    {getTraceSummary(event.kind, event.payload)}
                  </div>
                  
                  {/* Expandable details */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-[hsl(var(--giki-blue)/0.2)] animate-slide-up">
                      <div className="text-[hsl(var(--giki-light-gray))] text-xs mb-2 font-medium">Raw Data:</div>
                      <pre className="text-xs bg-black/20 border border-[hsl(var(--giki-blue)/0.2)] rounded-lg p-2 overflow-auto max-h-32">
                        {JSON.stringify(event.payload, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
