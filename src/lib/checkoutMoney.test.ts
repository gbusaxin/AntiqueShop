// Run: npx tsc src/lib/checkoutMoney.ts src/lib/checkoutMoney.test.ts --outDir /tmp/cm --module commonjs --target es2022 --types node --esModuleInterop && node --test /tmp/cm
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { amountMatches, minorToValue, rubAmounts, toMinor } from './checkoutMoney'

test('toMinor rounds float noise and parses provider strings', () => {
  assert.equal(toMinor(0.1 + 0.2), 30)
  assert.equal(toMinor('12.35'), 1235)
  assert.equal(toMinor(1234.565), 123457)
})

test('receipt lines always add up to the payment amount', () => {
  // Rates and prices that produce fractional kopecks on every line
  for (const rate of [95, 97.123456, 101.987654, 88.333333]) {
    const items = [
      { priceEur: 1234.56, quantity: 1 },
      { priceEur: 0.07, quantity: 1 },
      { priceEur: 349.99, quantity: 2 },
    ]
    const { unitKopecks, totalKopecks } = rubAmounts(items, rate)
    const receiptSum = items.reduce((s, item, n) => s + toMinor(minorToValue(unitKopecks.at(n) ?? 0)) * item.quantity, 0)
    assert.equal(receiptSum, totalKopecks)
    assert.equal(toMinor(minorToValue(totalKopecks)), totalKopecks)
  }
})

test('amountMatches compares minor units and currency', () => {
  assert.ok(amountMatches({ amount: '117283.20', currency: 'RUB' }, { amount: 117283.2, currency: 'RUB' }))
  assert.ok(!amountMatches({ amount: '117283.19', currency: 'RUB' }, { amount: 117283.2, currency: 'RUB' }))
  assert.ok(!amountMatches({ amount: '100.00', currency: 'EUR' }, { amount: 100, currency: 'RUB' }))
  assert.ok(amountMatches({ amount: 100, currency: 'eur' }, { amount: '100.00', currency: 'EUR' }))
})
