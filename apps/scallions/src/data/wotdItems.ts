export interface WordItem {
  id: string
  name: string
  word: string
  sourceKey: string
  sourceLabel: string
  wotdHref: string
  isWotd: true
}

const WOTD_PAGE_URLS: Record<string, string> = {
  dictionary: 'https://www.dictionary.com/word-of-the-day',
  merriam: 'https://www.merriam-webster.com/word-of-the-day',
  nyt: 'https://www.nytimes.com/column/learning-word-of-the-day',
  wiktionary: 'https://en.wiktionary.org/wiki/Wiktionary:Word_of_the_day',
  vocabulary: 'https://www.vocabulary.com/word-of-the-day/',
}

export function formatWordTitle(str: string): string {
  if (!str) return ''
  return str
    .split(/\s+/)
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
    .join(' ')
}

export const fallbackWordItems: WordItem[] = [
  {
    id: 'wotd-dictionary',
    name: 'Enormity',
    word: 'enormity',
    sourceKey: 'dictionary',
    sourceLabel: 'Dictionary.com',
    wotdHref: 'https://www.dictionary.com/word-of-the-day',
    isWotd: true,
  },
  {
    id: 'wotd-merriam',
    name: 'Reticent',
    word: 'reticent',
    sourceKey: 'merriam',
    sourceLabel: 'Merriam-Webster',
    wotdHref: 'https://www.merriam-webster.com/word-of-the-day',
    isWotd: true,
  },
  {
    id: 'wotd-nyt',
    name: 'Acumen',
    word: 'acumen',
    sourceKey: 'nyt',
    sourceLabel: 'New York Times',
    wotdHref: 'https://www.nytimes.com/column/learning-word-of-the-day',
    isWotd: true,
  },
  {
    id: 'wotd-wiktionary',
    name: 'Walking Corpse Syndrome',
    word: 'walking corpse syndrome',
    sourceKey: 'wiktionary',
    sourceLabel: 'Wiktionary',
    wotdHref: 'https://en.wiktionary.org/wiki/Wiktionary:Word_of_the_day',
    isWotd: true,
  },
  {
    id: 'wotd-vocabulary',
    name: 'Enchantment',
    word: 'enchantment',
    sourceKey: 'vocabulary',
    sourceLabel: 'Vocabulary.com',
    wotdHref: 'https://www.vocabulary.com/word-of-the-day/',
    isWotd: true,
  },
  {
    id: 'wotd-wordnik',
    name: 'Vellicate',
    word: 'vellicate',
    sourceKey: 'wordnik',
    sourceLabel: 'Wordnik',
    wotdHref: 'https://www.wordnik.com/words/vellicate',
    isWotd: true,
  },
]

export function parseWotdResponse(payload: unknown): WordItem[] {
  if (!payload || typeof payload !== 'object') {
    return []
  }

  const data = payload as {
    sources?: Array<{
      key?: string
      label?: string
      word?: string | null
      href?: string
      fallbackHref?: string
    }>
  }

  if (!Array.isArray(data.sources)) {
    return []
  }

  const items: WordItem[] = []
  for (const source of data.sources) {
    const rawWord = typeof source.word === 'string' ? source.word.trim() : ''
    if (!rawWord) continue

    const key = source.key || rawWord.toLowerCase().replace(/[^a-z0-9]/g, '-')
    const label = source.label || key
    const wotdHref =
      (key && WOTD_PAGE_URLS[key]) ||
      source.fallbackHref ||
      source.href ||
      '#'

    items.push({
      id: `wotd-${key}`,
      name: formatWordTitle(rawWord),
      word: rawWord,
      sourceKey: key,
      sourceLabel: label,
      wotdHref,
      isWotd: true,
    })
  }

  return items
}
