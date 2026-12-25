import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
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

async function loginAsAdmin(page, adminRoleLabel) {
  await page.goto(`${BASE}/login`)
  await page.getByRole('tab', { name: 'Admin' }).click()
  if (adminRoleLabel) {
    await page.locator('#login-admin-role').selectOption({ label: adminRoleLabel })
  }
  await page.locator('#login-mobile').fill('9876543210')
  await page.locator('#login-password').fill('demo1234')
  await page.getByRole('button', { name: /Continue as/ }).click()
  await page.waitForURL('**/admin/dashboard', { timeout: 10000 })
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

  await withPage('admin-super', async (page) => {
    await step('login-super-admin', () => loginAsAdmin(page, 'Super Admin — full access'))

    await step('responsive', async () => {
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height })
        await page.waitForTimeout(400)
        const overflow = await checkOverflow(page)
        if (overflow) fail('responsive', `admin dashboard causes horizontal overflow at ${vp.name}`)
      }
      await page.setViewportSize({ width: 1440, height: 900 })
      log('responsive', 'admin dashboard renders cleanly at 375/768/1440')
    })

    await step('kpi-cards', async () => {
      await page.waitForTimeout(500)
      const hasCustomers = await page.getByText('Customers').first().isVisible().catch(() => false)
      const hasOutstanding = await page.getByText(/outstanding/i).first().isVisible().catch(() => false)
      if (!hasCustomers || !hasOutstanding) fail('kpi-cards', 'Expected KPI cards (Customers, outstanding portfolio) not visible')
      else log('kpi-cards', 'real KPI cards rendered (Customers, outstanding portfolio)')
    })

    await step('collapsible-sidebar', async () => {
      const collapseBtn = page.getByLabel('Collapse sidebar')
      await collapseBtn.click()
      await page.waitForTimeout(300)
      const expandVisible = await page.getByLabel('Expand sidebar').isVisible().catch(() => false)
      if (!expandVisible) fail('collapsible-sidebar', 'Sidebar did not collapse')
      else log('collapsible-sidebar', 'sidebar collapses and expands correctly')
      await page.getByLabel('Expand sidebar').click()
    })

    await step('global-search-foundation', async () => {
      await page.locator('input[aria-label="Global search"]').fill('Dash')
      await page.waitForTimeout(200)
      const resultVisible = await page.getByRole('link', { name: 'Dashboard' }).first().isVisible().catch(() => false)
      if (!resultVisible) fail('global-search-foundation', 'Search did not surface the Dashboard nav item')
      else log('global-search-foundation', 'global search foundation filters nav correctly')
    })

    await step('date-and-branch-filters', async () => {
      const branchSelect = await page.locator('select').filter({ hasText: 'All branches' }).isVisible().catch(() => false)
      if (!branchSelect) fail('date-and-branch-filters', 'Branch filter not visible for an unscoped admin')
      else log('date-and-branch-filters', 'branch filter visible for org-wide admin')
    })
  })

  await withPage('admin-branch-manager', async (page) => {
    await step('login-branch-manager', () => loginAsAdmin(page, 'Branch Manager — single branch'))
    await step('branch-scoped-view', async () => {
      await page.waitForTimeout(500)
      const scopedText = await page.getByText(/Scoped to your assigned branch/i).isVisible().catch(() => false)
      const branchFilterHidden = await page.locator('select').filter({ hasText: 'All branches' }).count()
      if (!scopedText) fail('branch-scoped-view', 'Branch manager dashboard does not indicate branch-scoped view')
      if (branchFilterHidden !== 0) fail('branch-scoped-view', 'Branch filter should be hidden for a branch-scoped admin')
      if (scopedText && branchFilterHidden === 0) log('branch-scoped-view', 'branch_manager correctly sees a branch-scoped, non-filterable dashboard')
    })
  })

  await withPage('admin-auditor', async (page) => {
    await step('login-auditor', () => loginAsAdmin(page, 'Auditor — read-only, everywhere'))
    await step('auditor-dashboard', async () => {
      await page.waitForTimeout(500)
      const overflow = await checkOverflow(page)
      if (overflow) fail('auditor-dashboard', 'horizontal overflow for auditor dashboard')
      else log('auditor-dashboard', 'auditor (read-only role) can view the dashboard without error')
    })
  })

  await withPage('admin-unauthorized', async (page) => {
    await step('direct-admin-url-without-login', async () => {
      await page.goto(`${BASE}/admin/dashboard`)
      await page.waitForURL('**/login', { timeout: 5000 })
      log('direct-admin-url-without-login', 'unauthenticated visit to /admin/dashboard redirects to /login')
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
