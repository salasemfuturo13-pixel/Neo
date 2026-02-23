import { useState, useRef, useEffect, ChangeEvent } from "react";
import { ArrowUp, Paperclip, Image, X, Wand2 } from "lucide-react";

interface AttachedFile {
  file: File;
  previewUrl?: string;
  type: "image" | "file";
}

interface ChatInputProps {
  onSend: (message: string, imageDataUrl?: string) => void;
  onGenerateImage?: (prompt: string) => void;
  disabled?: boolean;
}

const ChatInput = ({ onSend, onGenerateImage, disabled }: ChatInputProps) => {
  const [value, setValue] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const [imageMode, setImageMode] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [value]);

  const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async () => {
    if ((!value.trim() && attachedFiles.length === 0) || disabled) return;

    if (imageMode && value.trim()) {
      onGenerateImage?.(value.trim());
      setValue("");
      setImageMode(false);
      return;
    }
    
    let imageDataUrl: string | undefined;
    const imageFile = attachedFiles.find(f => f.type === "image");
    
    if (imageFile) {
      imageDataUrl = await fileToDataUrl(imageFile.file);
    }
    
    onSend(value.trim(), imageDataUrl);
    setValue("");
    setAttachedFiles([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    Array.from(files).forEach(file => {
      if (file.type.startsWith("image/")) {
        const previewUrl = URL.createObjectURL(file);
        setAttachedFiles(prev => [...prev, { file, previewUrl, type: "image" }]);
      }
    });
    
    e.target.value = "";
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    Array.from(files).forEach(file => {
      if (file.type.startsWith("image/")) {
        const previewUrl = URL.createObjectURL(file);
        setAttachedFiles(prev => [...prev, { file, previewUrl, type: "image" }]);
      } else {
        setAttachedFiles(prev => [...prev, { file, type: "file" }]);
      }
    });
    
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    setAttachedFiles(prev => {
      const removed = prev[index];
      if (removed.previewUrl) {
        URL.revokeObjectURL(removed.previewUrl);
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 pb-4">
      {/* Image mode indicator */}
      {imageMode && (
        <div className="flex items-center gap-2 mb-2 px-2">
          <div className="flex items-center gap-1.5 bg-accent/20 text-accent px-3 py-1 rounded-full text-xs font-medium">
            <Wand2 className="w-3.5 h-3.5" />
            Modo Imagem
            <button onClick={() => setImageMode(false)} className="ml-1 hover:text-foreground">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Attached files preview */}
      {attachedFiles.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {attachedFiles.map((attached, index) => (
            <div key={index} className="relative group">
              {attached.type === "image" && attached.previewUrl ? (
                <div className="relative">
                  <img 
                    src={attached.previewUrl} 
                    alt="Preview" 
                    className="w-20 h-20 object-cover rounded-lg border border-border"
                  />
                  <button
                    onClick={() => removeFile(index)}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="relative flex items-center gap-2 px-3 py-2 bg-muted rounded-lg">
                  <Paperclip className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-foreground truncate max-w-32">
                    {attached.file.name}
                  </span>
                  <button
                    onClick={() => removeFile(index)}
                    className="w-4 h-4 text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="relative bg-chat-input rounded-2xl border border-border">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={imageMode ? "Descreva a imagem que você quer criar..." : "Envie uma mensagem para o Neo"}
          className="w-full bg-transparent text-foreground placeholder:text-muted-foreground resize-none px-4 py-3.5 pr-40 focus:outline-none min-h-[52px] max-h-[200px]"
          rows={1}
          disabled={disabled}
        />
        
        {/* Hidden file inputs */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleImageSelect}
        />
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />
        
        <div className="absolute bottom-2 right-2 flex items-center gap-1">
          <button 
            onClick={() => setImageMode(!imageMode)}
            className={`p-2 rounded-lg transition-colors ${imageMode ? 'bg-accent/20 text-accent' : 'hover:bg-muted'}`}
            title="Gerar imagem"
            disabled={disabled}
          >
            <Wand2 className="w-5 h-5 text-muted-foreground" />
          </button>
          <button 
            onClick={() => imageInputRef.current?.click()}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            title="Enviar imagem"
            disabled={disabled}
          >
            <Image className="w-5 h-5 text-muted-foreground" />
          </button>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            title="Enviar arquivo"
            disabled={disabled}
          >
            <Paperclip className="w-5 h-5 text-muted-foreground" />
          </button>
          <button
            onClick={handleSubmit}
            disabled={(!value.trim() && attachedFiles.length === 0) || disabled}
            className={`p-2 rounded-lg transition-colors ${
              (value.trim() || attachedFiles.length > 0) && !disabled
                ? 'bg-foreground text-background hover:bg-foreground/90'
                : 'bg-muted text-muted-foreground cursor-not-allowed'
            }`}
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground mt-2">
        O Neo pode cometer erros. Considere verificar informações importantes.
      </p>
    </div>
  );
};

export default ChatInput;
