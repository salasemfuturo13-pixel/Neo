import { Plus, MessageSquare, PenLine, Trash2, LogOut, BookOpen, FolderOpen, Search, X, Check, Sun, Moon } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Conversation } from "@/hooks/useConversations";
import { useAuth } from "@/hooks/useAuth";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ChatSidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation?: (id: string, title: string) => void;
}

const ChatSidebar = ({ 
  conversations, 
  activeId, 
  onSelectConversation, 
  onNewChat,
  onDeleteConversation,
  onRenameConversation,
}: ChatSidebarProps) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(true);
  const { user, signOut } = useAuth();

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
    }
  }, [isDark]);

  const filteredConversations = conversations.filter(c =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupConversations = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const groups: { today: Conversation[]; yesterday: Conversation[]; previous: Conversation[] } = {
      today: [], yesterday: [], previous: []
    };

    filteredConversations.forEach(conv => {
      const convDate = new Date(conv.created_at);
      convDate.setHours(0, 0, 0, 0);
      if (convDate.getTime() === today.getTime()) groups.today.push(conv);
      else if (convDate.getTime() === yesterday.getTime()) groups.yesterday.push(conv);
      else groups.previous.push(conv);
    });

    return groups;
  };

  const groupedConversations = groupConversations();

  const getUserInitial = () => {
    if (user?.email) return user.email.charAt(0).toUpperCase();
    return 'U';
  };

  const handleConfirmDelete = () => {
    if (deleteTarget) {
      onDeleteConversation(deleteTarget);
      setDeleteTarget(null);
    }
  };

  return (
    <>
      <aside className="w-64 h-full bg-sidebar flex flex-col">
        {/* Links + New Chat */}
        <div className="p-2 space-y-0.5">
          <a href="https://web-copy-champion.lovable.app/" target="_blank" rel="noopener noreferrer"
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent transition-colors text-sm">
            <BookOpen className="w-4 h-4" /><span>Apostila</span>
          </a>
          <a href="https://salasemfuturoscript.lovable.app/" target="_blank" rel="noopener noreferrer"
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent transition-colors text-sm">
            <FolderOpen className="w-4 h-4" /><span>Script</span>
          </a>
          <button onClick={onNewChat}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent transition-colors text-sm">
            <Plus className="w-4 h-4" /><span>Novo chat</span>
          </button>
        </div>

        {/* Search */}
        <div className="px-2 pb-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar conversas..."
              className="w-full bg-sidebar-accent text-sidebar-foreground placeholder:text-muted-foreground text-xs rounded-lg pl-8 pr-8 py-2 focus:outline-none focus:ring-1 focus:ring-accent"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2">
                <X className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Conversation History */}
        <div className="flex-1 overflow-y-auto px-2 space-y-4">
          {groupedConversations.today.length > 0 && (
            <ConversationGroup label="Hoje" conversations={groupedConversations.today} activeId={activeId} hoveredId={hoveredId}
              onSelect={onSelectConversation} onDelete={(id) => setDeleteTarget(id)} onRename={onRenameConversation}
              setHoveredId={setHoveredId} />
          )}
          {groupedConversations.yesterday.length > 0 && (
            <ConversationGroup label="Ontem" conversations={groupedConversations.yesterday} activeId={activeId} hoveredId={hoveredId}
              onSelect={onSelectConversation} onDelete={(id) => setDeleteTarget(id)} onRename={onRenameConversation}
              setHoveredId={setHoveredId} />
          )}
          {groupedConversations.previous.length > 0 && (
            <ConversationGroup label="Anteriores" conversations={groupedConversations.previous} activeId={activeId} hoveredId={hoveredId}
              onSelect={onSelectConversation} onDelete={(id) => setDeleteTarget(id)} onRename={onRenameConversation}
              setHoveredId={setHoveredId} />
          )}
          {filteredConversations.length === 0 && (
            <div className="px-3 py-8 text-center text-muted-foreground text-sm">
              {searchQuery ? "Nenhum resultado encontrado" : "Nenhuma conversa ainda"}
            </div>
          )}
        </div>

        {/* Theme toggle + Creator Credit */}
        <div className="px-3 py-1.5 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Criado por <strong>JK</strong></span>
          <button onClick={() => setIsDark(!isDark)} className="p-1.5 hover:bg-sidebar-accent rounded-lg transition-colors" title="Alternar tema">
            {isDark ? <Sun className="w-4 h-4 text-muted-foreground" /> : <Moon className="w-4 h-4 text-muted-foreground" />}
          </button>
        </div>

        {/* User Section */}
        <div className="p-2 border-t border-sidebar-border">
          <div className="flex items-center justify-between px-3 py-2.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-medium">
                {getUserInitial()}
              </div>
              <span className="text-sm text-sidebar-foreground truncate max-w-[120px]">
                {user?.email || 'Usuário'}
              </span>
            </div>
            <button onClick={signOut} className="p-2 hover:bg-sidebar-accent rounded-lg transition-colors" title="Sair">
              <LogOut className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </aside>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deletar conversa?</AlertDialogTitle>
            <AlertDialogDescription>
              Essa ação não pode ser desfeita. A conversa e todas as mensagens serão removidas permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Deletar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

// Conversation Group
interface ConversationGroupProps {
  label: string;
  conversations: Conversation[];
  activeId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename?: (id: string, title: string) => void;
  setHoveredId: (id: string | null) => void;
}

const ConversationGroup = ({ label, conversations, activeId, hoveredId, onSelect, onDelete, onRename, setHoveredId }: ConversationGroupProps) => (
  <div>
    <h3 className="px-3 py-2 text-xs font-medium text-muted-foreground">{label}</h3>
    <div className="space-y-0.5">
      {conversations.map((conv) => (
        <ConversationItem key={conv.id} conversation={conv} isActive={activeId === conv.id} isHovered={hoveredId === conv.id}
          onClick={() => onSelect(conv.id)} onDelete={() => onDelete(conv.id)} onRename={onRename ? (title) => onRename(conv.id, title) : undefined}
          onMouseEnter={() => setHoveredId(conv.id)} onMouseLeave={() => setHoveredId(null)} />
      ))}
    </div>
  </div>
);

// Conversation Item with rename
interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
  isHovered: boolean;
  onClick: () => void;
  onDelete: () => void;
  onRename?: (title: string) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

const ConversationItem = ({ conversation, isActive, isHovered, onClick, onDelete, onRename, onMouseEnter, onMouseLeave }: ConversationItemProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(conversation.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) inputRef.current?.focus();
  }, [isEditing]);

  const handleSaveRename = () => {
    if (editTitle.trim() && editTitle !== conversation.title) {
      onRename?.(editTitle.trim());
    }
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-1 px-2 py-1.5">
        <input ref={inputRef} value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSaveRename(); if (e.key === 'Escape') setIsEditing(false); }}
          className="flex-1 bg-sidebar-accent text-sidebar-foreground text-sm rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-accent" />
        <button onClick={handleSaveRename} className="p-1 hover:bg-muted rounded"><Check className="w-3.5 h-3.5 text-green-400" /></button>
        <button onClick={() => setIsEditing(false)} className="p-1 hover:bg-muted rounded"><X className="w-3.5 h-3.5 text-muted-foreground" /></button>
      </div>
    );
  }

  return (
    <div className={`group relative flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${isActive ? 'bg-sidebar-accent' : 'hover:bg-sidebar-accent'}`}
      onClick={onClick} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
      <MessageSquare className="w-4 h-4 text-muted-foreground flex-shrink-0" />
      <span className="text-sm text-sidebar-foreground truncate flex-1">{conversation.title}</span>
      {isHovered && (
        <div className="flex items-center gap-0.5">
          {onRename && (
            <button onClick={(e) => { e.stopPropagation(); setEditTitle(conversation.title); setIsEditing(true); }}
              className="p-1 hover:bg-muted rounded transition-colors">
              <PenLine className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          )}
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1 hover:bg-muted rounded transition-colors">
            <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        </div>
      )}
    </div>
  );
};

export default ChatSidebar;
