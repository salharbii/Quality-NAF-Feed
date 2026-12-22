// أسماء المستخدمين: Supabase يتطلب بريدًا، فنحوّل اسم المستخدم إلى بريد داخلي لا يُرسل إليه شيء
export const USER_DOMAIN = 'naf-qc.com';
export const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;

export function toEmail(input: string): string {
  const v = input.trim().toLowerCase();
  return v.includes('@') ? v : `${v}@${USER_DOMAIN}`;
}

export function usernameOf(email: string | null | undefined): string {
  if (!email) return '—';
  return email.endsWith(`@${USER_DOMAIN}`) ? email.slice(0, -(USER_DOMAIN.length + 1)) : email;
}
