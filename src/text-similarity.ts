const stop = new Set(('a an and are as at be by can for from had has have he how i if in into is it its may not of on or our shall she so than that the their them then there these they this those to under until us was we were what when where which who will with would you your').split(' '))

function ngrams(text: string) {
  const terms = text.toLowerCase().match(/[\p{L}][\p{L}\p{N}+#.-]*/gu) ?? []
  const words = terms.map(word => word.replace(/\.$/, '')).filter(word => !stop.has(word))
  const counts = new Map<string, number>()
  for (const term of [...words, ...words.slice(1).map((word, index) => `${words[index]} ${word}`)]) {
    counts.set(term, (counts.get(term) ?? 0) + 1)
  }
  return counts
}

export function requirementCoverage(requirements: string[], resumeLines: string[]) {
  const queries = [...new Set(requirements)]
  const lines = [...new Set(resumeLines)]
  if (queries.length < 2 || lines.length < 2) return undefined
  const documents = [...queries, ...lines].map(ngrams)
  const frequency = new Map<string, number>()
  for (const document of documents) {
    for (const term of document.keys()) frequency.set(term, (frequency.get(term) ?? 0) + 1)
  }
  const vectors = documents.map(document => {
    const vector = new Map<string, number>()
    let length = 0
    for (const [term, count] of document) {
      const idf = 1 + Math.log((1 + documents.length) / (1 + frequency.get(term)!))
      const weight = (1 + Math.log(count)) * idf
      vector.set(term, weight)
      length += weight * weight
    }
    return { vector, length: Math.sqrt(length) }
  })
  const examples = vectors.slice(queries.length)
  const covered = vectors.slice(0, queries.length).map(query => {
    let best = 0
    for (const example of examples) {
      if (!query.length || !example.length) continue
      let dot = 0
      for (const [term, value] of query.vector) dot += value * (example.vector.get(term) ?? 0)
      best = Math.max(best, dot / (query.length * example.length))
    }
    return Math.min(1, Math.max(0, (best - .05) / .17))
  })
  return 100 * covered.reduce((a, b) => a + b, 0) / covered.length
}
