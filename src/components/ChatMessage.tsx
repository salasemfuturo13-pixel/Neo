import { useState, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { Copy, ThumbsUp, ThumbsDown, RotateCcw, Volume2, Download, ChevronLeft, ChevronRight, Square, Check } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Message } from "@/hooks/useConversations";
import NeoLogo from "./NeoLogo";

const CodeBlock = ({ children, className }: { children: string; className?: string }) => {
  const [copied, setCopied] = useState(false);
  const language = className?.replace("language-", "") || "";

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(children.trim());
    setCopied(true);
    toast.success("Código copiado!");
    setTimeout(() => setCopied(false), 2000);
  }, [children]);

  return (
    <div className="relative group my-2">
      <div className="flex items-center justify-between bg-muted/50 px-3 py-1.5 rounded-t-md border border-b-0 border-border text-xs text-muted-foreground">
        <span>{language || "código"}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 hover:text-foreground transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
      <pre className="!mt-0 !rounded-t-none border border-border"><code className={className}>{children}</code></pre>
    </div>
  );
};

interface MessageVariant {
  id: string;
  content: string;
}

interface ChatMessageProps {
  message: Message;
  variants?: MessageVariant[];
  currentVariantIndex?: number;
  onRegenerate?: () => void;
  onSelectVariant?: (index: number) => void;
  onFeedback?: (type: 'like' | 'dislike') => void;
}

const ChatMessage = ({ 
  message, 
  variants = [], 
  currentVariantIndex = 0,
  onRegenerate,
  onSelectVariant,
  onFeedback,
}: ChatMessageProps) => {
  const isUser = message.role === 'user';
  const { user } = useAuth();
  const [feedback, setFeedback] = useState<'like' | 'dislike' | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const getUserInitial = () => {
    if (user?.email) return user.email.charAt(0).toUpperCase();
    return 'U';
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    toast.success('Copiado!');
  };

  const handleFeedback = (type: 'like' | 'dislike') => {
    setFeedback(type);
    onFeedback?.(type);
    toast.success(type === 'like' ? '👍 Obrigado pelo feedback!' : '👎 Vamos melhorar!');
  };

  const handleSpeak = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(message.content);
    utterance.lang = 'pt-BR';
    utterance.rate = 1;
    utterance.pitch = 0.95;

    // Try to find a male pt-BR voice
    const voices = window.speechSynthesis.getVoices();
    const ptBrMale = voices.find(v => v.lang.includes('pt-BR') && v.name.toLowerCase().includes('male')) 
      || voices.find(v => v.lang.includes('pt-BR') && !v.name.toLowerCase().includes('female'))
      || voices.find(v => v.lang.includes('pt'));
    if (ptBrMale) utterance.voice = ptBrMale;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleDownload = () => {
    const blob = new Blob([message.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neo-resposta-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Download iniciado!');
  };

  const hasMultipleVariants = variants.length > 1;

  return (
    <div className={`py-4 sm:py-6 chat-message-enter ${isUser ? '' : 'bg-chat-ai'}`}>
      <div className="max-w-3xl mx-auto px-3 sm:px-4 flex gap-3 sm:gap-4">
        {/* Avatar */}
        <div className="flex-shrink-0">
          {isUser ? (
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs sm:text-sm font-medium">
              {getUserInitial()}
            </div>
          ) : (
            <NeoLogo size="sm" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-xs sm:text-sm mb-1 text-foreground">
            {isUser ? 'Você' : 'Neo'}
          </div>
          
          {/* Image if present */}
          {message.imageUrl && (
            <div className="mb-3">
              <img 
                src={message.imageUrl} 
                alt="Imagem enviada" 
                className="max-w-[200px] sm:max-w-sm rounded-lg border border-border"
              />
            </div>
          )}
          
          <div className="text-foreground text-sm sm:text-base leading-relaxed break-words prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1 prose-pre:bg-secondary prose-pre:text-foreground prose-code:text-accent prose-code:before:content-none prose-code:after:content-none prose-strong:text-foreground prose-a:text-accent">
            {isUser ? (
              <span className="whitespace-pre-wrap">{message.content}</span>
            ) : (
              <ReactMarkdown
                components={{
                  code({ className, children, ...props }) {
                    const isBlock = className || (typeof children === "string" && children.includes("\n"));
                    if (isBlock) {
                      return <CodeBlock className={className}>{String(children)}</CodeBlock>;
                    }
                    return <code className={className} {...props}>{children}</code>;
                  },
                  pre({ children }) {
                    return <>{children}</>;
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}
          </div>

          {/* Variant selector */}
          {!isUser && hasMultipleVariants && (
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={() => onSelectVariant?.(Math.max(0, currentVariantIndex - 1))}
                disabled={currentVariantIndex === 0}
                className="p-1 hover:bg-muted rounded transition-colors disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4 text-muted-foreground" />
              </button>
              <span className="text-xs text-muted-foreground">
                {currentVariantIndex + 1} / {variants.length}
              </span>
              <button
                onClick={() => onSelectVariant?.(Math.min(variants.length - 1, currentVariantIndex + 1))}
                disabled={currentVariantIndex === variants.length - 1}
                className="p-1 hover:bg-muted rounded transition-colors disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          )}

          {/* Action buttons for AI messages */}
          {!isUser && (
            <div className="flex items-center gap-0.5 sm:gap-1 mt-3 flex-wrap">
              <button 
                onClick={handleSpeak}
                className="p-1.5 hover:bg-muted rounded-lg transition-colors group"
                title={isSpeaking ? "Parar" : "Ouvir"}
              >
                {isSpeaking ? (
                  <Square className="w-4 h-4 text-accent" />
                ) : (
                  <Volume2 className="w-4 h-4 text-muted-foreground group-hover:text-foreground" />
                )}
              </button>
              <button 
                onClick={handleCopy}
                className="p-1.5 hover:bg-muted rounded-lg transition-colors group"
                title="Copiar"
              >
                <Copy className="w-4 h-4 text-muted-foreground group-hover:text-foreground" />
              </button>
              <button 
                onClick={() => onRegenerate?.()}
                className="p-1.5 hover:bg-muted rounded-lg transition-colors group"
                title="Regenerar resposta"
              >
                <RotateCcw className="w-4 h-4 text-muted-foreground group-hover:text-foreground" />
              </button>
              <button 
                onClick={handleDownload}
                className="p-1.5 hover:bg-muted rounded-lg transition-colors group"
                title="Baixar resposta"
              >
                <Download className="w-4 h-4 text-muted-foreground group-hover:text-foreground" />
              </button>
              <div className="w-px h-4 bg-border mx-0.5 sm:mx-1" />
              <button 
                onClick={() => handleFeedback('like')}
                className={`p-1.5 hover:bg-muted rounded-lg transition-colors group ${feedback === 'like' ? 'bg-muted' : ''}`}
                title="Gostei"
              >
                <ThumbsUp className={`w-4 h-4 ${feedback === 'like' ? 'text-accent' : 'text-muted-foreground group-hover:text-foreground'}`} />
              </button>
              <button 
                onClick={() => handleFeedback('dislike')}
                className={`p-1.5 hover:bg-muted rounded-lg transition-colors group ${feedback === 'dislike' ? 'bg-muted' : ''}`}
                title="Não gostei"
              >
                <ThumbsDown className={`w-4 h-4 ${feedback === 'dislike' ? 'text-accent' : 'text-muted-foreground group-hover:text-foreground'}`} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
