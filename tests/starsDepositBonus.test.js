const test = require("node:test")
const assert = require("node:assert/strict")
const {
  STARS_DEPOSIT_MIN_AMOUNT,
  STARS_DEPOSIT_MAX_AMOUNT,
  getStarsDepositBonusPercent,
  getLegacyStarsDepositBonusPercent,
  getStarsDepositCredit,
} = require("../utils/starsDepositBonus")

test("promoted tier thresholds are monotonic and give the expected Stars credit", () => {
  assert.equal(STARS_DEPOSIT_MIN_AMOUNT, 15)
  assert.equal(STARS_DEPOSIT_MAX_AMOUNT, 5000)
  const expected = [
    [15, 0, 15],
    [100, 0, 100],
    [249, 0, 249],
    [250, 15, 287],
    [499, 15, 573],
    [500, 18, 590],
    [1000, 20, 1200],
    [2500, 25, 3125],
    [5000, 30, 6500],
  ]
  for (const [paid, bonus, credited] of expected) {
    assert.equal(getStarsDepositBonusPercent(paid), bonus)
    assert.equal(getStarsDepositCredit(paid).creditAmount, credited)
  }
})

test("legacy pending invoices preserve the original bonus", () => {
  assert.equal(getLegacyStarsDepositBonusPercent(250), 2)
  assert.equal(getStarsDepositCredit(250, getLegacyStarsDepositBonusPercent(250)).creditAmount, 255)
  assert.equal(getStarsDepositCredit(250, 15).creditAmount, 287)
  assert.equal(getStarsDepositCredit(5000, 30).creditAmount, 6500)
})

test("explicit invoice bonuses require whole, bounded percentages", () => {
  for (const value of [-1, 101, 2.5, "invalid", Infinity]) {
    assert.throws(() => getStarsDepositCredit(500, value), /Invalid invoice bonus/)
  }
})
