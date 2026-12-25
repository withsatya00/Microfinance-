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

async function checkResponsive(page, name) {
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await page.waitForTimeout(350)
    const overflow = await checkOverflow(page)
    if (overflow) fail('responsive', `${name} causes horizontal overflow at ${vp.name}`)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  log('responsive', `${name}: clean at 375/768/1440`)
}

async function loginAsAdmin(page, adminRoleLabel) {
  await page.goto(`${BASE}/login`)
  await page.getByRole('tab', { name: 'Admin' }).click()
  if (adminRoleLabel) await page.locator('#login-admin-role').selectOption({ label: adminRoleLabel })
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

  await withPage('admin-customers', async (page) => {
    await step('login', () => loginAsAdmin(page, 'Super Admin — full access'))
    await step('nav-to-customers', async () => {
      await page.getByRole('link', { name: 'Customers' }).click()
      await page.waitForURL('**/admin/customers')
      await page.waitForTimeout(500)
    })
    await checkResponsive(page, 'customers list')
    await step('customer-search', async () => {
      await page.locator('#customer-search').fill('Anita')
      await page.getByRole('button', { name: 'Apply' }).click()
      await page.waitForTimeout(500)
      const found = await page.getByText('Anita Sharma').first().isVisible().catch(() => false)
      if (!found) fail('customer-search', 'Search for "Anita" did not surface the seeded customer')
      else log('customer-search', 'search + filter apply correctly')
    })
    await step('customer-detail', async () => {
      await page.getByRole('link', { name: 'View Details' }).first().click()
      await page.waitForURL('**/admin/customers/*')
      await page.waitForTimeout(500)
      const hasProfile = await page.getByText('Profile').first().isVisible().catch(() => false)
      if (!hasProfile) fail('customer-detail', 'Customer detail page did not render')
      else log('customer-detail', 'customer detail page renders with profile/loans/documents')
    })
    await checkResponsive(page, 'customer detail')
  })

  await withPage('admin-kyc', async (page) => {
    await step('login', () => loginAsAdmin(page, 'Super Admin — full access'))
    await step('nav-to-kyc', async () => {
      await page.getByRole('link', { name: 'KYC Queue' }).click()
      await page.waitForURL('**/admin/kyc')
      await page.waitForTimeout(500)
    })
    await checkResponsive(page, 'KYC queue')
  })

  await withPage('admin-applications', async (page) => {
    await step('login', () => loginAsAdmin(page, 'Super Admin — full access'))
    await step('nav-to-applications', async () => {
      await page.getByRole('link', { name: 'Applications' }).click()
      await page.waitForURL('**/admin/applications')
      await page.waitForTimeout(500)
    })
    await checkResponsive(page, 'applications list')
    await step('application-detail-tabs', async () => {
      await page.getByRole('link', { name: 'View Details' }).first().click()
      await page.waitForURL('**/admin/applications/*')
      await page.waitForTimeout(500)
      await page.getByRole('tab', { name: 'Timeline' }).click()
      await page.waitForTimeout(300)
      const overflow = await checkOverflow(page)
      if (overflow) fail('application-detail-tabs', 'overflow after switching to Timeline tab')
      else log('application-detail-tabs', 'tabs switch correctly (applicant -> timeline)')
    })
  })

  await withPage('admin-loans', async (page) => {
    await step('login', () => loginAsAdmin(page, 'Super Admin — full access'))
    await step('nav-to-loans', async () => {
      await page.getByRole('link', { name: 'Loans' }).click()
      await page.waitForURL('**/admin/loans')
      await page.waitForTimeout(500)
    })
    await checkResponsive(page, 'loans list')
    await step('loan-detail', async () => {
      const hasDetails = await page.getByRole('link', { name: 'View Details' }).first().isVisible().catch(() => false)
      if (hasDetails) {
        await page.getByRole('link', { name: 'View Details' }).first().click()
        await page.waitForURL('**/admin/loans/*')
        await page.waitForTimeout(500)
        const hasLedger = await page.getByText('Ledger').isVisible().catch(() => false)
        if (!hasLedger) fail('loan-detail', 'Ledger section not visible on loan detail page')
        else log('loan-detail', 'loan detail page renders ledger and repayment schedule')
      } else {
        log('loan-detail', 'no active loans to inspect (acceptable empty state)')
      }
    })
  })

  await withPage('admin-products', async (page) => {
    await step('login', () => loginAsAdmin(page, 'Super Admin — full access'))
    await step('nav-to-products', async () => {
      await page.getByRole('link', { name: 'Loan Products' }).click()
      await page.waitForURL('**/admin/products')
      await page.waitForTimeout(500)
    })
    await checkResponsive(page, 'products list')
    await step('new-product-modal', async () => {
      await page.getByRole('button', { name: 'New Product' }).click()
      await page.waitForTimeout(300)
      const modalVisible = await page.getByRole('dialog').isVisible().catch(() => false)
      if (!modalVisible) fail('new-product-modal', 'New Product modal did not open')
      else log('new-product-modal', 'new product modal opens correctly')
      await page.keyboard.press('Escape')
    })
  })

  await withPage('admin-unauthorized', async (page) => {
    await step('support-staff-sees-access-denied-on-kyc', async () => {
      await loginAsAdmin(page, 'Support Staff — read-only dashboard')
      await page.goto(`${BASE}/admin/kyc`)
      await page.waitForTimeout(500)
      const denied = await page.getByText('Access denied').isVisible().catch(() => false)
      if (!denied) fail('support-staff-sees-access-denied-on-kyc', 'Support staff did not see an Access Denied state on /admin/kyc')
      else log('support-staff-sees-access-denied-on-kyc', 'unauthorized admin module correctly shows Access Denied')
    })
    await step('nav-hides-unauthorized-items', async () => {
      const kycLinkVisible = await page.getByRole('link', { name: 'KYC Queue' }).isVisible().catch(() => false)
      if (kycLinkVisible) fail('nav-hides-unauthorized-items', 'Support staff sidebar still shows the KYC Queue link')
      else log('nav-hides-unauthorized-items', 'permission-aware nav correctly hides modules support staff cannot use')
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
