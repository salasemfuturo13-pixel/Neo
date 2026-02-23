import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ChatSidebar from "@/components/ChatSidebar";
import ChatHeader from "@/components/ChatHeader";
import ChatMessage from "@/components/ChatMessage";
import ChatInput from "@/components/ChatInput";
import WelcomeScreen from "@/components/WelcomeScreen";
import NeoLogo from "@/components/NeoLogo";
import { useAuth } from "@/hooks/useAuth";
import { useConversations, Message } from "@/hooks/useConversations";
import { useChat } from "@/hooks/useChat";
import { useIsMobile } from "@/hooks/use-mobile";
import { toast } from "sonner";

interface MessageWithVariants extends Message {
  variants?: { id: string; content: string }[];
  currentVariantIndex?: number;
}

const Index = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { user, loading: authLoading } = useAuth();
  const { 
    conversations, 
    createConversation, 
    deleteConversation,
    updateConversationTitle,
    getMessages, 
    saveMessage,
  } = useConversations();
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageWithVariants[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { streamChat, isStreaming, error } = useChat();
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  // Set sidebar default based on screen size
  useEffect(() => {
    setSidebarOpen(!isMobile);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyboard = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'n') { e.preventDefault(); handleNewChat(); }
      if (e.ctrlKey && e.key === 'b') { e.preventDefault(); setSidebarOpen(prev => !prev); }
    };
    window.addEventListener('keydown', handleKeyboard);
    return () => window.removeEventListener('keydown', handleKeyboard);
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const loadMessages = async () => {
      if (activeConversationId) {
        const msgs = await getMessages(activeConversationId);
        setMessages(msgs);
      } else {
        setMessages([]);
      }
    };
    loadMessages();
  }, [activeConversationId]);

  // Close sidebar on mobile when selecting conversation
  const handleSelectConversation = async (id: string) => {
    setActiveConversationId(id);
    if (isMobile) setSidebarOpen(false);
  };

  const handleNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
    if (isMobile) setSidebarOpen(false);
  };

  const handleDeleteConversation = async (id: string) => {
    await deleteConversation(id);
    if (activeConversationId === id) {
      setActiveConversationId(null);
      setMessages([]);
    }
  };

  const handleRenameConversation = async (id: string, title: string) => {
    await updateConversationTitle(id, title);
  };

  const handleRegenerate = async (messageIndex: number) => {
    if (!user || !activeConversationId || isStreaming) return;

    const targetMessage = messages[messageIndex];
    if (targetMessage.role !== 'assistant') return;

    // Get all messages up to (not including) the assistant message
    const contextMessages = messages.slice(0, messageIndex);

    // Build API messages
    const apiMessages = contextMessages.map(m => ({ role: m.role, content: m.content }));

    let newContent = "";

    setIsTyping(true);

    // Store old content as variant
    const existingVariants = targetMessage.variants || [{ id: targetMessage.id, content: targetMessage.content }];

    try {
      await streamChat(
        apiMessages as Message[],
        (chunk) => {
          newContent += chunk;
          setMessages(prev => prev.map((m, i) => {
            if (i === messageIndex) {
              const newVariants = [...existingVariants, { id: `variant-${Date.now()}`, content: newContent }];
              return { ...m, content: newContent, variants: newVariants, currentVariantIndex: newVariants.length - 1 };
            }
            return m;
          }));
        },
        async () => {
          setIsTyping(false);
          if (newContent && activeConversationId) {
            await saveMessage(activeConversationId, 'assistant', newContent);
          }
        }
      );
    } catch {
      setIsTyping(false);
      toast.error('Erro ao regenerar resposta');
    }
  };

  const handleSelectVariant = (messageIndex: number, variantIndex: number) => {
    setMessages(prev => prev.map((m, i) => {
      if (i === messageIndex && m.variants) {
        return { ...m, content: m.variants[variantIndex].content, currentVariantIndex: variantIndex };
      }
      return m;
    }));
  };

  const handleSendMessage = async (content: string, imageDataUrl?: string) => {
    if (!user) {
      toast.error('Você precisa estar logado para enviar mensagens');
      return;
    }

    const userMessage: Message = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content,
      imageUrl: imageDataUrl,
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    let conversationId = activeConversationId;
    if (!conversationId) {
      const title = content.slice(0, 50) + (content.length > 50 ? '...' : '') || 'Nova conversa';
      conversationId = await createConversation(title);
      if (!conversationId) {
        toast.error('Erro ao criar conversa');
        setIsTyping(false);
        return;
      }
      setActiveConversationId(conversationId);
    }

    await saveMessage(conversationId, 'user', content);

    const apiMessages = [...messages, userMessage].map(m => {
      if (m.imageUrl) {
        return {
          role: m.role,
          content: [
            { type: 'text', text: m.content || 'O que você vê nesta imagem?' },
            { type: 'image_url', image_url: { url: m.imageUrl } }
          ]
        };
      }
      return { role: m.role, content: m.content };
    });

    let assistantContent = "";
    
    const upsertAssistant = (nextChunk: string) => {
      assistantContent += nextChunk;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === 'assistant') {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantContent } : m));
        }
        return [...prev, { id: `assistant-${Date.now()}`, role: 'assistant', content: assistantContent }];
      });
    };

    try {
      await streamChat(
        apiMessages as Message[],
        (chunk) => upsertAssistant(chunk),
        async () => {
          setIsTyping(false);
          if (assistantContent && conversationId) {
            await saveMessage(conversationId, 'assistant', assistantContent);
          }
        }
      );
    } catch {
      setIsTyping(false);
      toast.error('Erro ao enviar mensagem');
    }
  };

  const handleGenerateImage = async (prompt: string) => {
    if (!user) {
      toast.error('Você precisa estar logado');
      return;
    }

    const userMessage: Message = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: `🎨 Gerar imagem: ${prompt}`,
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);
    setIsGeneratingImage(true);

    let conversationId = activeConversationId;
    if (!conversationId) {
      const title = `🎨 ${prompt.slice(0, 40)}`;
      conversationId = await createConversation(title);
      if (!conversationId) {
        toast.error('Erro ao criar conversa');
        setIsTyping(false);
        setIsGeneratingImage(false);
        return;
      }
      setActiveConversationId(conversationId);
    }

    await saveMessage(conversationId, 'user', `🎨 Gerar imagem: ${prompt}`);

    try {
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-image`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ prompt }),
      });

      if (!resp.ok) {
        const errorData = await resp.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erro ao gerar imagem');
      }

      const data = await resp.json();
      const assistantContent = `${data.text || 'Aqui está a imagem que você pediu!'}\n\n![Imagem gerada](${data.imageUrl})`;

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: assistantContent,
      };

      setMessages(prev => [...prev, assistantMessage]);
      await saveMessage(conversationId, 'assistant', assistantContent);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao gerar imagem');
    } finally {
      setIsTyping(false);
      setIsGeneratingImage(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Mobile overlay */}
      {isMobile && sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      {sidebarOpen && (
        <div className={`${isMobile ? 'fixed inset-y-0 left-0 z-50' : ''}`}>
          <ChatSidebar
            conversations={conversations}
            activeId={activeConversationId}
            onSelectConversation={handleSelectConversation}
            onNewChat={handleNewChat}
            onDeleteConversation={handleDeleteConversation}
            onRenameConversation={handleRenameConversation}
          />
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <ChatHeader
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          isSidebarOpen={sidebarOpen}
          onNewChat={handleNewChat}
        />

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <WelcomeScreen onSuggestionClick={(text) => handleSendMessage(text)} />
          ) : (
            <div className="pb-4">
              {messages.map((message, index) => (
                <ChatMessage 
                  key={message.id} 
                  message={message}
                  variants={message.variants}
                  currentVariantIndex={message.currentVariantIndex}
                  onRegenerate={() => handleRegenerate(index)}
                  onSelectVariant={(vi) => handleSelectVariant(index, vi)}
                />
              ))}
              {isTyping && !messages.some(m => m.role === 'assistant' && m.content === '') && (
                <div className="py-4 sm:py-6 bg-chat-ai">
                  <div className="max-w-3xl mx-auto px-3 sm:px-4 flex gap-3 sm:gap-4">
                    <NeoLogo size="sm" className="flex-shrink-0" />
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 bg-muted/50 px-3 py-2 rounded-full">
                        <div className="w-2 h-2 bg-accent rounded-full typing-dot" />
                        <div className="w-2 h-2 bg-accent rounded-full typing-dot" />
                        <div className="w-2 h-2 bg-accent rounded-full typing-dot" />
                      </div>
                      <span className="text-xs text-muted-foreground">Neo está pensando...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <ChatInput onSend={handleSendMessage} onGenerateImage={handleGenerateImage} disabled={isStreaming || isGeneratingImage} />
      </main>
    </div>
  );
};

export default Index;
