export type ChatOpen = { tab: 'global' | 'ai'; premium?: boolean; templateId?: string; voucher?: string };
export function openChat(detail: ChatOpen) { window.dispatchEvent(new CustomEvent<ChatOpen>('qielfeel-chat', { detail })); }
export async function signInGoogle() {
 const { lovable } = await import('../integrations/lovable');
 await lovable.auth.signInWithOAuth('google', { redirect_uri: window.location.origin + window.location.pathname });
}
export const fileToB64 = async (b: Blob) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
