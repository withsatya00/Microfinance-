export const REQUIRED_DOCUMENT_TYPES = [
  'Aadhaar Card',
  'PAN Card',
  'Passport Size Photograph',
  'Bank Statement (6 months)',
] as const

export type RequiredDocumentType = (typeof REQUIRED_DOCUMENT_TYPES)[number]
