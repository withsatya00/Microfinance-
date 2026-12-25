import PDFDocument from 'pdfkit'
import type { Response } from 'express'

export interface ReceiptPdfInput {
  receiptNo: string
  amount: number
  mode: string
  type: string
  status: string
  createdAt: Date
  customerName: string
  loanProductName: string
  loanId: string
}

/**
 * Streams a simple, demo-safe PDF receipt directly to the response. This is
 * a real generated PDF (not a placeholder), but it is explicitly watermarked
 * as a demo document — no real payment gateway or bank ever produced it.
 */
export function streamReceiptPdf(res: Response, input: ReceiptPdfInput) {
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="${input.receiptNo}.pdf"`)

  const doc = new PDFDocument({ size: 'A5', margin: 40 })
  doc.pipe(res)

  doc.fontSize(18).fillColor('#1B5E3C').text('TechvUnex Microfinance', { align: 'left' })
  doc.fontSize(10).fillColor('#6B6B6B').text('Demo Payment Receipt — not a real financial document', {
    align: 'left',
  })
  doc.moveDown(1.5)

  doc.fontSize(14).fillColor('#1A1A1A').text(`Receipt No: ${input.receiptNo}`)
  doc.fontSize(10).fillColor('#6B6B6B').text(`Date: ${input.createdAt.toLocaleString('en-IN')}`)
  doc.moveDown(1)

  doc.fontSize(11).fillColor('#1A1A1A')
  doc.text(`Customer: ${input.customerName}`)
  doc.text(`Loan Product: ${input.loanProductName}`)
  doc.text(`Loan Reference: ${input.loanId}`)
  doc.moveDown(0.5)
  doc.text(`Payment Type: ${input.type.charAt(0).toUpperCase()}${input.type.slice(1)}`)
  doc.text(`Payment Mode: ${input.mode}`)
  doc.text(`Status: ${input.status === 'reversed' ? 'Reversed' : 'Recorded'}`)
  doc.moveDown(1)

  doc.fontSize(16).fillColor('#1B5E3C').text(`Amount: Rs. ${input.amount.toLocaleString('en-IN')}`, {
    align: 'left',
  })
  doc.moveDown(2)

  doc
    .fontSize(8)
    .fillColor('#9A9A9A')
    .text(
      'This is a simulated receipt generated for a client-presentation demo. No real money was collected, and this document has no legal or financial validity.',
      { align: 'left' },
    )

  doc.end()
}
