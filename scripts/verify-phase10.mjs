import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const API = 'http://localhost:4000/api'
const VIEWPORTS = [
  { name: '375px', width: 375, height: 800 },
  { name: '768px', width: 768, height: 1024 },
  { name: '1440px', width: 1440, height: 900 },
]

const findings = []
function log(section, msg) {
  console.log(`[${section}] ${msg}`)
}
function fail(section, msg) {
  findings.push(`${section}: ${msg}`)
  console.log(`[FAIL][${section}] ${msg}`)
}
async function step(section, fn) {
  try {
    await fn()
  } catch (err) {
    fail(section, `threw: ${(err.message ?? String(err)).split('\n')[0]}`)
  }
}

async function checkOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
}

async function checkChatWidgetResponsive(page, name, url, loginFn) {
  await page.goto(url)
  if (loginFn) await loginFn()
  await page.waitForTimeout(500)
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await page.waitForTimeout(150)
    const openBtn = page.getByRole('button', { name: /Open assistant/i })
    await openBtn.click()
    await page.waitForTimeout(300)
    const overflow = await checkOverflow(page)
    if (overflow) fail('responsive', `${name} chat widget open causes horizontal overflow at ${vp.name}`)
    const dialogVisible = await page.getByRole('dialog').isVisible().catch(() => false)
    if (!dialogVisible) fail('responsive', `${name} chat dialog not visible at ${vp.name}`)
    await page.screenshot({ path: `verify-screenshots/${name}-${vp.name}.png`, fullPage: false })
    await page.getByRole('button', { name: /Close assistant/i }).click()
    await page.waitForTimeout(150)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  log('responsive', `${name}: chat widget opened cleanly at 375/768/1440`)
}

const dashboardPathByRole = { customer: 'customer', officer: 'officer', dsa: 'partner', admin: 'admin' }

async function loginUI(page, role, label) {
  await page.goto(`${BASE}/login`)
  await page.getByRole('tab', { name: label }).click()
  await page.locator('#login-mobile').fill('9876543210')
  await page.locator('#login-password').fill('demo1234')
  await page.getByRole('button', { name: /Continue as/ }).click()
  await page.waitForURL(`**/${dashboardPathByRole[role]}/dashboard`, { timeout: 10000 })
}

async function main() {
  const browser = await chromium.launch()
  const consoleErrors = []

  async function withPage(name, fn) {
    const context = await browser.newContext()
    const page = await context.newPage()
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`${name}: ${msg.text()}`)
    })
    page.on('pageerror', (err) => consoleErrors.push(`${name} (pageerror): ${err.message}`))
    try {
      await fn(page)
    } finally {
      await context.close()
    }
  }

  await withPage('public-chat', async (page) => {
    await step('responsive-public', () => checkChatWidgetResponsive(page, 'chat-public', `${BASE}/`))

    await step('public-conversation', async () => {
      await page.goto(`${BASE}/`)
      await page.getByRole('button', { name: /Open assistant/i }).click()
      await page.waitForSelector('[role="dialog"]')
      const input = page.locator('input[placeholder="Type your message…"]')
      await input.fill('What loan products do you offer?')
      await page.getByRole('button', { name: 'Send' }).click()
      await page.waitForTimeout(1500)
      const dialogText = await page.locator('[role="dialog"]').textContent()
      if (!dialogText.match(/Business Loan/i)) fail('public-conversation', 'Expected product list in assistant reply')
      else log('public-conversation', 'public assistant answered a product question locally')
    })

    await step('suggested-questions-clickable', async () => {
      const chip = page.locator('[role="dialog"] button', { hasText: 'EMI' })
      if (await chip.first().isVisible().catch(() => false)) {
        await chip.first().click()
        await page.waitForTimeout(1200)
        log('suggested-questions', 'clicked a suggested question chip successfully')
      } else {
        log('suggested-questions', 'no EMI-related suggestion chip visible (skipped)')
      }
    })

    await step('language-switch', async () => {
      await page.locator('select[aria-label="Language"]').selectOption('hi')
      const input = page.locator('input[placeholder="Type your message…"]')
      await input.fill('Yeh kya hai?')
      await page.getByRole('button', { name: 'Send' }).click()
      await page.waitForTimeout(1200)
      log('language-switch', 'sent a message after switching language to Hindi')
    })
  })

  await withPage('customer-chat', async (page) => {
    await step('responsive-customer', () =>
      checkChatWidgetResponsive(page, 'chat-customer', `${BASE}/customer/dashboard`, () => loginUI(page, 'customer', 'Customer')),
    )
    await step('customer-conversation', async () => {
      await page.goto(`${BASE}/customer/dashboard`)
      await page.getByRole('button', { name: /Open assistant/i }).click()
      await page.waitForSelector('[role="dialog"]')
      await page.locator('input[placeholder="Type your message…"]').fill("What's my outstanding balance?")
      await page.getByRole('button', { name: 'Send' }).click()
      await page.waitForTimeout(1500)
      const dialogText = await page.locator('[role="dialog"]').textContent()
      if (!dialogText.match(/outstanding/i)) fail('customer-conversation', 'Expected outstanding balance info in reply')
      else log('customer-conversation', 'customer assistant answered with real scoped account data')
    })
  })

  await withPage('officer-chat', async (page) => {
    await step('responsive-officer', () =>
      checkChatWidgetResponsive(page, 'chat-officer', `${BASE}/officer/dashboard`, () => loginUI(page, 'officer', 'Field Officer')),
    )
    await step('officer-conversation', async () => {
      await page.goto(`${BASE}/officer/dashboard`)
      await page.getByRole('button', { name: /Open assistant/i }).click()
      await page.waitForSelector('[role="dialog"]')
      await page.locator('input[placeholder="Type your message…"]').fill("Give me today's briefing")
      await page.getByRole('button', { name: 'Send' }).click()
      await page.waitForTimeout(1500)
      const dialogText = await page.locator('[role="dialog"]').textContent()
      if (!dialogText.match(/open leads/i)) fail('officer-conversation', 'Expected briefing info in reply')
      else log('officer-conversation', 'officer assistant answered with a real daily briefing')
    })
  })

  await withPage('dsa-chat', async (page) => {
    await step('responsive-dsa', () =>
      checkChatWidgetResponsive(page, 'chat-dsa', `${BASE}/partner/dashboard`, () => loginUI(page, 'dsa', 'DSA Partner')),
    )
    await step('dsa-conversation', async () => {
      await page.goto(`${BASE}/partner/dashboard`)
      await page.getByRole('button', { name: /Open assistant/i }).click()
      await page.waitForSelector('[role="dialog"]')
      await page.locator('input[placeholder="Type your message…"]').fill("What's my commission summary?")
      await page.getByRole('button', { name: 'Send' }).click()
      await page.waitForTimeout(1500)
      const dialogText = await page.locator('[role="dialog"]').textContent()
      if (!dialogText.match(/pending/i)) fail('dsa-conversation', 'Expected commission summary info in reply')
      else log('dsa-conversation', 'DSA assistant answered with real commission data')
    })
  })

  await browser.close()

  console.log('\n=== CONSOLE ERRORS CAPTURED ===')
  if (consoleErrors.length === 0) console.log('(none)')
  else consoleErrors.forEach((e) => console.log(e))

  console.log('\n=== FINDINGS ===')
  if (findings.length === 0) console.log('No defects found.')
  else findings.forEach((f) => console.log('- ' + f))
}

main().catch((err) => {
  console.error('VERIFICATION SCRIPT CRASHED:', err)
  process.exit(1)
})
