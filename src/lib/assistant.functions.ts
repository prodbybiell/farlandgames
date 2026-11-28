import { createServerFn } from '@tanstack/react-start';
import { generateResponse, GatewayError } from '@lovable.dev/ai-gateway';

type Msg = { role: 'user' | 'assistant'; content: string };
const SYSTEM = 'You are the FarlandGames assistant, a friendly expert on this browser-games site. Help players find and play games, explain Farcoins (earned from daily tasks by opening a game and waiting the minimum time, then claiming; spent to unlock paid games forever), themes/backgrounds (palette icon), languages, the community chat, the support chat with admins, and the /developers portal for submitting games. Answer briefly in the language the user writes in. If you cannot help, suggest the support chat with the admins.';

export const askAssistant = createServerFn({ method: 'POST' })
  .inputValidator((d: { messages: Msg[] }) => {
    if (!Array.isArray(d?.messages) || d.messages.length === 0 || d.messages.length > 40) throw new Error('Invalid messages');
    return { messages: d.messages.map(m => ({ role: m.role === 'assistant' ? 'assistant' as const : 'user' as const, content: String(m.content).slice(0, 2000) })) };
  })
  .handler(async ({ data }) => {
    try {
      const res = await generateResponse({ model: 'openai/gpt-6-astra', instructions: SYSTEM, input: data.messages });
      const text = (res.output ?? []).flatMap((o: any) => o.type === 'message' ? o.content : []).filter((c: any) => c.type === 'output_text').map((c: any) => c.text).join('');
      return { text: text || '…' };
    } catch (e) {
      if (e instanceof GatewayError) return { error: e.code === 'rate_limited' ? 'busy' : 'failed' };
      throw e;
    }
  });
