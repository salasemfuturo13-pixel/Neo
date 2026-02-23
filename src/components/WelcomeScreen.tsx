import { Code, Image, Lightbulb, MessageSquare, Briefcase, Sparkles } from "lucide-react";
import NeoLogo from "./NeoLogo";

interface WelcomeScreenProps {
  onSuggestionClick?: (text: string) => void;
}

const suggestions = [
  {
    icon: Code,
    title: "Me ajude com código",
    prompt: "Me ajude a criar um script em Python para automatizar uma tarefa",
    color: "from-blue-500/20 to-cyan-500/20",
    iconColor: "text-blue-400",
  },
  {
    icon: Image,
    title: "Gere uma imagem",
    prompt: "Gere uma imagem de um cenário futurista com neon",
    color: "from-purple-500/20 to-pink-500/20",
    iconColor: "text-purple-400",
  },
  {
    icon: Lightbulb,
    title: "Explique um conceito",
    prompt: "Explique o que é inteligência artificial de forma simples",
    color: "from-yellow-500/20 to-orange-500/20",
    iconColor: "text-yellow-400",
  },
  {
    icon: Briefcase,
    title: "Estratégia de negócios",
    prompt: "Me ajude a criar uma estratégia de vendas para um produto digital",
    color: "from-green-500/20 to-emerald-500/20",
    iconColor: "text-green-400",
  },
];

const WelcomeScreen = ({ onSuggestionClick }: WelcomeScreenProps) => {
  return (
    <div className="flex flex-col items-center justify-center h-full px-4">
      <div className="mb-4 relative">
        <NeoLogo size="lg" />
        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-background" />
      </div>

      <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1">
        Olá! Eu sou o Neo 👋
      </h1>
      <p className="text-muted-foreground text-sm sm:text-base mb-8 text-center max-w-md">
        Seu assistente de IA desenvolvido pelo JK. Como posso te ajudar?
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl">
        {suggestions.map((s) => (
          <button
            key={s.title}
            onClick={() => onSuggestionClick?.(s.prompt)}
            className={`group flex items-start gap-3 p-4 rounded-xl bg-gradient-to-br ${s.color} border border-border/50 hover:border-border hover:scale-[1.02] transition-all duration-200 text-left`}
          >
            <div className={`p-2 rounded-lg bg-background/50 ${s.iconColor}`}>
              <s.icon className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-medium text-foreground block">{s.title}</span>
              <span className="text-xs text-muted-foreground mt-0.5 block line-clamp-2">{s.prompt}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 mt-8 text-xs text-muted-foreground/60">
        <Sparkles className="w-3.5 h-3.5" />
        <span>Powered by Neo AI</span>
      </div>
    </div>
  );
};

export default WelcomeScreen;
