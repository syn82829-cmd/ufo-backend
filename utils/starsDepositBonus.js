// Bonus terms are locked into newly created invoices so payment reconciliation
// does not unexpectedly change when the promotional tiers change later.
const STARS_DEPOSIT_MIN_AMOUNT = 250
const STARS_DEPOSIT_MAX_AMOUNT = 5000

const STARS_DEPOSIT_BONUS_TIERS = Object.freeze([
  { minAmount: 5000, percent: 30 },
  { minAmount: 2500, percent: 25 },
  { minAmount: 1000, percent: 20 },
  { minAmount: 500, percent: 18 },
  { minAmount: 250, percent: 15 },
])

// Invoices issued before the terms update have no rate appended to the
// Telegram payload; keep the exact historical credit for those payments.
const LEGACY_STARS_DEPOSIT_BONUS_TIERS = Object.freeze([
  { minAmount: 5000, percent: 25 },
  { minAmount: 2500, percent: 15 },
  { minAmount: 1000, percent: 10 },
  { minAmount: 500, percent: 5 },
  { minAmount: 250, percent: 2 },
])

function getTierPercent(amount, tiers) {
  const numericAmount = Math.max(0, Math.floor(Number(amount) || 0))
  return tiers.find((item) => numericAmount >= item.minAmount)?.percent || 0
}

function getStarsDepositBonusPercent(amount) {
  return getTierPercent(amount, STARS_DEPOSIT_BONUS_TIERS)
}

function getLegacyStarsDepositBonusPercent(amount) {
  return getTierPercent(amount, LEGACY_STARS_DEPOSIT_BONUS_TIERS)
}

function getStarsDepositCredit(amount, invoiceBonusPercent = null) {
  const numericAmount = Math.max(0, Math.floor(Number(amount) || 0))
  const explicitBonus = invoiceBonusPercent === null
    ? null
    : Number(invoiceBonusPercent)

  if (explicitBonus !== null &&
      (!Number.isInteger(explicitBonus) || explicitBonus < 0 || explicitBonus > 100)) {
    throw new Error("Invalid invoice bonus percentage")
  }

  const bonusPercent = explicitBonus ?? getStarsDepositBonusPercent(numericAmount)
  const bonusAmount = Math.floor((numericAmount * bonusPercent) / 100)

  return {
    paidAmount: numericAmount,
    bonusPercent,
    bonusAmount,
    creditAmount: numericAmount + bonusAmount,
  }
}

module.exports = {
  STARS_DEPOSIT_MIN_AMOUNT,
  STARS_DEPOSIT_MAX_AMOUNT,
  STARS_DEPOSIT_BONUS_TIERS,
  getStarsDepositBonusPercent,
  getLegacyStarsDepositBonusPercent,
  getStarsDepositCredit,
}
