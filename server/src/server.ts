import { createApp } from './app.js'
import { env } from './config/env.js'
import { logger } from './config/logger.js'
import { prisma } from './services/prismaClient.js'
import { ensureDefaultAutomationRules, startAutomationScheduler, stopAutomationScheduler } from './services/automation/scheduler.js'
import { recoverStaleClaims, startOutboxDispatcher, stopOutboxDispatcher } from './services/communication/outbox.js'

const app = createApp()

const server = app.listen(env.PORT, () => {
  logger.info(`TechvUnex demo API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`)
})

void ensureDefaultAutomationRules().then(() => startAutomationScheduler())
void recoverStaleClaims().then(() => startOutboxDispatcher())

async function shutdown(signal: string) {
  logger.info(`Received ${signal}. Shutting down gracefully...`)
  stopAutomationScheduler()
  stopOutboxDispatcher()
  server.close(async () => {
    await prisma.$disconnect()
    logger.info('Server closed. Goodbye.')
    process.exit(0)
  })

  setTimeout(() => {
    logger.error('Forcing shutdown after timeout.')
    process.exit(1)
  }, 10_000).unref()
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
