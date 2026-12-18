const catalog = [
  ['RN license', /\b(?:rn|registered nurse|nursing|nurse) licen[cs]e\b|\blicensed registered nurse\b/i],
  ['BLS', /\b(?:bls|basic life support)\b/i],
  ['ACLS', /\b(?:acls|advanced cardiac life support)\b/i],
  ['CPR', /\b(?:cpr|cardiopulmonary resuscitation)\b/i],
  ['PALS', /\b(?:pals|pediatric advanced life support)\b/i],
  ['Medical license', /\b(?:medical|physician) licen[cs]e\b/i],
  ['Teaching license', /\bteach(?:ing|er) (?:licen[cs]e|certification|credential)\b/i],
  ['Bar admission', /\b(?:bar admission|admitted to the bar|licensed attorney)\b/i],
  ['Driver’s license', /\b(?:driving|driver[’']?s?) licen[cs]e\b/i],
  ['PMP', /\b(?:pmp|project management professional)\b/i],
  ['CPA', /\b(?:cpa|certified public accountant)\b/i],
  ['Chartered Accountant', /\bchartered accountant\b/i],
  ['CFA', /\b(?:cfa|chartered financial analyst)\b/i],
  ['ACCA', /\bacca\b/i],
  ['CMA', /\b(?:cma|certified management accountant)\b/i],
  ['CISSP', /\bcissp\b/i],
  ['CISA', /\bcisa\b/i],
  ['CEH', /\b(?:ceh|certified ethical hacker)\b/i],
  ['CCNA', /\bccna\b/i],
  ['AWS certification', /\baws (?:certification|certified|solutions architect associate|solutions architect professional)\b/i],
  ['Azure certification', /\b(?:azure certification|microsoft certified|az-\d{3})\b/i],
  ['Google Cloud certification', /\bgoogle cloud certifi(?:ed|cation)\b/i],
  ['Certified ScrumMaster', /\b(?:certified scrum ?master|csm|psm)\b/i],
  ['Six Sigma certification', /\b(?:six sigma (?:certification|certified|green belt|black belt)|certified six sigma)\b/i],
  ['HR certification', /\b(?:phr|sphr|shrm-?(?:cp|scp))\b/i],
] as const

export const mandatoryCue = /\b(?:valid|current|active|mandatory|must|required|essential)\b/i
const unavailable = /\b(?:no|without|not (?:yet )?(?:certified|licensed|held|current|valid)|expired|lapsed|pending|in progress|in preparation|candidate for|preparing for|renewal due|training only)\b/i

export function stripCredentialNames(text: string) {
  return catalog.reduce((line, [, pattern]) => line.replace(new RegExp(pattern.source, 'gi'), ' '), text)
}

export function scoreCredentials(jobLines: { text: string; priority: number }[], resume: string[]) {
  const requirements = new Map<string, { matches: typeof catalog[number][]; mandatory: boolean }>()
  for (const { text, priority } of jobLines) {
    if (/\b(?:not (?:a )?require(?:d|ment)|no .{0,35} required)\b/i.test(text)) continue
    const matches = catalog.filter(([, pattern]) => pattern.test(text))
    const mandatory = priority !== 1 && (priority === 3 || mandatoryCue.test(text))
    // An explicit “A or B” describes one acceptable credential requirement.
    const alternatives = matches.length === 2 && /\bor\b/i.test(text) && !/\band\b/i.test(text)
    for (const group of alternatives ? [matches] : matches.map(match => [match])) {
      const label = group.map(([name]) => name).join(' or ')
      requirements.set(label, { matches: group, mandatory: mandatory || Boolean(requirements.get(label)?.mandatory) })
    }
  }
  const evidence = resume.flatMap(line => line.split(/\r?\n/)).filter(line => !unavailable.test(line))
  const results = [...requirements].map(([label, requirement]) => ({
    label, mandatory: requirement.mandatory,
    found: requirement.matches.some(([, pattern]) => evidence.some(line => pattern.test(line))),
  }))
  const total = results.reduce((sum, credential) => sum + (credential.mandatory ? 2 : 1), 0)
  const earned = results.reduce((sum, credential) => sum + (credential.found ? credential.mandatory ? 2 : 1 : 0), 0)
  return { results, score: total ? 100 * earned / total : undefined,
    missingMandatory: results.filter(credential => credential.mandatory && !credential.found).map(credential => credential.label) }
}
