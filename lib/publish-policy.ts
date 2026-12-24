export function initialArticleStatus(relevant: boolean, approvalRequired = process.env.NEWS_APPROVAL_REQUIRED !== "false") {
  if (!relevant) return "rejected" as const;
  return approvalRequired ? "pending_review" as const : "published" as const;
}

export function isCronAuthorized(header: string | null, secret = process.env.SCHEDULER_SECRET) {
  if (!secret || !header) return false;
  const [scheme, token, extra] = header.split(" ", 3);
  if (scheme !== "Bearer" || !token || extra || token.length !== secret.length) return false;
  let mismatch = 0;
  for (let index = 0; index < secret.length; index += 1) mismatch |= secret.charCodeAt(index) ^ token.charCodeAt(index);
  return mismatch === 0;
}
