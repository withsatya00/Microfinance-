export const publicFaq: { question: string; keywords: string[]; answer: string }[] = [
  {
    question: 'Is TechvUnex a real lending platform?',
    keywords: ['real', 'actual', 'genuine', 'legit'],
    answer:
      'No — this is a presentation demo built for TechvUnex Microfinance. No real loans, payments, KYC or credit checks take place anywhere on this site.',
  },
  {
    question: 'How is my EMI calculated?',
    keywords: ['emi', 'calculate', 'installment', 'monthly payment'],
    answer:
      'EMI is calculated using the standard reducing-balance formula based on principal, annual interest rate and tenure. Ask me for an EMI estimate, or use the EMI Calculator page for the same calculation.',
  },
  {
    question: 'Can I repay my loan early?',
    keywords: ['prepay', 'early repayment', 'foreclosure', 'close early'],
    answer:
      'In a real product, most TechvUnex loans would allow prepayment after an initial lock-in period, typically without heavy penalty. Exact terms would be confirmed at agreement time — this demo does not process real repayments.',
  },
  {
    question: 'What documents are usually required?',
    keywords: ['documents', 'papers', 'proof', 'kyc requirement'],
    answer:
      'Typically identity proof, address proof, a recent photograph, and product-specific documents such as business proof or land records. Each product page lists its indicative document checklist.',
  },
  {
    question: 'How do I apply for a loan?',
    keywords: ['apply', 'application', 'how to get a loan'],
    answer:
      'Visit the Apply page or any product page and click "Apply Now". You will need basic details and, once logged in as a customer, can track your application status from your dashboard.',
  },
]

export const customerFaq: { question: string; keywords: string[]; answer: string }[] = [
  {
    question: 'How do I make an EMI payment in this demo?',
    keywords: ['pay emi', 'make payment', 'how to pay'],
    answer:
      'Go to Payments → Pay EMI. This demo simulates a payment and generates a receipt — no real payment gateway is used.',
  },
  {
    question: 'Why is my document status "pending"?',
    keywords: ['document pending', 'kyc pending', 'why pending'],
    answer:
      'A document stays pending until it is uploaded and reviewed by your field officer. In this demo, review happens on request — raise a support ticket if it has been pending a while.',
  },
  {
    question: 'Can I change my requested loan amount after applying?',
    keywords: ['change amount', 'increase loan', 'modify application'],
    answer:
      'Once submitted, an application is reviewed as-is. To request a different amount, raise a support ticket or submit a new application.',
  },
]
