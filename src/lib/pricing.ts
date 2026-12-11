// Premium price rules: original Rp 20.000, promo Rp 5.000; vouchers discount the promo price, never below Rp 1.000.
export const ORIGINAL_PRICE = 20000;
export const PROMO_PRICE = 5000;
export const MIN_PRICE = 1000;
export function priceFor(percent = 0) {
 if (!percent) return PROMO_PRICE;
 return Math.max(MIN_PRICE, Math.round((PROMO_PRICE * (100 - percent)) / 100));
}
export const rupiah = (n: number) => 'Rp ' + n.toLocaleString('id-ID');
const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
export function randomCode(length: number, chars = alphabet) {
 return Array.from(crypto.getRandomValues(new Uint8Array(length)), b => chars[b % chars.length] ?? 'x').join('');
}
export type PayMethod = { name: string; number: string; holder: string };
