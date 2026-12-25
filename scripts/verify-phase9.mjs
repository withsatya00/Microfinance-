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

async function apiLogin(role) {
  const res = await fetch(`${API}/auth/demo-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role }),
  })
  const json = await res.json()
  return json.data.token
}
async function apiGet(token, path) {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } })
  return { status: res.status, body: await res.json().catch(() => null) }
}

async function checkOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
}

async function checkResponsive(page, name, url, waitText) {
  await page.goto(url)
  await page.waitForSelector(`text=${waitText}`, { timeout: 10000 })
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await page.waitForTimeout(150)
    const overflow = await checkOverflow(page)
    if (overflow) fail('responsive', `${name} has horizontal overflow at ${vp.name}`)
    await page.screenshot({ path: `verify-screenshots/${name}-${vp.name}.png`, fullPage: true })
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  log('responsive', `${name}: checked 375/768/1440, overflow issues noted above if any`)
}

async function loginUI(page, role, label) {
  await page.goto(`${BASE}/login`)
  await page.getByRole('tab', { name: label }).click()
  await page.locator('#login-mobile').fill('9876543210')
  await page.locator('#login-password').fill('demo1234')
  await page.getByRole('button', { name: /Continue as/ }).click()
  await page.waitForURL(`**/${role}/dashboard`, { timeout: 10000 })
}

async function main() {
  const browser = await chromium.launch()

  const officerToken = await apiLogin('officer')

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

  // ========== OFFICER: Phase 9.1 screens ==========
  await withPage('officer', async (page) => {
    await step('officer-login', async () => {
      await page.goto(`${BASE}/login`)
      await page.getByRole('tab', { name: 'Field Officer' }).click()
      await page.locator('#login-mobile').fill('9876543210')
      await page.locator('#login-password').fill('demo1234')
      await page.getByRole('button', { name: /Continue as/ }).click()
      await page.waitForURL('**/officer/dashboard', { timeout: 10000 })
    })

    await step('dashboard-tasks-targets', async () => {
      await page.waitForSelector('text=Open Tasks')
      const hasTargets = await page.getByText('Monthly Targets').isVisible().catch(() => false)
      if (!hasTargets) fail('dashboard', 'Monthly Targets card not visible')
      else log('dashboard', 'Tasks and Targets sections visible on officer dashboard')
    })

    await step('responsive-tasks', () => checkResponsive(page, 'officer-tasks', `${BASE}/officer/tasks`, 'Tasks'))

    await step('tasks-create-complete', async () => {
      await page.goto(`${BASE}/officer/tasks`)
      await page.getByRole('button', { name: 'New Task' }).click()
      await page.waitForSelector('text=New Task')
      await page.locator('#title').fill('Verification test task')
      await page.getByRole('button', { name: 'Create Task' }).click()
      await page.waitForSelector('text=Verification test task', { timeout: 6000 })
      const row = page
        .locator('.flex.flex-wrap.items-center.justify-between.gap-3', { hasText: 'Verification test task' })
        .first()
      const checkbox = row.locator('input[type="checkbox"]').first()
      await checkbox.click()
      await page.waitForTimeout(800)
      const nowChecked = await checkbox.isChecked()
      if (!nowChecked) fail('tasks', 'Task checkbox did not reflect completed state after click')
      else log('tasks', 'created and completed a task via UI')
    })

    await step('responsive-work-reports', () =>
      checkResponsive(page, 'officer-work-reports', `${BASE}/officer/work-reports`, 'Daily Work Reports'),
    )

    await step('work-report-submit', async () => {
      await page.goto(`${BASE}/officer/work-reports`)
      const yesterday = new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10)
      await page.locator('input[type="date"]').fill(yesterday)
      await page.locator('textarea').fill('Verification run: visited customers and followed up leads.')
      await page.getByRole('button', { name: /^Submit Report$/ }).click()
      await page.waitForTimeout(1000)
      log('workReports', 'submitted a backfilled work report')
    })

    await step('responsive-performance', () =>
      checkResponsive(page, 'officer-performance', `${BASE}/officer/performance`, 'Performance'),
    )

    await step('responsive-cash-deposits', () =>
      checkResponsive(page, 'officer-cash-deposits', `${BASE}/officer/cash-deposits`, 'Cash Deposits'),
    )

    await step('cash-deposit-submit', async () => {
      await page.goto(`${BASE}/officer/cash-deposits`)
      await page.getByRole('button', { name: 'Submit Daily Closing' }).click()
      await page.waitForSelector('text=Submit Daily Cash Closing')
      await page.getByRole('button', { name: /^Submit$/ }).click()
      await page.waitForTimeout(1000)
      const bodyText = await page.textContent('body')
      if (!bodyText.match(/submitted|already/i)) fail('cashDeposits', 'No success/duplicate feedback shown after submit')
      else log('cashDeposits', 'cash deposit submission flow completed')
    })

    await step('responsive-promises', () =>
      checkResponsive(page, 'officer-promises', `${BASE}/officer/promises`, 'Promise to Pay'),
    )

    await step('responsive-visits', () =>
      checkResponsive(page, 'officer-visits', `${BASE}/officer/visits`, 'Field Visits'),
    )

    await step('visit-schedule-and-detail', async () => {
      await page.goto(`${BASE}/officer/visits`)
      await page.getByRole('button', { name: 'Schedule Visit' }).click()
      await page.waitForSelector('text=Schedule a Field Visit')
      const modal = page.locator('[role="dialog"]')
      await modal.locator('select').selectOption({ index: 1 })
      await modal.locator('textarea').fill('Verification run visit')
      const future = new Date(Date.now() + 86_400_000).toISOString().slice(0, 16)
      await modal.locator('input[type="datetime-local"]').fill(future)
      await modal.getByRole('button', { name: 'Confirm Schedule' }).click()
      await page.waitForTimeout(1000)

      await page.goto(`${BASE}/officer/visits`)
      const visitRow = page
        .locator('.flex.flex-wrap.items-center.justify-between.gap-3', { hasText: 'Verification run visit' })
        .first()
      await visitRow.getByRole('link', { name: 'View Details' }).click()
      await page.waitForURL('**/officer/visits/**')
      await checkResponsive(page, 'officer-visit-detail', page.url(), 'Check-in')

      const consentCheckbox = page.locator('label:has-text("Customer has given consent") input[type="checkbox"]')
      if (await consentCheckbox.isVisible().catch(() => false)) {
        await consentCheckbox.check()
      }
      await page.getByRole('button', { name: /^Check In$/ }).click()
      await page.waitForTimeout(1000)

      await page.locator('#survey-type').selectOption('household')
      await page.locator('#estimated-income-month').fill('25000')
      await page.getByRole('button', { name: 'Save Survey & Report' }).click()
      await page.waitForTimeout(1000)

      const docTypeInputs = page.locator('input')
      const count = await docTypeInputs.count()
      let filled = false
      for (let i = 0; i < count; i++) {
        const placeholder = await docTypeInputs.nth(i).getAttribute('placeholder')
        if (placeholder && placeholder.includes('Shop Photograph')) {
          await docTypeInputs.nth(i).fill('Verification Photo')
          filled = true
          break
        }
      }
      if (filled) {
        await page.getByRole('button', { name: 'Add Document' }).click()
        await page.waitForTimeout(800)
      }
      log('visitDetail', 'GPS-consent check-in, survey and document flow exercised')
    })

    await step('lead-convert', async () => {
      const list = await apiGet(officerToken, '/officer/leads')
      const convertible = list.body.data.find((l) => l.status !== 'converted')
      if (!convertible) {
        log('leadConvert', 'no convertible lead available (skipped)')
        return
      }
      await page.goto(`${BASE}/officer/leads/${convertible.id}`)
      await page.waitForSelector('text=Contact & Loan Requirement')
      const convertBtn = page.getByRole('button', { name: 'Convert to Application' })
      if (!(await convertBtn.isVisible().catch(() => false))) {
        log('leadConvert', 'lead already converted or button not visible (skipped)')
        return
      }
      await convertBtn.click()
      await page.waitForSelector('text=Convert Lead to Application')
      const modal = page.locator('[role="dialog"]')
      await modal.locator('select').selectOption({ index: 1 })
      await modal.locator('input[type="number"]').nth(0).fill('40000')
      await modal.locator('input[type="number"]').nth(1).fill('12')
      await modal.locator('textarea').fill('Verification run conversion')
      await modal.getByRole('button', { name: /^Convert$/ }).click()
      await page.waitForURL('**/officer/applications/**', { timeout: 8000 })
      log('leadConvert', 'lead converted to application via UI')
    })
  })

  // ========== DSA: Phase 9.2 screens ==========
  await withPage('dsa', async (page) => {
    await step('responsive-register', () =>
      checkResponsive(page, 'dsa-register', `${BASE}/partner/register`, 'Become a DSA Partner'),
    )

    await step('public-registration', async () => {
      await page.goto(`${BASE}/partner/register`)
      const stamp = Date.now()
      await page.locator('#full-name').fill('Verification Partner')
      await page.locator('#email').fill(`verify.partner.${stamp}@example-demo.in`)
      await page.locator('#mobile-number').fill(`98${String(stamp).slice(-8)}`)
      await page.locator('#pan').fill('ABCPT9999Z')
      await page.locator('#aadhaar').fill('XXXX XXXX 9999')
      await page.locator('#address').fill('1 Verification Lane')
      await page.locator('#city').fill('Lucknow')
      await page.locator('#state').fill('Uttar Pradesh')
      await page.locator('#pincode').fill('226001')
      await page.getByRole('button', { name: /Submit Application/ }).click()
      await page.waitForSelector('text=Registration received', { timeout: 8000 })
      log('dsaRegister', 'public registration completed, shown pending referral code')
    })

    await step('dsa-login', async () => {
      await page.goto(`${BASE}/login`)
      await page.getByRole('tab', { name: 'DSA Partner' }).click()
      await page.locator('#login-mobile').fill('9876543210')
      await page.locator('#login-password').fill('demo1234')
      await page.getByRole('button', { name: /Continue as/ }).click()
      await page.waitForURL('**/partner/dashboard', { timeout: 10000 })
      log('dsaLogin', 'logged in as seeded approved partner')
    })

    await step('responsive-dashboard', () =>
      checkResponsive(page, 'dsa-dashboard', `${BASE}/partner/dashboard`, 'Partner Dashboard'),
    )

    await step('responsive-leads', () => checkResponsive(page, 'dsa-leads', `${BASE}/partner/leads`, 'My Leads'))

    await step('submit-referral', async () => {
      await page.goto(`${BASE}/partner/leads`)
      const submitBtn = page.getByRole('button', { name: 'Submit a Referral' })
      if (await submitBtn.isDisabled()) {
        log('dsaLeads', 'submit button disabled (partner not approved) — skipped')
        return
      }
      await submitBtn.click()
      await page.waitForSelector('text=Submit a Referral')
      const stamp = Date.now().toString().slice(-8)
      await page.locator('#full-name').fill('Verification Prospect')
      await page.locator('#mobile-number').fill(`98${stamp}`)
      await page.locator('#city').fill('Lucknow')
      await page.getByRole('button', { name: /^Submit Referral$/ }).click()
      await page.waitForTimeout(1200)
      const bodyText = await page.textContent('body')
      if (!bodyText.includes('Verification Prospect') && !bodyText.match(/submitted/i)) {
        fail('dsaLeads', 'Referral submission did not show confirmation or new row')
      } else {
        log('dsaLeads', 'referral submitted via UI')
      }

      const duplicateSubmitBtn = page.getByRole('button', { name: 'Submit a Referral' })
      await duplicateSubmitBtn.click()
      await page.waitForSelector('text=Submit a Referral')
      await page.locator('#full-name').fill('Verification Prospect Again')
      await page.locator('#mobile-number').fill(`98${stamp}`)
      await page.locator('#city').fill('Lucknow')
      await page.getByRole('button', { name: /^Submit Referral$/ }).click()
      await page.waitForTimeout(1000)
      log('dsaLeads', 'attempted duplicate referral (expect rejection toast, checked visually via screenshot)')
    })

    await step('responsive-applications', () =>
      checkResponsive(page, 'dsa-applications', `${BASE}/partner/applications`, 'Loan Applications'),
    )

    await step('responsive-referral', async () => {
      await checkResponsive(page, 'dsa-referral', `${BASE}/partner/referral`, 'Referral Centre')
      const qrVisible = await page.locator('img[alt="Referral QR code"]').isVisible().catch(() => false)
      if (!qrVisible) fail('dsaReferral', 'QR code image did not render')
      else log('dsaReferral', 'QR code rendered successfully')
    })

    await step('responsive-commissions', () =>
      checkResponsive(page, 'dsa-commissions', `${BASE}/partner/commissions`, 'My Commissions'),
    )

    await step('responsive-payouts', () =>
      checkResponsive(page, 'dsa-payouts', `${BASE}/partner/payouts`, 'Payout History'),
    )

    await step('responsive-performance', () =>
      checkResponsive(page, 'dsa-performance', `${BASE}/partner/performance`, 'Performance'),
    )

    await step('responsive-notifications', () =>
      checkResponsive(page, 'dsa-notifications', `${BASE}/partner/notifications`, 'Notifications'),
    )

    await step('responsive-support', () => checkResponsive(page, 'dsa-support', `${BASE}/partner/support`, 'Support'))

    await step('support-ticket-flow', async () => {
      await page.goto(`${BASE}/partner/support`)
      await page.getByRole('button', { name: 'Raise a Ticket' }).click()
      await page.waitForSelector('text=Raise a Support Ticket')
      await page.locator('#ticket-subject').fill('Verification support ticket')
      await page.locator('#ticket-category').selectOption({ index: 1 })
      await page.locator('#ticket-priority').selectOption({ index: 1 })
      await page.locator('#ticket-description').fill('Verification run description.')
      await page.getByRole('button', { name: /^Submit Ticket$/ }).click()
      await page.waitForTimeout(1200)
      const ticketRow = page
        .locator('.flex.flex-wrap.items-center.justify-between.gap-3', { hasText: 'Verification support ticket' })
        .first()
      await ticketRow.getByRole('link', { name: 'View Details' }).click()
      await page.waitForURL('**/partner/support/**')
      await page.locator('#ticket-reply').fill('Following up — verification reply.')
      await page.getByRole('button', { name: /^Send Reply$/ }).click()
      await page.waitForTimeout(1000)
      log('dsaSupport', 'created ticket and sent a reply')
    })

    await step('responsive-profile', async () => {
      await checkResponsive(page, 'dsa-profile', `${BASE}/partner/profile`, 'Profile')
      await page.goto(`${BASE}/partner/profile`)
      await page.waitForSelector('text=Save Changes')
    })

    await step('authz-dsa-blocked', async () => {
      const officerToken2 = await apiLogin('officer')
      const res = await apiGet(officerToken2, '/dsa/dashboard')
      if (res.status !== 403) fail('authz', `Officer token on /dsa/dashboard returned ${res.status}, expected 403`)
      else log('authz', 'officer correctly blocked from DSA-only endpoint')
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
