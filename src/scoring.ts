import { affirmativeLines, countWords, matchJob } from './job-match'
import { sectionText } from './resume'
import { requirementCoverage } from './text-similarity'
import { currentMonth, degreeLevel, jobTitle, parseRoles, titleScore, totalYears } from './experience'
import { scoreCredentials } from './credentials'
import type { Resume, ScoringProfile } from './resume'

const profiles = {
  default: { keyword: 28, coverage: 15, experience: 14, title: 8, education: 5, structure: 9, parse: 9, content: 6, credentials: 6 },
  business: { keyword: 24, coverage: 14, experience: 16, title: 10, education: 4, structure: 8, parse: 8, content: 12, credentials: 4 },
  licensed: { keyword: 20, coverage: 12, experience: 12, title: 8, education: 8, structure: 7, parse: 8, content: 5, credentials: 20 },
}

const aliases: Record<string, string[]> = {
  contact: ['contact', 'personal details', 'contact information'],
  experience: ['experience', 'work experience', 'employment', 'work history', 'employment history', 'professional experience', 'career history', 'internships', 'internship', 'clinical experience', 'teaching experience', 'relevant experience', 'professional background', 'where ive worked'],
  education: ['education', 'academic background', 'qualifications', 'academics', 'education and training'],
  skills: ['skills', 'core skills', 'technical skills', 'core competencies', 'technologies', 'key skills', 'skills and tools', 'tech stack', 'areas of expertise', 'clinical skills'],
  summary: ['summary', 'profile', 'objective', 'about me', 'professional summary', 'career summary', 'career objective'],
  projects: ['projects', 'personal projects', 'selected projects', 'academic projects', 'key projects'],
  certifications: ['certifications', 'certificates', 'licenses', 'licences', 'licenses and certifications', 'licences and certifications', 'professional certifications', 'courses', 'training'],
}
const actions = /^(?:led|built|designed|delivered|reduced|increased|launched|automated|migrated|improved|developed|implemented|optimized|managed|created|architected|scaled|deployed|drove|owned|established|negotiated|analyzed|streamlined|mentored|shipped|cut|grew|boosted|generated|administered|trained|supervised|coordinated|taught|prepared|audited|documented|provided|supported|resolved|monitored|treated|assessed)\b/i
const metrics = /(?:[$€£₹]\s*\d[\d,.]*|\b\d+(?:[.,]\d+)?\s*(?:%|hours?\b|days?\b|ms\b|seconds?\b|users?\b|customers?\b|employees?\b|projects?\b|products?\b|clients?\b|requests?\b|records?\b|patients?\b|tickets?\b|teams?\b|orders?\b))/gi
const weak = /\b(?:responsible for|duties included|worked on|helped with|assisted in|involved in)\b/i
const bullet = /^[-*•▪●◦►]\s*/
const clean = (value: string) => value.replace(/(?:https?:\/\/|www\.)\S+|\b[\w.-]+\.(?:com|org|net|io|dev)\/\S+|[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi, '').trim()

function detectSections(text: string) {
  const sections = new Map<string, string[]>()
  let current = 'contact'
  for (const line of text.split(/\r?\n/)) {
    const heading = line.trim().toLowerCase().replace(/[^a-z ]/g, '').trim()
    const key = !line.trim().endsWith('.') && Object.keys(aliases).find(id => aliases[id].includes(heading))
    if (key) {
      current = key
      continue
    }
    const content = sections.get(current) ?? []
    content.push(line)
    sections.set(current, content)
  }
  return [...sections].map(([id, lines]) => ({ id, text: lines.join('\n').trim() }))
}

export function scoreText(text: string, job: string, warnings: string[], now = currentMonth(), profile: ScoringProfile = 'auto') {
  const normalized = text.normalize('NFKC').replace(/\u00a0/g, ' ')
  return evaluate(detectSections(normalized), job, warnings, now, profile, normalized)
}

export function scoreResume({ sections, job, scoringProfile = 'auto' }: Resume) {
  return evaluate(sections.filter(section => !section.hidden)
    .map(section => ({ id: section.id, text: sectionText(section) })), job, [], currentMonth(), scoringProfile)
}

function evaluate(sections: { id: string; text: string }[], job: string, parseWarnings: string[], now: number, selectedProfile: ScoringProfile, documentText?: string) {
  const get = (id: string) => sections.filter(section => section.id === id).map(section => section.text).join('\n')
  const text = documentText ?? sections.map(section => section.text).join('\n')
  const contact = documentText ?? get('contact')
  const warnings = [...parseWarnings]
  const hasEmail = /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(contact)
  const hasPhone = contact.split('\n').some(line => /(?<!\d)\+?\d(?:[ ().-]*\d){7,14}(?!\d)/.test(line.replace(/\b(?:19|20)\d{2}\s*[-–—]\s*(?:19|20)\d{2}\b/g, '')))
  if (!hasEmail) warnings.push('No email address detected.')
  if (!hasPhone) warnings.push('No phone number detected.')
  const garbled = (text.match(/[\uFFFD\uE000-\uF8FF]/g) ?? []).length > text.length * .005
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean)
  const fragmented = lines.length > 3 && lines.filter(line => line.length <= 2).length > lines.length * .3
  if (garbled) warnings.push('Garbled or icon-font characters detected.')
  if (fragmented) warnings.push('Many lines contain only one or two characters. Check the file’s text extraction.')
  const parse = Math.max(0, 100 - 25 * parseWarnings.length - 20 * Number(!hasEmail) - 10 * Number(!hasPhone) - 20 * Number(garbled) - 20 * Number(fragmented))
  const required = ['experience', 'education', 'skills']
  const missing = required.filter(id => !get(id).trim())
  const roles = parseRoles(get('experience'), now)
  const dated = roles.length > 0
  const structure = Math.max(0, 100 * (required.length - missing.length) / required.length - (!dated && get('experience').trim() ? 25 : 0))
  const structureTips = missing.map(id => `Add a clearly labeled ${id} section.`)
  if (!dated && get('experience').trim()) structureTips.push('Use a date range such as Jan 2022 – Mar 2024 for each role.')

  const relevant = sections.filter(section => section.id !== 'contact').map(section => clean(section.text))
  const experience = clean(get('experience'))
  const projects = clean(get('projects'))
  const match = matchJob(job, relevant, { roles: roles.map(role => ({ ...role, text: clean(role.text) })), experience, projects, skills: clean(get('skills')), now })
  const targeted = Boolean(match.jobText.trim())
  const nonPreferred = match.jobText.split('\n').filter(line => !match.preferredLines.includes(line))
  const years = totalYears(roles)
  const relevantRoles = new Set(match.terms.filter(term => term.weight !== 1).flatMap(term => term.roleHits))
  const hasCoreTerms = match.terms.some(term => term.weight !== 1)
  const relevantYears = totalYears(hasCoreTerms ? [...relevantRoles] : roles)
  const yearsChecks = match.years.filter(requirement => requirement.minimum > 0).map(requirement => {
    const scopedRoles = new Set(match.terms.filter(term => requirement.skills.includes(term.label)).flatMap(term => term.roleHits))
    if (requirement.skills.includes('Digital marketing')) {
      for (const role of roles) {
        const examples = affirmativeLines(role.text).join(' ')
        if (/\bmarketing\b/i.test(role.title)
          && /\b(?:social media campaigns?|paid search|email campaigns?|search engine optimization|SEO|Google Ads)\b/i.test(examples)) scopedRoles.add(role)
      }
    }
    const evidencedYears = requirement.skills.length ? totalYears([...scopedRoles]) : relevantYears
    return { ...requirement, evidencedYears, score: 100 * Math.min(1, evidencedYears / requirement.minimum) ** 1.3 }
  })
  const yearsScore = yearsChecks.length ? Math.min(...yearsChecks.map(requirement => requirement.score)) : undefined
  const requiredDegree = Math.max(0, ...nonPreferred.map(line => degreeLevel(line, /\bor\b/i.test(line)) ?? 0))
  const actualDegree = degreeLevel(get('education'))
  const degreeScore = requiredDegree ? actualDegree ? Math.max(0, 100 - 40 * Math.max(0, requiredDegree - actualDegree)) : 40 : undefined
  const title = targeted ? jobTitle(job) : undefined
  const credentials = scoreCredentials(match.classifiedLines, relevant)
  const profile = selectedProfile !== 'auto' ? selectedProfile
    : /\b(?:nurs\w*|physician|teacher|attorney|licensed|accountant|pharmacist)\b/i.test(title ?? '')
      ? 'licensed' : /\b(?:marketing|sales|operations|business|account manager)\b/i.test(title ?? '') ? 'business' : 'default'
  const weights = profiles[profile] ?? profiles.default
  const headline = `${get('contact').split('\n').slice(0, 4).join(' ')} ${get('summary').split('\n')[0]}`
  const matchedTitle = title && (roles.length || headline.trim()) ? titleScore(title, roles, headline, years) : undefined
  const evidenceLines = [...new Set([experience, projects].join('\n').split('\n').map(line => line.trim()).filter(Boolean))]
  const bulletLines = evidenceLines.filter(line => bullet.test(line)).map(line => line.replace(bullet, ''))
  const examples = bulletLines.length ? bulletLines : evidenceLines.filter(line => line.length > 40)
  const coverageLines = [...evidenceLines, ...get('summary').split('\n')].flatMap(affirmativeLines)
    .filter(line => line.trim().length > 20).map(line => line.replace(bullet, ''))
  const coverage = requirementCoverage(match.requirements.filter(line =>
    !/\b\d+\s*\+?\s*(?:years|yrs)\b|\b(?:degree|bachelor|master)\b/i.test(line)), coverageLines)
  const count = Math.max(1, examples.length)
  const quantified = examples.filter(line => (line.match(metrics) ?? []).length || /\b\d+x\b/i.test(line)).length / count
  const verbs = examples.filter(line => actions.test(line)).length / count
  const vague = examples.filter(line => weak.test(line)).length / count
  const concreteExamples = examples.filter(line => actions.test(line) && countWords(line) >= 8).length
  const content = 40 * Math.min(1, quantified / .4) + 30 * Math.min(1, verbs / .6)
    + 15 * Math.min(1, concreteExamples / 3) + (examples.length ? 15 * (1 - Math.min(1, vague * 3)) : 0)
  const contentTips = []
  if (quantified < .25) contentTips.push('Quantify impact where you can, using results such as time saved or customers served.')
  if (verbs < .4) contentTips.push('Start achievement bullets with a specific action.')
  if (vague > .1) contentTips.push('Replace vague duties with examples of what you achieved.')
  if (!concreteExamples) contentTips.push('Include a concrete example of what you did and the result.')
  const found = match.terms.filter(term => term.found).length
  const supported = match.terms.filter(term => term.evidenced).length
  const termWarnings = match.terms.some(term => term.stuffed) ? ['Repeated skills reduced keyword credit.'] : []
  const checks = [
    { title: 'Keyword match', raw: match.ratio === undefined ? undefined : match.ratio * 100, weight: weights.keyword,
      tip: `${found} terms found in the résumé. ${supported} appear in Experience or Projects. One accepted option can satisfy an either/or requirement. ${termWarnings.join(' ')}`.trim() },
    { title: 'Requirement coverage', raw: coverage, weight: weights.coverage / 2, tip: 'Compares each job requirement with its closest Experience, Projects, or Summary line using TF-IDF.' },
    { title: 'Relevant experience', raw: yearsScore, weight: weights.experience,
      tip: yearsChecks.map(requirement => `${requirement.evidencedYears.toFixed(1)} of ${requirement.minimum} requested years${requirement.skills.length ? ` for ${requirement.skills.join(' / ')}` : ''}.`).join(' ') + ' Overlapping dates count once.' },
    { title: 'Job title match', raw: matchedTitle, weight: weights.title, tip: title ? `Compares the target title “${title}” with your roles and headline.` : '' },
    { title: 'Education match', raw: degreeScore, weight: weights.education, tip: 'Checks the acceptable education level. Add the exact qualification if applicable.' },
    { title: 'Credentials', raw: credentials.score, weight: weights.credentials, tip: credentials.missingMandatory.length
      ? `The score is capped at 55 because these required credentials were not found: ${credentials.missingMandatory.join(', ')}.`
      : `${credentials.results.filter(item => item.found).length} of ${credentials.results.length} requested credentials found in résumé text.` },
    { title: 'Structure', raw: structure, weight: weights.structure, tip: structureTips.join(' ') || 'Experience, Education, Skills, and role dates detected.' },
    { title: 'Parseability', raw: parse, weight: weights.parse, tip: warnings.join(' ') || (documentText === undefined ? 'Contact details and the builder’s single-column layout were checked.' : 'No file parsing warnings detected.') },
    { title: 'Content quality', raw: content, weight: weights.content, tip: contentTips.join(' ') || 'The résumé includes specific actions and measurable results.' },
  ].filter((check): check is typeof check & { raw: number } => check.raw !== undefined)
  const totalWeight = checks.reduce((sum, check) => sum + check.weight, 0)
  const report = checks.map(check => ({
    title: check.title, points: Math.round(check.raw), max: 100, tip: check.tip,
    weight: Math.round(check.weight / totalWeight * 100),
  }))
  const overall = checks.reduce((sum, check) => sum + check.raw * check.weight, 0) / totalWeight
  const confidence = !targeted || countWords(match.jobText) < 60 || match.terms.length < 3 || !roles.length || warnings.length >= 2
    ? 'low' : match.terms.length >= 6 && checks.length >= 7 && !warnings.length && !termWarnings.length ? 'high' : 'medium'
  const value = text.trim() ? Math.max(1, Math.min(credentials.missingMandatory.length ? 55 : 100, Math.round(overall))) : 1
  return { value, checks: report, terms: match.terms, confidence, profile, credentials,
    years, relevantYears, mode: targeted ? 'Job match and résumé quality' : 'General résumé readiness' }
}
