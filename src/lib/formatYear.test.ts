// Run: npx tsc src/lib/formatYear.ts src/lib/formatYear.test.ts --outDir /tmp/fy --module commonjs --target es2022 --types node --esModuleInterop && node --test /tmp/fy
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatYear } from './formatYear'

test('periods read naturally in each language', () => {
  const cases: [string, string, string, string][] = [
    // stored, ru, de, ru with circa
    ['1960s–1980s', '1960-е–1980-е', '1960er–1980er', 'ок. 1960-х–1980-х'],
    ['1969–1990s', '1969–1990-е', '1969–1990er', 'ок. 1969–1990-х'],
    ['c. 1950s', 'ок. 1950-х', 'ca. 1950er', 'ок. 1950-х'],
    ['1904', '1904', '1904', 'ок. 1904'],
    ['Before 1980', 'до 1980', 'vor 1980', 'до 1980'],
    ['Early 20th c.', 'начало 20 в.', 'Anfang 20. Jh.', 'начало 20 в.'],
    ['Mid-20th c.', 'середина 20 в.', 'Mitte 20. Jh.', 'середина 20 в.'],
    ['1st half 20th c.', '1-я половина 20 в.', '1. Hälfte 20. Jh.', '1-я половина 20 в.'],
  ]
  for (const [stored, ru, de, ruCirca] of cases) {
    assert.equal(formatYear(stored, 'ru'), ru)
    assert.equal(formatYear(stored, 'de'), de)
    assert.equal(formatYear(stored, 'ru', true), ruCirca)
    assert.equal(formatYear(stored, 'en'), stored)
  }
  assert.equal(formatYear('1904', 'en', true), 'c. 1904')
  // Used to read "c. c. 1950s"
  assert.equal(formatYear('c. 1950s', 'en', true), 'c. 1950s')
})
