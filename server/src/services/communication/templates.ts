import { prisma } from '../prismaClient.js'
import type { Channel } from './providers.js'

export class TemplateValidationError extends Error {}

function parseRequiredVariables(csv: string): string[] {
  return csv
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
}

/** Looks up the active template for (key, channel, language), falling back to "en" if that language variant doesn't exist. */
export async function findTemplate(key: string, channel: Channel, language: string) {
  const exact = await prisma.messageTemplate.findUnique({
    where: { key_channel_language: { key, channel, language } },
  })
  if (exact?.isActive) return exact
  if (language !== 'en') {
    const fallback = await prisma.messageTemplate.findUnique({
      where: { key_channel_language: { key, channel, language: 'en' } },
    })
    if (fallback?.isActive) return fallback
  }
  return null
}

/** Renders {{variable}} placeholders, throwing if any required variable is missing — a broken/partial message is never sent. */
export function renderTemplate(
  template: { body: string; subject: string | null; requiredVariables: string },
  variables: Record<string, string>,
): { body: string; subject: string | null } {
  const required = parseRequiredVariables(template.requiredVariables)
  const missing = required.filter((name) => variables[name] === undefined || variables[name] === '')
  if (missing.length > 0) {
    throw new TemplateValidationError(`Missing required template variables: ${missing.join(', ')}`)
  }

  const apply = (text: string) => text.replace(/\{\{(\w+)\}\}/g, (match, name: string) => variables[name] ?? match)

  return {
    body: apply(template.body),
    subject: template.subject ? apply(template.subject) : null,
  }
}
