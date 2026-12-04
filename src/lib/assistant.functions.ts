import { createServerFn } from '@tanstack/react-start';
import { streamResponse, GatewayError } from '@lovable.dev/ai-gateway';

type Msg = { role: 'user' | 'assistant'; content: string };
const SYSTEM = 'You are the FarlandGames assistant, a friendly expert on this browser-games site. Help players find and play games, explain Farcoins (earned from daily tasks by opening a game and waiting the minimum time, then claiming; spent to unlock paid games forever), themes/backgrounds (palette icon), languages, the community chat, the support chat with admins, and the /developers portal for submitting games. Answer briefly in the language the user writes in. If you cannot help, suggest the support chat with the admins.';

export const askAssistant = createServerFn({ method: 'POST' })
  .inputValidator((d: { messages: Msg[] }) => {
    if (!Array.isArray(d?.messages) || d.messages.length === 0 || d.messages.length > 40) throw new Error('Invalid messages');
    return { messages: d.messages.map(m => ({ role: m.role === 'assistant' ? 'assistant' as const : 'user' as const, content: String(m.content).slice(0, 2000) })) };
  })
  .handler(async ({ data }) => {
    try {
      const stream = await streamResponse({ model: 'openai/gpt-6-astra', instructions: SYSTEM, input: data.messages });
      let text = '';
      for await (const ev of stream) {
        if (ev.type === 'response.output_text.delta' && typeof ev.delta === 'string') text += ev.delta;
      }
      return { text: text.trim() || '…' };
    } catch (e) {
      if (e instanceof GatewayError) {
        console.error('[assistant] gateway error', { code: e.code, httpStatus: e.httpStatus, ids: e.ids, message: e.message });
        if (e.code === 'payment_required') return { error: 'credits' as const };
        if (e.code === 'rate_limited') return { error: 'busy' as const };
        if (e.code === 'permission_denied') return { error: 'denied' as const };
        return { error: 'failed' as const };
      }
      throw e;
    }
  });
