import type { Request, Response } from 'express'
import { calculateEmi, checkEligibility } from '../services/loanCalculations.js'
import { sendSuccess } from '../utils/apiResponse.js'

export function postEmiCalculator(req: Request, res: Response) {
  const result = calculateEmi(req.body)
  sendSuccess(res, result, 'EMI calculated. This is an illustrative estimate only.')
}

export function postEligibilityCalculator(req: Request, res: Response) {
  const result = checkEligibility(req.body)
  sendSuccess(res, result, 'Eligibility checked. This is an indicative, illustrative result only.')
}
