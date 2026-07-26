import React, { useState, useEffect, useRef } from 'react';
import { 
  useListAnthropicConversations, 
  useCreateAnthropicConversation, 
  useGetAnthropicConversation, 
  useDeleteAnthropicConversation,
  useCalculatePhysics,
  getListAnthropicConversationsQueryKey,
  getGetAnthropicConversationQueryKey
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { SpacetimeCanvas } from '@/components/visualizer/SpacetimeCanvas';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Trash2, MessageSquare, Send, Plus, Loader2, BrainCircuit } from 'lucide-react';
import { toast } from 'sonner';

export default function AgentPage() {
  const queryClient = useQueryClient();
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedContent, setStreamedContent] = useState('');
  
  // Physics Context state for the mini visualizer and agent
  const [physicsParams] = useState({
    mass: 10,
    spin: 0.9,
    observerRadius: 15,
    metricType: 'kerr'
  });
  
  const calculatePhysics = useCalculatePhysics();
  
  useEffect(() => {
    calculatePhysics.mutate({ data: physicsParams });
  }, []);

  const { data: conversations } = useListAnthropicConversations();
  const createConv = useCreateAnthropicConversation();
  const deleteConv = useDeleteAnthropicConversation();
  
  const { data: activeConv } = useGetAnthropicConversation(activeConversationId!, {
    query: {
      enabled: !!activeConversationId,
      queryKey: getGetAnthropicConversationQueryKey(activeConversationId!)
    }
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConv, streamedContent]);

  // Select latest conv by default
  useEffect(() => {
    if (!activeConversationId && conversations && conversations.length > 0) {
      setActiveConversationId(conversations[0].id);
    }
  }, [conversations, activeConversationId]);

  const handleNewConversation = () => {
    createConv.mutate({ data: { title: "New Analysis" } }, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: getListAnthropicConversationsQueryKey() });
        setActiveConversationId(res.id);
      }
    });
  };

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteConv.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAnthropicConversationsQueryKey() });
        if (activeConversationId === id) {
          setActiveConversationId(null);
        }
      }
    });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeConversationId || isStreaming) return;

    const userMessage = input.trim();
    setInput('');
    setIsStreaming(true);
    setStreamedContent('');

    // Optimistically update UI would be nice, but since we rely on the DB, we just wait for stream to finish then refetch
    // Wait, we need to show user message immediately. We can just refetch after stream ends, and rely on streamedContent for the AI reply.
    // For now, we will just let the user message appear after refetch, or we can manually patch cache. 
    // It's easier to patch the cache.
    queryClient.setQueryData(getGetAnthropicConversationQueryKey(activeConversationId), (old: any) => {
      if (!old) return old;
      return {
        ...old,
        messages: [...old.messages, { id: Date.now(), role: 'user', content: userMessage, createdAt: new Date().toISOString() }]
      };
    });

    try {
      const BASE_URL = import.meta.env.BASE_URL;
      const response = await fetch(`${BASE_URL}api/anthropic/conversations/${activeConversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content: userMessage, 
          physicsContext: JSON.stringify(physicsParams) 
        }),
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let finalContent = '';

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.content) {
                  finalContent += data.content;
                  setStreamedContent(finalContent);
                }
              } catch (e) {
                // ignore parse error for chunks
              }
            }
          }
        }
      }

      // Done streaming, refetch to get persisted messages
      queryClient.invalidateQueries({ queryKey: getGetAnthropicConversationQueryKey(activeConversationId) });
    } catch (err) {
      toast.error("Comm link failure. Please retry.");
    } finally {
      setIsStreaming(false);
      setStreamedContent('');
    }
  };

  return (
    <div className="flex-1 h-full flex bg-background overflow-hidden font-sans">
      
      {/* Left Sidebar: Visualizer + History */}
      <div className="w-80 border-r border-border bg-card/30 flex flex-col shrink-0">
        <div className="p-4 border-b border-border bg-card/50">
          <h1 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <BrainCircuit className="text-primary" size={18} />
            AI_ASSISTANT
          </h1>
          <p className="text-xs text-muted-foreground font-mono mt-1">EXPERT SYSTEM // GR TENSORS</p>
        </div>
        
        {/* Mini Vis */}
        <div className="p-4 border-b border-border">
          <div className="aspect-square relative rounded border border-border/50 overflow-hidden bg-black shadow-[0_0_20px_rgba(0,0,0,0.5)]">
            <SpacetimeCanvas 
              mass={physicsParams.mass}
              spin={physicsParams.spin}
              observerRadius={physicsParams.observerRadius}
              metricType={physicsParams.metricType}
              result={calculatePhysics.data}
            />
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground font-mono">
            CONTEXT_MODE: ACTIVE <br/>
            METRIC: {physicsParams.metricType.toUpperCase()} | a: {physicsParams.spin}
          </div>
        </div>

        {/* History */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold font-mono text-muted-foreground uppercase tracking-widest">SESSIONS</span>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={handleNewConversation}>
              <Plus size={14} />
            </Button>
          </div>
          {conversations?.map(conv => (
            <div 
              key={conv.id} 
              onClick={() => setActiveConversationId(conv.id)}
              className={`group flex items-center justify-between p-2 rounded cursor-pointer transition-colors border ${
                activeConversationId === conv.id 
                  ? 'bg-primary/10 border-primary/30 text-primary' 
                  : 'bg-card border-transparent hover:bg-card/80 text-foreground'
              }`}
            >
              <div className="flex items-center gap-2 truncate text-sm font-mono">
                <MessageSquare size={14} className={activeConversationId === conv.id ? 'text-primary' : 'text-muted-foreground'} />
                <span className="truncate">{conv.title}</span>
              </div>
              <Button 
                size="icon" 
                variant="ghost" 
                className="h-6 w-6 opacity-0 group-hover:opacity-100 hover:text-destructive hover:bg-destructive/10" 
                onClick={(e) => handleDelete(conv.id, e)}
              >
                <Trash2 size={12} />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Right Area: Chat */}
      <div className="flex-1 flex flex-col relative bg-[radial-gradient(ellipse_at_center,rgba(0,10,30,0.5)_0%,rgba(0,0,0,0)_100%)]">
        {activeConversationId && activeConv ? (
          <>
            <div className="flex-1 overflow-y-auto p-6 space-y-6" ref={scrollRef}>
              {activeConv.messages.length === 0 && !isStreaming && (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-4">
                  <div className="w-16 h-16 rounded-full border border-primary/30 flex items-center justify-center bg-primary/5 text-primary">
                    <BrainCircuit size={32} />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-mono text-primary font-bold tracking-widest">SYSTEM ONLINE</h3>
                    <p className="text-sm text-muted-foreground font-mono">
                      Query the expert system regarding tensor fields, Christoffel symbols, geodesics, or the current spacetime geometry.
                    </p>
                  </div>
                </div>
              )}
              
              {activeConv.messages.map((msg, idx) => (
                <div key={msg.id || idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-lg p-4 font-mono text-sm leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-primary/20 border border-primary/30 text-primary-foreground' 
                      : 'bg-card border border-border text-foreground shadow-md'
                  }`}>
                    <div className="text-[10px] opacity-50 mb-2 uppercase tracking-widest flex items-center gap-2">
                      {msg.role === 'user' ? 'RESEARCHER' : 'EXPERT_SYSTEM'}
                    </div>
                    {/* Render plain text, maybe preserve newlines */}
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                </div>
              ))}

              {isStreaming && streamedContent && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-lg p-4 font-mono text-sm leading-relaxed bg-card border border-border text-foreground shadow-md">
                    <div className="text-[10px] opacity-50 mb-2 uppercase tracking-widest flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                      EXPERT_SYSTEM // RECEIVING...
                    </div>
                    <div className="whitespace-pre-wrap">{streamedContent}</div>
                  </div>
                </div>
              )}
              {isStreaming && !streamedContent && (
                 <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-lg p-4 bg-card border border-border text-primary flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    <span className="font-mono text-xs">PROCESSING TENSORS...</span>
                  </div>
                 </div>
              )}
            </div>
            
            <div className="p-4 border-t border-border bg-background">
              <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto relative flex items-center">
                <Input 
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Query system parameters or GR theory..."
                  className="w-full bg-card border-border font-mono pr-12 h-12"
                  disabled={isStreaming}
                />
                <Button 
                  type="submit" 
                  size="icon" 
                  disabled={isStreaming || !input.trim()}
                  className="absolute right-1 top-1 h-10 w-10 bg-primary/20 hover:bg-primary text-primary hover:text-primary-foreground transition-colors"
                >
                  <Send size={16} />
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center space-y-4">
              <BrainCircuit className="mx-auto text-muted-foreground" size={48} />
              <p className="font-mono text-muted-foreground">SELECT OR INITIALIZE A COMM LINK</p>
              <Button onClick={handleNewConversation} variant="outline" className="font-mono text-xs uppercase">
                INIT LINK
              </Button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
