/** Returns true when the domain looks like a common TLD typo (e.g. `.comr`). */
export function hasLikelyEmailTypo(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return /\.(com|net|org)[a-z]{1,3}$/i.test(normalized) && !/\.(com|net|org)$/i.test(normalized);
}

export function accountEmailLabel(email: string | null | undefined): string {
  return email?.trim().toLowerCase() ?? 'your account';
}
