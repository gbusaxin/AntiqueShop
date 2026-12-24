// Run: npx tsc src/lib/formatSize.ts src/lib/formatSize.test.ts --outDir /tmp/fs --module commonjs --target es2022 --types node --esModuleInterop && node --test /tmp/fs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatSize } from './formatSize'

test('sizes read naturally in each language', () => {
  const cases: [string, string, string][] = [
    // stored, ru, de
    ['H 20 cm, Ø 11.7 cm', 'Высота 20 см, Ø 11,7 см', 'H 20 cm, Ø 11,7 cm'],
    // L is a length before a number and litres after one
    ['L 36 cm, H 15 cm, 2 L', 'Длина 36 см, высота 15 см, 2 л', 'L 36 cm, H 15 cm, 2 L'],
    ['H 14.5 cm, W 12 cm', 'Высота 14,5 см, ширина 12 см', 'H 14,5 cm, B 12 cm'],
    ['Cup H 6 cm, 100 ml', 'Чашка высотой 6 см, 100 мл', 'Tasse H 6 cm, 100 ml'],
    ['Saucer Ø 15.2 cm, cup H 7 cm', 'Блюдце Ø 15,2 см, чашка высотой 7 см', 'Untertasse Ø 15,2 cm, Tasse H 7 cm'],
    ['Frame 14 × 10.5 cm', 'Рама 14 × 10,5 см', 'Rahmen 14 × 10,5 cm'],
    ['12.7 × 10 cm, H 5 cm', '12,7 × 10 см, высота 5 см', '12,7 × 10 cm, H 5 cm'],
    ['H 24.5 cm, base 14 × 12 cm', 'Высота 24,5 см, основание 14 × 12 см', 'H 24,5 cm, Sockel 14 × 12 cm'],
    ['H 20 cm, 200 ml (set of 6)', 'Высота 20 см, 200 мл (набор из 6)', 'H 20 cm, 200 ml (Set aus 6)'],
    ['H 17 cm (24 cm with handle)', 'Высота 17 см (24 см с ручкой)', 'H 17 cm (24 cm mit Henkel)'],
    ['H 35.5 cm (with shade)', 'Высота 35,5 см (с абажуром)', 'H 35,5 cm (mit Schirm)'],
    ['H 10.5–17 cm (4 designs)', 'Высота 10,5–17 см (рисунков: 4)', 'H 10,5–17 cm (4 Motive)'],
  ]
  for (const [stored, ru, de] of cases) {
    assert.equal(formatSize(stored, 'ru'), ru)
    assert.equal(formatSize(stored, 'de'), de)
    assert.equal(formatSize(stored, 'en'), stored)
  }
})
