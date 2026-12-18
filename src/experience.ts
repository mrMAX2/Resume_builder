export type Role = { title: string; start: number; end: number; text: string }
export const currentMonth = (date = new Date()) => date.getFullYear() * 12 + date.getMonth()
const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const monthPattern = `(?:${months.join('|')})[a-z]*\\.?`
const datePattern = `(?:19|20)\\d{2}-(?:0[1-9]|1[0-2])|(?:${monthPattern}\\s+)?(?:19|20)\\d{2}|(?:0?[1-9]|1[0-2])/(?:19|20)\\d{2}`
const dateRange = new RegExp(`(${datePattern})\\s*(?:[-–—]|to|until)\\s*(present|current|now|till date|${datePattern})(?![\\p{L}\\d])`, 'iu')

function monthIndex(value: string, end: boolean, now: number) {
  if (/^(present|current|now|till date)$/i.test(value)) return now
  if (/^\d{4}-\d{2}$/.test(value)) {
    const [year, month] = value.split('-').map(Number)
    const index = year * 12 + month - 1
    return end ? Math.min(index, now) : index
  }
  const year = Number(value.match(/\d{4}$/)?.[0])
  if (!year) return undefined
  const prefix = value.slice(0, -4).trim().replace(/\/$/, '')
  const month = !prefix ? (end ? 11 : 0) : /^\d+$/.test(prefix) ? Number(prefix) - 1 : months.indexOf(prefix.toLowerCase().slice(0, 3))
  if (month < 0 || month > 11) return undefined
  return end ? Math.min(year * 12 + month, now) : year * 12 + month
}

export function parseRoles(text: string, now: number): Role[] {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const ranges = lines.flatMap((line, index) => {
    const match = line.match(dateRange)
    if (!match || /^[-*•▪●]/.test(line)) return []
    const inlineTitle = line.replace(dateRange, '').replace(/^[\s,|()–—-]+|[\s,|()–—-]+$/g, '')
    const headingIndex = !inlineTitle && index > 0 && !/^[-*•▪●]/.test(lines[index - 1]) && !dateRange.test(lines[index - 1]) ? index - 1 : index
    return [{ match, index, headingIndex, title: inlineTitle || (headingIndex < index ? lines[headingIndex] : '') }]
  })
  return ranges.flatMap(({ match, index, title }, i) => {
    const start = monthIndex(match[1], false, now)
    const end = monthIndex(match[2], true, now)
    return start === undefined || end === undefined || end < start ? []
      : [{ title, start, end, text: lines.slice(index + 1, ranges[i + 1]?.headingIndex).join('\n') }]
  })
}

export function totalYears(roles: Role[]) {
  let monthsCovered = 0
  let coveredThrough = -Infinity
  for (const { start, end } of [...roles].sort((a, b) => a.start - b.start)) {
    monthsCovered += Math.max(0, end - Math.max(start, coveredThrough + 1) + 1)
    coveredThrough = Math.max(coveredThrough, end)
  }
  return monthsCovered / 12
}

export function degreeLevel(text: string, minimum = false) {
  const levels = ([
    [4, /\b(?:ph\.?\s*d|doctorate|doctoral|dnp)\b/i],
    [3, /\b(?:master(?:s|[’']s)?|m\.?\s*(?:sc|tech|com|ed|pharm|arch)|mba|mca|llm|msw|mph|pgdm|m\.s)\b/i],
    [2, /\b(?:bachelor(?:s|[’']s)?|b\.?\s*(?:tech|sc|com|ed|pharm|arch)|bca|bba|bds|mbbs|llb|bsn|undergraduate degree|university degree|b\.[ase])\b/i],
    [1, /\b(?:diploma|associate(?:[’']s)? degree)\b/i],
  ] as const).filter(([, pattern]) => pattern.test(text)).map(([level]) => level)
  if (!levels.length) return /\b(?:degree in|university degree|college degree)\b/i.test(text) ? 2 : undefined
  return minimum ? Math.min(...levels) : Math.max(...levels)
}

export function jobTitle(text: string) {
  const explicit = text.match(/^\s*(?:job\s*title|position|role)\s*[:–-]\s*(.+)$/im)
  if (explicit) return explicit[1].trim()
  const first = text.split(/\r?\n/).find(line => line.trim())?.trim()
  return first && first.split(/\s+/).length <= 8 && /\b(?:engineer|developer|analyst|manager|director|specialist|designer|consultant|accountant|nurse|coordinator|associate|architect|technician|lead|officer|scientist|administrator|recruiter|teacher|intern)\b/i.test(first) && !/[.:!?]$/.test(first) ? first : undefined
}

const titleAliases: Record<string, string> = { sr: 'senior', jr: 'junior', swe: 'software engineer', sde: 'software engineer', dev: 'engineer', eng: 'engineer', developer: 'engineer', programmer: 'engineer' }
export function titleScore(title: string, roles: Role[], headline: string, years: number) {
  const tokens = (value: string) => new Set((value.toLowerCase().match(/[a-z]+/g) ?? [])
    .flatMap(word => (titleAliases[word] ?? word).split(' ')).filter(word => !/^(a|an|and|the|of|for|at|in|i|ii|iii)$/.test(word)))
  const target = [...tokens(title)]
  if (!target.length) return 0
  const similarity = (value: string) => {
    const words = tokens(value)
    return target.filter(term => words.has(term)).length / target.length
  }
  const headlineMatch = similarity(headline)
  const best = Math.max(headlineMatch === 1 ? .9 : headlineMatch * .6,
    ...roles.map(role => similarity(role.title.split(/,|\bat\b| · | \| /)[0])))
  return 100 * best * (years < 4 && target.some(word => /^(senior|lead|principal|staff)$/.test(word)) ? .7 : 1)
}
