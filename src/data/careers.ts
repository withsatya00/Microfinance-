export interface JobOpening {
  id: string
  title: string
  department: string
  location: string
  type: string
  description: string
}

export const jobOpenings: JobOpening[] = [
  {
    id: 'job-fo-1',
    title: 'Field Officer',
    department: 'Operations',
    location: 'Lucknow, Uttar Pradesh',
    type: 'Full-time',
    description:
      'Conduct field verification visits, support loan collections and assist customers with documentation, following responsible lending practices.',
  },
  {
    id: 'job-bm-1',
    title: 'Branch Manager',
    department: 'Operations',
    location: 'Varanasi, Uttar Pradesh',
    type: 'Full-time',
    description:
      'Oversee branch-level loan operations, team performance and customer service quality for the assigned branch.',
  },
  {
    id: 'job-ca-1',
    title: 'Credit Analyst',
    department: 'Credit & Risk',
    location: 'Patna, Bihar',
    type: 'Full-time',
    description:
      'Review loan applications and supporting documents to assess repayment capacity as part of the credit assessment process.',
  },
  {
    id: 'job-cx-1',
    title: 'Customer Support Executive',
    department: 'Customer Experience',
    location: 'Remote / Hybrid',
    type: 'Full-time',
    description:
      'Handle customer queries, loan status updates and grievance resolution across phone and digital channels.',
  },
]
