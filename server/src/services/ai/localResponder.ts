import * as tools from './tools.js'
import { t, type ChatLanguage } from './i18n.js'

function inr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

export interface LocalResponderInput {
  role: 'public' | 'customer' | 'officer' | 'dsa'
  text: string
  scopeId: string | null // customerId / officerId / partnerId — null for public
  language: ChatLanguage
}

export interface LocalResponderResult {
  reply: string
  intent: string
  toolUsed: string
}

type Handler = (input: LocalResponderInput) => Promise<LocalResponderResult | null>

// ---------- Public ----------

const publicHandlers: { intent: string; pattern: RegExp; handler: Handler }[] = [
  {
    intent: 'emi_calculation',
    pattern: /\b(emi|installment)\b.*\b(calculat|estimate|how much)\b|\bcalculat.*emi\b/i,
    handler: async ({ text }) => {
      const amountMatch = text.match(/(\d[\d,]*)\s*(?:rs|rupees|₹)?/)
      const principal = amountMatch ? Number(amountMatch[1]!.replace(/,/g, '')) : 100_000
      const result = tools.toolCalculateEmi(principal, 20, 24)
      return {
        intent: 'emi_calculation',
        toolUsed: 'toolCalculateEmi',
        reply: `For an indicative loan of ${inr(principal)} at ~20% p.a. over 24 months, the estimated EMI is about ${inr(result.emi)} per month (total interest ≈ ${inr(result.totalInterest)}). Use the EMI Calculator page for a precise estimate with your own rate and tenure.`,
      }
    },
  },
  {
    intent: 'eligibility',
    pattern: /\belig(ible|ibility)\b/i,
    handler: async () => ({
      intent: 'eligibility',
      toolUsed: 'toolCheckEligibility',
      reply:
        'Eligibility is an indicative check based on your monthly income, existing obligations and age (21–60). Try the Eligibility Checker page with your numbers for an instant indicative estimate — this demo never makes a real credit decision.',
    }),
  },
  {
    intent: 'products',
    pattern: /\b(products?|loan types?|what loans|business loan|personal loan|gold loan)\b/i,
    handler: async () => {
      const products = await tools.toolListProducts()
      const list = products.map((p) => `${p.name} (${inr(p.loanAmountMin)}–${inr(p.loanAmountMax)})`).join(', ')
      return {
        intent: 'products',
        toolUsed: 'toolListProducts',
        reply: `We offer: ${list}. Visit the Products page for full details on each.`,
      }
    },
  },
  {
    intent: 'application_navigation',
    pattern: /\bhow (do|to) (i|you) apply\b|\bapply for a loan\b|\bwhere.*apply\b/i,
    handler: async () => ({
      intent: 'application_navigation',
      toolUsed: 'none',
      reply:
        'Go to the Apply page or any product page and click "Apply Now". Once logged in as a customer you can track your application status from your dashboard.',
    }),
  },
]

// ---------- Customer ----------

const customerHandlers: { intent: string; pattern: RegExp; handler: Handler }[] = [
  {
    intent: 'application_status',
    pattern: /\b(application|loan)\b.*\bstatus\b|\bstatus\b.*\b(application|loan)\b/i,
    handler: async ({ scopeId }) => {
      const applications = await tools.toolGetMyApplications(scopeId!)
      if (applications.length === 0) return { intent: 'application_status', toolUsed: 'toolGetMyApplications', reply: 'You have no loan applications on record yet.' }
      const lines = applications.map((a) => `${a.referenceCode} (${a.product.name}): ${a.currentStage.replace(/_/g, ' ')}`).join('; ')
      return { intent: 'application_status', toolUsed: 'toolGetMyApplications', reply: `Your application status: ${lines}.` }
    },
  },
  {
    intent: 'outstanding_balance',
    pattern: /\boutstanding\b|\bbalance\b|\bhow much.*(owe|left|pending)\b/i,
    handler: async ({ scopeId }) => {
      const loans = await tools.toolGetMyLoans(scopeId!)
      const active = loans.filter((l) => l.status === 'active')
      if (active.length === 0) return { intent: 'outstanding_balance', toolUsed: 'toolGetMyLoans', reply: 'You have no active loans with an outstanding balance.' }
      const lines = active.map((l) => `${l.product.name}: ${inr(l.outstandingAmount)} outstanding`).join('; ')
      return { intent: 'outstanding_balance', toolUsed: 'toolGetMyLoans', reply: `Here's your outstanding balance: ${lines}.` }
    },
  },
  {
    intent: 'emi_info',
    pattern: /\b(my )?emi\b|\bnext (payment|installment)\b|\bwhen.*due\b/i,
    handler: async ({ scopeId }) => {
      const loans = await tools.toolGetMyLoans(scopeId!)
      const active = loans.filter((l) => l.status === 'active' && l.nextEmiAmount)
      if (active.length === 0) return { intent: 'emi_info', toolUsed: 'toolGetMyLoans', reply: 'You have no upcoming EMI due right now.' }
      const lines = active
        .map((l) => `${l.product.name}: ${inr(l.nextEmiAmount!)} due ${l.nextEmiDate ? new Date(l.nextEmiDate).toLocaleDateString('en-IN') : 'soon'}`)
        .join('; ')
      return { intent: 'emi_info', toolUsed: 'toolGetMyLoans', reply: `Your next EMI: ${lines}.` }
    },
  },
  {
    intent: 'receipts',
    pattern: /\breceipt|\bpayment history\b|\bpast payments?\b/i,
    handler: async ({ scopeId }) => {
      const receipts = await tools.toolGetMyReceipts(scopeId!)
      if (receipts.length === 0) return { intent: 'receipts', toolUsed: 'toolGetMyReceipts', reply: "You don't have any recorded payments yet." }
      const lines = receipts.map((r) => `${r.receiptNo} — ${inr(r.amount)}`).join('; ')
      return { intent: 'receipts', toolUsed: 'toolGetMyReceipts', reply: `Your recent receipts: ${lines}. Download the PDF from your Loan Ledger.` }
    },
  },
  {
    intent: 'document_requirements',
    pattern: /\bdocument|\bkyc\b/i,
    handler: async ({ scopeId }) => {
      const { overallKycStatus, documents } = await tools.toolGetMyDocumentStatus(scopeId!)
      const pending = documents.filter((d) => d.status === 'pending').map((d) => d.type)
      const base = `Your overall KYC status is "${overallKycStatus}".`
      return {
        intent: 'document_requirements',
        toolUsed: 'toolGetMyDocumentStatus',
        reply: pending.length > 0 ? `${base} Pending: ${pending.join(', ')}.` : `${base} All required documents are verified.`,
      }
    },
  },
]

// ---------- Officer ----------

const officerHandlers: { intent: string; pattern: RegExp; handler: Handler }[] = [
  {
    intent: 'daily_briefing',
    pattern: /\b(daily )?briefing\b|\bwhat.*today\b|\bsummary\b/i,
    handler: async ({ scopeId }) => {
      const b = await tools.toolGetDailyBriefing(scopeId!)
      return {
        intent: 'daily_briefing',
        toolUsed: 'toolGetDailyBriefing',
        reply: `Today: ${b.openLeadsCount} open leads, ${b.openTasksCount} pending tasks, ${b.visitsToday} visits scheduled, ${b.collections.dueTodayCount} collections due (${inr(b.collections.dueTodayAmount)}), ${b.collections.overdueCount} overdue.`,
      }
    },
  },
  {
    intent: 'my_leads',
    pattern: /\bmy leads\b|\bassigned leads\b/i,
    handler: async ({ scopeId }) => {
      const leads = await tools.toolGetMyLeads(scopeId!)
      if (leads.length === 0) return { intent: 'my_leads', toolUsed: 'toolGetMyLeads', reply: 'You have no open leads right now.' }
      return { intent: 'my_leads', toolUsed: 'toolGetMyLeads', reply: `Open leads: ${leads.map((l) => `${l.fullName} (${l.status})`).join(', ')}.` }
    },
  },
  {
    intent: 'my_tasks',
    pattern: /\bmy tasks?\b|\bto.?do\b/i,
    handler: async ({ scopeId }) => {
      const tasks = await tools.toolGetMyTasks(scopeId!)
      if (tasks.length === 0) return { intent: 'my_tasks', toolUsed: 'toolGetMyTasks', reply: "You're all caught up — no pending tasks." }
      return { intent: 'my_tasks', toolUsed: 'toolGetMyTasks', reply: `Pending tasks: ${tasks.map((tk) => tk.title).join(', ')}.` }
    },
  },
  {
    intent: 'my_visits',
    pattern: /\bvisits?\b/i,
    handler: async ({ scopeId }) => {
      const visits = await tools.toolGetMyVisitsToday(scopeId!)
      if (visits.length === 0) return { intent: 'my_visits', toolUsed: 'toolGetMyVisitsToday', reply: 'No visits scheduled for today.' }
      return {
        intent: 'my_visits',
        toolUsed: 'toolGetMyVisitsToday',
        reply: `Today's visits: ${visits.map((v) => `${v.customer.user.name} (${v.status})`).join(', ')}.`,
      }
    },
  },
  {
    intent: 'my_centres',
    pattern: /\bcentres?\b/i,
    handler: async ({ scopeId }) => {
      const centres = await tools.toolGetMyCentres(scopeId!)
      if (centres.length === 0) return { intent: 'my_centres', toolUsed: 'toolGetMyCentres', reply: 'You have no centres assigned.' }
      return { intent: 'my_centres', toolUsed: 'toolGetMyCentres', reply: `Your centres: ${centres.map((c) => c.name).join(', ')}.` }
    },
  },
  {
    intent: 'collections_due',
    pattern: /\bcollections?\b|\bdue today\b|\boverdue\b/i,
    handler: async ({ scopeId }) => {
      const c = await tools.toolGetMyCollectionsDue(scopeId!)
      return {
        intent: 'collections_due',
        toolUsed: 'toolGetMyCollectionsDue',
        reply: `Due today: ${c.dueTodayCount} installments (${inr(c.dueTodayAmount)}). Overdue: ${c.overdueCount} (${inr(c.overdueAmount)}).`,
      }
    },
  },
  {
    intent: 'my_targets',
    pattern: /\btargets?\b/i,
    handler: async ({ scopeId }) => {
      const targets = await tools.toolGetMyTargets(scopeId!)
      if (targets.length === 0) return { intent: 'my_targets', toolUsed: 'toolGetMyTargets', reply: 'No targets have been configured for you this month.' }
      return {
        intent: 'my_targets',
        toolUsed: 'toolGetMyTargets',
        reply: `This month's targets: ${targets.map((tg) => `${tg.metric} ${tg.targetValue}`).join(', ')}.`,
      }
    },
  },
]

// ---------- DSA ----------

const dsaHandlers: { intent: string; pattern: RegExp; handler: Handler }[] = [
  {
    intent: 'my_referrals',
    pattern: /\breferrals?\b|\bmy leads\b/i,
    handler: async ({ scopeId }) => {
      const leads = await tools.toolGetMyReferrals(scopeId!)
      if (leads.length === 0) return { intent: 'my_referrals', toolUsed: 'toolGetMyReferrals', reply: "You haven't submitted any referrals yet." }
      return { intent: 'my_referrals', toolUsed: 'toolGetMyReferrals', reply: `Your recent referrals: ${leads.map((l) => `${l.fullName} (${l.status})`).join(', ')}.` }
    },
  },
  {
    intent: 'application_status',
    pattern: /\bapplication\b.*\bstatus\b|\bstatus\b.*\bapplication\b/i,
    handler: async ({ scopeId }) => {
      const apps = await tools.toolGetMyApplicationsDsa(scopeId!)
      if (apps.length === 0) return { intent: 'application_status', toolUsed: 'toolGetMyApplicationsDsa', reply: 'None of your referrals have reached an application yet.' }
      return {
        intent: 'application_status',
        toolUsed: 'toolGetMyApplicationsDsa',
        reply: `Applications from your referrals: ${apps.map((a) => `${a.referenceCode} — ${a.currentStage.replace(/_/g, ' ')}`).join(', ')}.`,
      }
    },
  },
  {
    intent: 'commissions',
    pattern: /\bcommissions?\b|\bsettlements?\b|\bpayout\b|\bearnings?\b/i,
    handler: async ({ scopeId }) => {
      const statement = await tools.toolGetMyCommissionsDsa(scopeId!)
      return {
        intent: 'commissions',
        toolUsed: 'toolGetMyCommissionsDsa',
        reply: `Commission summary — pending: ${inr(statement.totals.pending)}, approved: ${inr(statement.totals.approved)}, payable: ${inr(statement.totals.payable)}, paid: ${inr(statement.totals.paid)}.`,
      }
    },
  },
  {
    intent: 'performance',
    pattern: /\bperformance\b|\bconversion\b/i,
    handler: async ({ scopeId }) => {
      const perf = await tools.toolGetMyPerformanceDsa(scopeId!)
      return {
        intent: 'performance',
        toolUsed: 'toolGetMyPerformanceDsa',
        reply: `You've referred ${perf.totalLeads} leads with ${perf.convertedLeads} converted (${perf.conversionRatePercent}% conversion).`,
      }
    },
  },
]

const handlersByRole = {
  public: publicHandlers,
  customer: customerHandlers,
  officer: officerHandlers,
  dsa: dsaHandlers,
}

/**
 * Tries every locally-handled intent for the given role, in order, and
 * returns the first match — the "deterministic local response first" path.
 * Returns null when nothing matches, so the gateway can decide whether to
 * fall back to the FAQ search, the mock provider, or (if explicitly
 * enabled) Gemini.
 */
export async function tryLocalResponse(input: LocalResponderInput): Promise<LocalResponderResult | null> {
  const candidates = handlersByRole[input.role]
  for (const { intent, pattern, handler } of candidates) {
    if (pattern.test(input.text)) {
      const result = await handler(input)
      if (result) return result
      return { intent, toolUsed: 'none', reply: t('noData', input.language) }
    }
  }

  // FAQ search applies to every role (public FAQ always available; customer
  // FAQ added on top for logged-in customers).
  const faqMatch = tools.toolSearchFaq(input.text, input.role === 'customer' ? 'customer' : 'public')
  if (faqMatch) {
    return { intent: 'faq', toolUsed: 'toolSearchFaq', reply: faqMatch.answer }
  }

  return null
}
