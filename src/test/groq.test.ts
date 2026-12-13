import { describe, it, expect } from 'vitest';
import { groqCompletion } from '../lib/groq.server';
describe('Pemulihan AI Groq', () => {
 it('menggunakan model aktif dan cadangan bila model pertama ditolak', async () => {
  const models: string[] = [];
  const request = (async (_url, init) => { models.push(JSON.parse(String(init?.body)).model); return models.length === 1 ? new Response('{}',{status:404}) : Response.json({choices:[{message:{content:'Halo Qielfeel'}}]}); }) as typeof fetch;
  expect(await groqCompletion('test-key',[{role:'user',content:'Halo'}],100,0.6,request)).toBe('Halo Qielfeel');
  expect(models).toEqual(['openai/gpt-oss-120b','openai/gpt-oss-20b']);
 });
 it('memberi kegagalan terkendali jika kedua model gagal', async () => { const request = (async () => new Response('{}',{status:429})) as typeof fetch; await expect(groqCompletion('test-key',[{role:'user',content:'Halo'}],100,0.6,request)).rejects.toThrow('Asisten AI belum dapat terhubung'); });
});
