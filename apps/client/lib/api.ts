export const API =
  process.env.NEXT_PUBLIC_API ?? 'http://localhost:7070';

export function authHeaders() {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('token') : '';
  console.log('Auth headers - token:', token ? `present (${token.length} chars): ${token.substring(0, 20)}...` : 'missing');
  return token ? { Authorization: `Bearer ${token}` } : {};
}
