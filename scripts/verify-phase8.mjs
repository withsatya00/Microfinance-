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
async function apiPost(token, path, body) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body ?? {}),
  })
  return { status: res.status, body: await res.json().catch(() => null) }
}
async function apiPatch(token, path, body) {
  const res = await fetch(`${API}${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body ?? {}),
  })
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
    log('responsive', `${name} @ ${vp.name}: overflow=${overflow}`)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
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
  const customerToken = await apiLogin('customer')
  const adminToken = await apiLogin('admin')

  const sheet = await apiGet(officerToken, '/officer/collections/sheet')
  const partialLoan = sheet.body.data.find((r) => r.amount === 7061)
  const advanceLoan = sheet.body.data.find((r) => r.amount === 4634)
  log('setup', `partial test loan: ${partialLoan.loanId} (due ${partialLoan.amount})`)
  log('setup', `advance test loan: ${advanceLoan.loanId} (due ${advanceLoan.amount})`)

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

  // ========== OFFICER FLOWS ==========
  await withPage('officer', async (page) => {
    await step('officer-login', async () => {
      await loginUI(page, 'officer', 'Field Officer')
      log('officer', 'logged in')
    })

    await step('responsive-collections', () =>
      checkResponsive(page, 'officer-collections', `${BASE}/officer/collections`, 'Collections'),
    )

    await step('dashboard-metrics', async () => {
      const dueCardVisible = await page.getByText('Due Today').isVisible().catch(() => false)
      if (!dueCardVisible) fail('dashboard', 'Due Today metric card not visible')
      else log('dashboard', 'dashboard metric cards visible')
    })

    await step('partial-payment', async () => {
      await page.goto(`${BASE}/officer/collections`)
      await page.waitForSelector('text=Collect Payment', { timeout: 8000 })
      const collectButtons = page.getByRole('button', { name: 'Collect Payment' })
      const count = await collectButtons.count()
      if (count === 0) {
        fail('payment', 'No "Collect Payment" buttons found on Collections page')
        return
      }
      await collectButtons.first().click()
      await page.waitForSelector('text=Confirm Collection', { timeout: 5000 })
      await page.locator('input[type="number"]').fill('1000')
      await page.getByRole('button', { name: /^Confirm Collection$/ }).click()
      await page.waitForSelector('text=Collection Recorded', { timeout: 8000 })
      log('payment', 'partial payment recorded and success banner shown')
    })

    await step('duplicate-submission', async () => {
      await page.goto(`${BASE}/officer/collections`)
      await page.waitForSelector('text=Collect Payment', { timeout: 8000 })
      const collectButtons = page.getByRole('button', { name: 'Collect Payment' })
      if ((await collectButtons.count()) === 0) {
        log('duplicate', 'no collectible row available (skipped)')
        return
      }
      await collectButtons.first().click()
      await page.waitForSelector('text=Confirm Collection', { timeout: 5000 })
      const before = (await apiGet(officerToken, '/officer/collections/dashboard')).body.data.collectedTodayCount
      const confirmBtn = page.getByRole('button', { name: /^Confirm Collection$/ })
      // Fire both clicks back-to-back without awaiting navigation/actionability in
      // between, to pressure-test whether a rapid double-click can double-submit.
      await Promise.allSettled([confirmBtn.click({ timeout: 2000 }), confirmBtn.click({ timeout: 2000 })])
      await page.waitForTimeout(1500)
      const after = (await apiGet(officerToken, '/officer/collections/dashboard')).body.data.collectedTodayCount
      const delta = after - before
      log('duplicate', `rapid double-click: collectedTodayCount before=${before} after=${after} delta=${delta}`)
      if (delta > 1) fail('duplicate', `Rapid double-click on Confirm Collection created ${delta} payments instead of 1`)
    })

    await step('loan-ledger-load', () =>
      checkResponsive(page, 'officer-ledger', `${BASE}/officer/loans/${advanceLoan.loanId}/ledger`, 'Ledger Entries'),
    )

    await step('advance-payment', async () => {
      await page.goto(`${BASE}/officer/collections`)
      await page.waitForSelector('text=Collect Payment', { timeout: 8000 })
      const cards = page.locator('div.flex.flex-wrap.items-center.justify-between.gap-3')
      const n = await cards.count()
      let targetCard = null
      for (let i = 0; i < n; i++) {
        const text = await cards.nth(i).textContent()
        if (text && text.includes('4,634')) {
          targetCard = cards.nth(i)
          break
        }
      }
      if (!targetCard) {
        fail('payment', 'Could not find a collectible row for advance-payment test')
        return
      }
      await targetCard.getByRole('button', { name: 'Collect Payment' }).click()
      await page.waitForSelector('text=Confirm Collection', { timeout: 5000 })
      await page.locator('input[type="number"]').fill(String(advanceLoan.amount * 2))
      await page.getByRole('button', { name: /^Confirm Collection$/ }).click()
      await page.waitForSelector('text=Collection Recorded', { timeout: 8000 })
      const typeText = await page.locator('dd').allTextContents()
      log('payment', `advance payment recorded; receipt fields: ${JSON.stringify(typeText)}`)
      if (!typeText.some((t) => t === 'Advance')) fail('payment', `Expected payment type "Advance" in receipt, got ${JSON.stringify(typeText)}`)
    })

    await step('late-charge-apply-waive', async () => {
      await page.goto(`${BASE}/officer/loans/${partialLoan.loanId}/ledger`)
      await page.waitForSelector('text=Ledger Entries', { timeout: 8000 })
      await page.getByRole('button', { name: 'Apply Late Charge' }).click()
      await page.waitForSelector('text=Apply Late Charge')
      await page.locator('input[type="number"]').fill('150')
      await page.locator('textarea').fill('Verification run: overdue test charge.')
      await page.getByRole('button', { name: 'Apply Charge' }).click()
      await page.waitForTimeout(1000)
      const waiveBtn = page.getByRole('button', { name: 'Waive' }).first()
      if (!(await waiveBtn.isVisible().catch(() => false))) {
        fail('lateCharge', 'Applied late charge did not appear with a Waive action')
        return
      }
      await waiveBtn.click()
      await page.waitForSelector('text=Waive Late Charge')
      const waiveSubmit = page.getByRole('button', { name: 'Waive Charge' })
      if (!(await waiveSubmit.isDisabled())) fail('lateCharge', 'Waive submit should be disabled with an empty reason')
      await page.locator('textarea').fill('Verification run: waived for test.')
      await waiveSubmit.click()
      await page.waitForTimeout(1000)
      log('lateCharge', 'apply + waive cycle completed, empty-reason gating confirmed')
    })

    await step('promise-to-pay', async () => {
      await page.getByRole('button', { name: 'Record Promise to Pay' }).click()
      await page.waitForSelector('text=Record Promise to Pay')
      const promiseSubmit = page.getByRole('button', { name: 'Save Promise' })
      if (!(await promiseSubmit.isDisabled())) fail('promise', 'Save Promise should be disabled with empty fields')
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
      await page.locator('input[type="date"]').fill(tomorrow)
      await page.locator('input[type="number"]').fill('500')
      await promiseSubmit.click()
      await page.waitForTimeout(1000)
      log('promise', 'promise-to-pay recorded via UI, empty-field gating confirmed')
    })

    await step('reversal', async () => {
      const reverseBtn = page.getByRole('button', { name: 'Reverse' }).first()
      if (!(await reverseBtn.isVisible().catch(() => false))) {
        log('reversal', 'no recorded payment row with Reverse action found on this loan (skipped)')
        return
      }
      await reverseBtn.click()
      await page.waitForSelector('text=Reverse Payment')
      const reverseSubmit = page.getByRole('button', { name: 'Reverse Payment' }).last()
      if (!(await reverseSubmit.isDisabled())) fail('reversal', 'Reverse submit should be disabled with an empty reason')
      await page.locator('textarea').fill('Verification run: test reversal.')
      await reverseSubmit.click()
      await page.waitForTimeout(1000)
      log('reversal', 'reversal flow completed, empty-reason gating confirmed')
    })

    await step('responsive-reports', () =>
      checkResponsive(page, 'officer-reports', `${BASE}/officer/collections/reports`, 'Collection Efficiency'),
    )

    await step('csv-export', async () => {
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 8000 }),
        page.getByRole('button', { name: 'Export CSV' }).click(),
      ])
      log('csv', `CSV export triggered download: ${download.suggestedFilename()}`)
    })

    await step('pdf-receipt-download', async () => {
      await page.goto(`${BASE}/officer/loans/${partialLoan.loanId}/ledger`)
      await page.waitForSelector('text=Payments', { timeout: 8000 })
      const paymentRows = page.locator('div.flex.flex-wrap.items-center.justify-between.gap-3.rounded-lg')
      const rowCount = await paymentRows.count()
      let pdfDownloaded = false
      for (let i = 0; i < rowCount; i++) {
        const btn = paymentRows.nth(i).locator('button').first()
        if (await btn.isVisible().catch(() => false)) {
          const [dl] = await Promise.all([
            page.waitForEvent('download', { timeout: 4000 }).catch(() => null),
            btn.click(),
          ])
          if (dl) {
            pdfDownloaded = true
            log('pdf', `receipt PDF downloaded: ${dl.suggestedFilename()}`)
            break
          }
        }
      }
      if (!pdfDownloaded) fail('pdf', 'Could not trigger a receipt PDF download from the Loan Ledger payments list')
    })

    await step('authz-admin-only', async () => {
      const deposits = await apiGet(adminToken, '/admin/cash-deposits?status=submitted')
      if (!deposits.body?.data?.length) {
        log('authz', 'no submitted cash deposit available to test reconciliation authz (skipped)')
        return
      }
      const depositId = deposits.body.data[0].id
      const asOfficer = await apiPatch(officerToken, `/admin/cash-deposits/${depositId}/reconcile`, { status: 'reconciled' })
      if (asOfficer.status !== 403) {
        fail('authz', `Officer was able to call admin cash-deposit reconciliation (status ${asOfficer.status}, expected 403)`)
      } else {
        log('authz', 'officer correctly blocked (403) from admin cash-deposit reconciliation')
      }
    })

    await step('authz-ownership', async () => {
      const ghostLoan = await apiPost(officerToken, '/officer/loans/not-a-real-loan-id/collect', { amount: 100, mode: 'cash' })
      if (ghostLoan.status !== 404) fail('authz', `Officer collect on unowned/missing loan returned ${ghostLoan.status}, expected 404`)
      const ghostReverse = await apiPost(officerToken, '/officer/payments/not-a-real-payment-id/reverse', { reason: 'x' })
      if (ghostReverse.status !== 404) fail('authz', `Officer reverse on unowned/missing payment returned ${ghostReverse.status}, expected 404`)
      log('authz', 'officer correctly blocked (404) from acting on unowned/missing loan and payment ids')
    })

    await step('authz-cross-role', async () => {
      const customerAsOfficer = await apiGet(customerToken, '/officer/collections/dashboard')
      if (customerAsOfficer.status !== 403) fail('authz', `Customer token on officer dashboard returned ${customerAsOfficer.status}, expected 403`)
      const customerAsAdmin = await apiGet(customerToken, '/admin/cash-deposits')
      if (customerAsAdmin.status !== 403) fail('authz', `Customer token on admin cash-deposits returned ${customerAsAdmin.status}, expected 403`)
      log('authz', 'customer correctly blocked from officer and admin endpoints')
    })
  })

  // ========== CUSTOMER FLOWS ==========
  await withPage('customer', async (page) => {
    await step('customer-login', async () => {
      await loginUI(page, 'customer', 'Customer')
      log('customer', 'logged in')
    })

    await step('responsive-payments', () =>
      checkResponsive(page, 'customer-payments', `${BASE}/customer/payments`, 'Payments'),
    )

    await step('customer-partial-payment', async () => {
      const payBtn = page.getByRole('button', { name: 'Pay EMI Now' })
      if (!(await payBtn.isVisible().catch(() => false))) {
        log('customerPayment', 'no payable EMI available on dashboard loan (skipped)')
        return
      }
      await payBtn.click({ timeout: 5000 })
      await page.waitForSelector('text=Confirm EMI Payment', { timeout: 5000 })
      await page.locator('select').selectOption('cash', { timeout: 5000 })
      const amountInput = page.locator('input[type="number"]')
      const currentVal = await amountInput.inputValue()
      await amountInput.fill(String(Math.max(1, Math.floor(Number(currentVal) / 2))))
      await page.screenshot({ path: 'verify-screenshots/debug-customer-modal.png' })
      const confirmBtn = page.getByRole('button', { name: /^Confirm Payment$/ })
      await confirmBtn.waitFor({ state: 'visible', timeout: 5000 })
      await confirmBtn.click({ timeout: 8000 })
      await page.waitForSelector('text=Payment Successful', { timeout: 8000 })
      const [dl] = await Promise.all([
        page.waitForEvent('download', { timeout: 6000 }).catch(() => null),
        page.getByRole('button', { name: 'Download Receipt' }).click(),
      ])
      if (!dl) fail('customerPayment', 'Receipt download button did not trigger a download')
      else log('customerPayment', `partial payment + receipt download OK: ${dl.suggestedFilename()}`)
    })

    await step('customer-loan-detail', async () => {
      const loans = await apiGet(customerToken, '/customer/loans')
      const activeLoan = loans.body.data.find((l) => l.status === 'active') ?? loans.body.data[0]
      if (!activeLoan) return
      await checkResponsive(page, 'customer-loandetail', `${BASE}/customer/loans/${activeLoan.id}`, 'Loan Summary')
      const ledgerBtn = page.getByRole('button', { name: /View Loan Ledger/ })
      if (await ledgerBtn.isVisible().catch(() => false)) {
        await ledgerBtn.click()
        await page.waitForSelector('text=Loan Ledger', { timeout: 8000 })
        log('customerLedger', 'ledger modal opened successfully')
      } else {
        fail('customerLedger', 'View Loan Ledger button not found on Loan Detail')
      }
    })

    await step('customer-error-state', async () => {
      await page.goto(`${BASE}/customer/loans/not-a-real-loan-id-at-all`)
      await page.waitForTimeout(1200)
      const errorVisible = await page.getByText(/not found|could not|error/i).first().isVisible().catch(() => false)
      if (!errorVisible) fail('errorState', 'No visible error state for a nonexistent loan id')
      else log('errorState', 'error state rendered correctly for a bad loan id')
    })

    await step('customer-authz', async () => {
      const res = await apiPost(customerToken, `/officer/loans/${partialLoan.loanId}/late-charges`, {
        amount: 100,
        reason: 'should be blocked',
      })
      if (res.status !== 403) fail('authz', `Customer token applying a late charge returned ${res.status}, expected 403`)
      else log('authz', 'customer correctly blocked (403) from applying a late charge')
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
