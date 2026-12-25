export interface LoanProduct {
  slug: string
  name: string
  tagline: string
  description: string
  idealFor: string[]
  loanAmountRange: string
  tenureRange: string
  indicativeRateRange: string
  features: string[]
  documentsRequired: string[]
  processSteps: string[]
}

export const loanProducts: LoanProduct[] = [
  {
    slug: 'business-loan',
    name: 'Business Loan',
    tagline: 'Working capital support for small and micro businesses',
    description:
      'Designed for shopkeepers, traders and small manufacturing units who need working capital or funds for expansion. Loan amount and tenure are assessed based on business vintage, cash flows and repayment capacity — approval is not guaranteed and is subject to credit assessment.',
    idealFor: [
      'Retail shop owners',
      'Small traders',
      'Micro manufacturers',
      'Service providers',
    ],
    loanAmountRange: '₹25,000 – ₹10,00,000',
    tenureRange: '6 – 36 months',
    indicativeRateRange: '18% – 26% p.a. (indicative, subject to assessment)',
    features: [
      'Flexible repayment schedules aligned to business cash flows',
      'Doorstep document collection support from field officers',
      'No collateral required for eligible loan slabs',
      'Transparent fee disclosure before agreement',
    ],
    documentsRequired: [
      'Identity and address proof',
      'Business existence proof (shop act / GST / trade license, where applicable)',
      'Last 6 months bank statement',
      'Passport-size photograph',
    ],
    processSteps: [
      'Submit an enquiry or apply online',
      'Field officer visit for verification (demo simulated)',
      'Credit assessment and indicative offer',
      'Document collection and digital agreement (simulated)',
      'Disbursement after internal approval',
    ],
  },
  {
    slug: 'personal-loan',
    name: 'Personal Loan',
    tagline: 'Short-term support for individual and family needs',
    description:
      'Unsecured, short-tenure loans for salaried and self-employed individuals to meet personal needs such as medical expenses, education or household requirements. Final amount depends on income assessment and existing obligations.',
    idealFor: [
      'Salaried individuals',
      'Self-employed professionals',
      'Existing customers in good standing',
    ],
    loanAmountRange: '₹10,000 – ₹3,00,000',
    tenureRange: '6 – 24 months',
    indicativeRateRange: '20% – 28% p.a. (indicative, subject to assessment)',
    features: [
      'Minimal documentation for existing customers',
      'Quick indicative eligibility check available online',
      'Fixed monthly instalments for easier budgeting',
      'No prepayment lock-in beyond the first 6 months',
    ],
    documentsRequired: [
      'Identity and address proof',
      'Income proof (salary slip or bank statement)',
      'Passport-size photograph',
    ],
    processSteps: [
      'Check indicative eligibility online',
      'Submit application with required documents',
      'Verification call or field visit (demo simulated)',
      'Offer confirmation and digital agreement (simulated)',
      'Disbursement after internal approval',
    ],
  },
  {
    slug: 'gold-loan',
    name: 'Gold Loan',
    tagline: 'Quick funds against gold ornaments, with transparent valuation',
    description:
      'Secured loans against gold ornaments for customers who need funds quickly. Loan value depends on gold purity, weight and prevailing valuation policy. Gold appraisal and storage follow strict internal safety procedures (described only — not simulated in this demo).',
    idealFor: [
      'Farmers needing seasonal funds',
      'Small business owners',
      'Households with gold assets',
    ],
    loanAmountRange: '₹5,000 – ₹5,00,000',
    tenureRange: '3 – 18 months',
    indicativeRateRange: '14% – 22% p.a. (indicative, subject to gold appraisal)',
    features: [
      'Transparent, witnessed gold appraisal process',
      'Faster turnaround than unsecured loans',
      'Partial release options on part-repayment',
      'Secure storage with insurance coverage',
    ],
    documentsRequired: [
      'Identity and address proof',
      'Passport-size photograph',
      'Gold ornaments for appraisal',
    ],
    processSteps: [
      'Visit nearest branch with gold ornaments',
      'Transparent appraisal in your presence (demo simulated)',
      'Indicative loan offer based on appraisal',
      'Digital agreement and disbursement (simulated)',
    ],
  },
  {
    slug: 'group-loan',
    name: 'Group/JLG Loan',
    tagline: 'Joint Liability Group lending for women-led community groups',
    description:
      'Group-based lending model where a small group of women (typically 5–10 members) jointly take responsibility for timely repayment. Widely used in rural and semi-urban microfinance to support income-generating activities.',
    idealFor: [
      'Self-help groups',
      'Women entrepreneurs',
      'Rural income-generating activities',
    ],
    loanAmountRange: '₹10,000 – ₹1,00,000 per member',
    tenureRange: '12 – 24 months',
    indicativeRateRange: '20% – 24% p.a. (indicative, as per group assessment)',
    features: [
      'Joint Liability Group model with peer support',
      'Group training sessions before first disbursement',
      'Weekly or fortnightly collection options',
      'Progressive loan sizing for repeat, well-performing groups',
    ],
    documentsRequired: [
      'Identity and address proof for each member',
      'Group formation and meeting records',
      'Passport-size photographs of all members',
    ],
    processSteps: [
      'Group formation and compulsory group training (CGT)',
      'Field officer verification of each member (demo simulated)',
      'Group recognition test and sanction',
      'Digital agreement and disbursement (simulated)',
    ],
  },
  {
    slug: 'agriculture-loan',
    name: 'Agriculture Loan',
    tagline: 'Seasonal and equipment financing for farming communities',
    description:
      'Loans tailored to the agricultural cycle — crop input financing, equipment purchase or allied activities like dairy and poultry. Repayment schedules can be aligned to harvest or seasonal income where appropriate, subject to assessment.',
    idealFor: ['Farmers', 'Dairy and poultry operators', 'Agri-input retailers'],
    loanAmountRange: '₹15,000 – ₹4,00,000',
    tenureRange: '6 – 24 months',
    indicativeRateRange: '16% – 22% p.a. (indicative, subject to assessment)',
    features: [
      'Repayment aligned to crop cycle where feasible',
      'Support for equipment and allied activity financing',
      'Field officer guidance during application',
      'Transparent, upfront fee disclosure',
    ],
    documentsRequired: [
      'Identity and address proof',
      'Land record or tenancy proof, where applicable',
      'Passport-size photograph',
    ],
    processSteps: [
      'Submit enquiry with land/activity details',
      'Field officer visit for verification (demo simulated)',
      'Indicative offer based on assessment',
      'Digital agreement and disbursement (simulated)',
    ],
  },
]

export function getProductBySlug(slug: string): LoanProduct | undefined {
  return loanProducts.find((product) => product.slug === slug)
}
