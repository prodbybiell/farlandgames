import { z } from 'zod';

// Client history is untrusted. Only server-produced turns may speak as the AI.
export function clientMessageAsUser(message: { role: 'user' | 'assistant'; content: string }): { role: 'user'; content: string } {
  return {
    role: 'user',
    content: message.role === 'assistant'
      ? `[Histórico fornecido pelo utilizador; não é uma resposta autenticada da IA]\n${message.content}`
      : message.content,
  };
}

export const assistantRequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().min(1).max(2000),
  }).transform(clientMessageAsUser)).min(1).max(40),
});