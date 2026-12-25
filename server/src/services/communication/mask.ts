/**
 * Display-only masking for recipient addresses and log lines. Never store or
 * log a full mobile number/email/KYC number anywhere in the communication
 * pipeline — only these masked forms, consistent with the rest of the app's
 * panMasked/aadhaarMasked convention.
 */

export function maskMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '')
  if (digits.length <= 4) return '*'.repeat(digits.length)
  return `${digits.slice(0, 2)}${'X'.repeat(digits.length - 4)}${digits.slice(-2)}`
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return '***'
  const visible = local.slice(0, 1)
  return `${visible}${'*'.repeat(Math.max(local.length - 1, 2))}@${domain}`
}

/** Strips anything that looks like a long digit run (PAN/Aadhaar/account numbers) from free text before it ever reaches a log line. */
export function redactSensitive(text: string): string {
  return text.replace(/\b\d{8,}\b/g, (match) => `${match.slice(0, 2)}${'X'.repeat(match.length - 2)}`)
}
