// Sizes are stored once, in English shorthand ("H 20 cm, Ø 12 cm", "Frame 20 × 20 cm"), for all three languages
const RULES = new Map<string, [RegExp, string][]>([
  ['ru', [
    [/(?<=\d)\.(?=\d)/g, ','],
    // "Чашка высотой 6 см", but on its own "Высота 6 см"
    [/(?<=(?:cup|saucer|plate) )H (?=\d)/gi, 'высотой '], [/\bH (?=\d)/g, 'высота '], [/\bL (?=\d)/g, 'длина '], [/\bW (?=\d)/g, 'ширина '],
    [/\bsaucer\b/gi, 'блюдце'], [/\bcup\b/gi, 'чашка'], [/\bplate\b/gi, 'тарелка'], [/\bframe\b/gi, 'рама'], [/\bbase\b/gi, 'основание'],
    [/\(set\)/i, '(набор)'], [/\(set of (\d+)\)/i, '(набор из $1)'], [/(\d+) designs/i, 'рисунков: $1'],
    [/\bwith shade\b/i, 'с абажуром'], [/\bwith handle\b/i, 'с ручкой'],
    [/\bcm\b/g, 'см'], [/\bml\b/g, 'мл'], [/(?<=\d )L\b/g, 'л'],
  ]],
  // German dealers write H and L for Höhe and Länge as well
  ['de', [
    [/(?<=\d)\.(?=\d)/g, ','], [/\bW (?=\d)/g, 'B '],
    [/\bsaucer\b/gi, 'Untertasse'], [/\bcup\b/gi, 'Tasse'], [/\bplate\b/gi, 'Teller'], [/\bframe\b/gi, 'Rahmen'], [/\bbase\b/gi, 'Sockel'],
    [/\(set of (\d+)\)/i, '(Set aus $1)'], [/(\d+) designs/i, '$1 Motive'],
    [/\bwith shade\b/i, 'mit Schirm'], [/\bwith handle\b/i, 'mit Henkel'],
  ]],
])

/** A piece's size in the page's language */
export function formatSize(size: string, locale: string): string {
  const text = (RULES.get(locale) ?? []).reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), size)
  return text.charAt(0).toUpperCase() + text.slice(1)
}
