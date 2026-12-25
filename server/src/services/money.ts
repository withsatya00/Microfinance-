// Demo-safe "decimal-safe" money helpers. Prisma's native Decimal type isn't
// supported on the SQLite provider, so amounts stay as JS numbers (rupees)
// but every arithmetic operation here routes through integer-paise math to
// avoid floating-point drift (e.g. 0.1 + 0.2 !== 0.3). All stored/returned
// amounts are rounded to the nearest paisa (2 decimal places).

const PAISE_PER_RUPEE = 100

export function toPaise(rupees: number): number {
  return Math.round(rupees * PAISE_PER_RUPEE)
}

export function fromPaise(paise: number): number {
  return paise / PAISE_PER_RUPEE
}

export function roundMoney(rupees: number): number {
  return fromPaise(toPaise(rupees))
}

export function addMoney(...amounts: number[]): number {
  return fromPaise(amounts.reduce((sum, a) => sum + toPaise(a), 0))
}

export function subtractMoney(a: number, b: number): number {
  return fromPaise(toPaise(a) - toPaise(b))
}

export function isMoneyGreaterThan(a: number, b: number, epsilonPaise = 1): boolean {
  return toPaise(a) - toPaise(b) > epsilonPaise
}

export function isMoneyZeroOrLess(a: number, epsilonPaise = 1): boolean {
  return toPaise(a) <= epsilonPaise
}

export function clampMoney(value: number, min: number, max: number): number {
  const paise = toPaise(value)
  return fromPaise(Math.min(Math.max(paise, toPaise(min)), toPaise(max)))
}
