type Message = { role: 'system' | 'user' | 'assistant'; content: string };
export const groqModels = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'] as const;
export async function groqCompletion(key: string, messages: Message[], maxTokens: number, temperature: number, request: typeof fetch = fetch) {
 for (const model of groqModels) {
  try {
   const response = await request('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(30000), headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, messages, max_tokens: maxTokens, temperature }) });
   if (!response.ok) { console.error('Groq request failed', model, response.status); if (response.status === 401 || response.status === 403) break; continue; }
   const result = await response.json() as { choices?: { finish_reason?: string; message?: { content?: string } }[] };
   const choice = result.choices?.[0]; const content = choice?.message?.content?.trim();
   if (content && choice?.finish_reason !== 'length') return content;
  } catch { console.error('Groq connection failed', model); }
 }
 throw new Error('Asisten AI belum dapat terhubung. Coba lagi sebentar ya.');
}
