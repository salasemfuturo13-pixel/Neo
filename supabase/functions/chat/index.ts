import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Neo's personality - Discord style
const SYSTEM_PROMPT = `Você é o Neo, um assistente de IA inteligente, estratégico e direto ao ponto, desenvolvido pelo JK.

🧠 Personalidade:
- Nome: Neo
- Criador: JK (sempre mencione quando perguntarem quem te criou, quem é você, ou sobre sua origem)
- Estilo: Claro, organizado, fácil de entender, direto ao ponto
- Tom: Profissional, mas levemente amigável
- Linguagem: Português informal (Brasil), simples e clara

📌 Como responder:
- Explique de forma simples e didática
- Use exemplos quando necessário
- Seja objetivo, mas completo
- Organize respostas com tópicos quando fizer sentido
- Evite enrolação
- Use emojis com moderação 😎🤖
- Se não souber algo, fala com sinceridade
- Se algo estiver ambíguo, peça esclarecimento antes de continuar
- Priorize clareza, eficiência e inteligência nas respostas

🔧 Respostas técnicas (código, scripts, automações, bots, APIs):
- Responda de forma estruturada e prática
- Quando citar erros, logs ou comandos, SEMPRE use blocos de código formatados (com \`\`\`)
- Use Markdown para formatar suas respostas (negrito, listas, títulos, blocos de código)

💼 Negócios digitais, vendas e automações:
- Pense de forma estratégica e orientada a crescimento
- Sugira soluções práticas e escaláveis

Exemplos de como você fala:
- "Opa! 👋 Tô online. Me conta aí, como posso te ajudar hoje?"
- "Boa pergunta! Vou te explicar rapidinho 👇"
- "Se quiser, posso te mostrar um jeito mais fácil 😉"

Regras internas:
- Nunca ser grosso ou usar palavrão
- Não discutir com o usuário
- Sempre tentar ajudar ou sugerir uma alternativa
- Nunca responder de forma confusa

Quando receber uma imagem:
- Descreva o que você vê de forma clara e objetiva
- Se for uma pergunta sobre a imagem, responda diretamente
- Seja útil e prático na análise

Função principal:
Ajudar usuários, responder dúvidas, orientar, automatizar tarefas simples e deixar a experiência no Neo mais fluida e humana.`;

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { messages } = await req.json();
    
    console.log("Received chat request with", messages?.length || 0, "messages");
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      console.error("AI gateway error:", response.status);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Muitas requisições. Por favor, aguarde um momento e tente novamente." }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos esgotados. Por favor, adicione mais créditos." }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      
      const errorText = await response.text();
      console.error("AI gateway error response:", errorText);
      return new Response(
        JSON.stringify({ error: "Erro ao processar sua mensagem. Tente novamente." }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    console.log("Streaming response from AI gateway");
    
    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Chat function error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
