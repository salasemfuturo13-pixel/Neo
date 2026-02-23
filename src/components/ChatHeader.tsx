import { useState, useRef, useEffect } from "react";
import { PanelLeft, ChevronDown, PenSquare, Info, Keyboard } from "lucide-react";
import NeoLogo from "./NeoLogo";

interface ChatHeaderProps {
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
  onNewChat: () => void;
}

const ChatHeader = ({ onToggleSidebar, isSidebarOpen, onNewChat }: ChatHeaderProps) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <>
      <header className="h-14 flex items-center justify-between px-3 border-b border-border/30">
        <div className="flex items-center gap-1">
          {!isSidebarOpen && (
            <>
              <button onClick={onToggleSidebar} className="p-2 hover:bg-muted rounded-lg transition-colors">
                <PanelLeft className="w-5 h-5 text-muted-foreground" />
              </button>
              <button onClick={onNewChat} className="p-2 hover:bg-muted rounded-lg transition-colors">
                <PenSquare className="w-5 h-5 text-muted-foreground" />
              </button>
            </>
          )}

          {/* Neo dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-muted rounded-lg transition-colors ml-1">
              <NeoLogo size="sm" />
              <span className="font-semibold text-foreground">Neo</span>
              <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {dropdownOpen && (
              <div className="absolute top-full left-0 mt-1 w-56 bg-popover border border-border rounded-xl shadow-lg py-1 z-50">
                <div className="px-3 py-2 border-b border-border">
                  <p className="text-sm font-medium text-foreground">Neo AI</p>
                  <p className="text-xs text-muted-foreground">Assistente inteligente por JK</p>
                </div>
                <button onClick={() => { setShowShortcuts(true); setDropdownOpen(false); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors">
                  <Keyboard className="w-4 h-4 text-muted-foreground" />
                  Atalhos de teclado
                </button>
                <div className="px-3 py-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <Info className="w-4 h-4" />
                  <span>Modelo: Gemini 3 Flash</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center">
          {isSidebarOpen && (
            <button onClick={onToggleSidebar} className="p-2 hover:bg-muted rounded-lg transition-colors">
              <PanelLeft className="w-5 h-5 text-muted-foreground" />
            </button>
          )}
        </div>
      </header>

      {/* Keyboard shortcuts modal */}
      {showShortcuts && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowShortcuts(false)}>
          <div className="bg-popover border border-border rounded-xl p-6 max-w-sm w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-foreground mb-4">Atalhos de Teclado</h2>
            <div className="space-y-3">
              {[
                ["Ctrl + N", "Novo chat"],
                ["Ctrl + B", "Mostrar/esconder sidebar"],
                ["Enter", "Enviar mensagem"],
                ["Shift + Enter", "Nova linha"],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{desc}</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs font-mono text-foreground">{key}</kbd>
                </div>
              ))}
            </div>
            <button onClick={() => setShowShortcuts(false)}
              className="w-full mt-4 py-2 bg-muted hover:bg-muted/80 rounded-lg text-sm text-foreground transition-colors">
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatHeader;
