// Periods are stored once, in English shorthand ("1960s–1980s", "c. 1950s", "Early 20th c."), for all three languages
const RULES = new Map<string, [RegExp, string][]>([
  ['ru', [
    [/^early /i, 'начало '], [/^mid[- ]/i, 'середина '], [/^late /i, 'конец '], [/^before /i, 'до '],
    [/^(\d)(?:st|nd) half /i, '$1-я половина '],
    [/(\d+)(?:st|nd|rd|th) c\./gi, '$1 в.'],
    // "около" takes the genitive: ок. 1960-х, but on its own 1960-е
    [/(?<=^c\. .*\d{3}0)s/gi, '-х'], [/(?<=\d{3}0)s/gi, '-е'],
    [/^c\. /i, 'ок. '],
  ]],
  ['de', [
    [/^early /i, 'Anfang '], [/^mid[- ]/i, 'Mitte '], [/^late /i, 'Ende '], [/^before /i, 'vor '],
    [/^(\d)(?:st|nd) half /i, '$1. Hälfte '],
    [/(\d+)(?:st|nd|rd|th) c\./gi, '$1. Jh.'],
    [/(?<=\d{3}0)s/gi, 'er'],
    [/^c\. /i, 'ca. '],
  ]],
])

/** A piece's period in the page's language. `circa` marks plain years as approximate ("c. 1904"). */
export function formatYear(year: string, locale: string, circa = false): string {
  const source = circa && /^\d{4}/.test(year) ? `c. ${year}` : year
  return (RULES.get(locale) ?? []).reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), source)
}
