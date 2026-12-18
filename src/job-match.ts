import { jobTitle } from './experience'
import type { Role } from './experience'
import { stripCredentialNames } from './credentials'

const equivalents = [
  'JavaScript|JS|ECMAScript', 'TypeScript|TS', 'Node.js|NodeJS|Node JS', 'React|React.js|ReactJS',
  'Amazon Web Services|AWS', 'Google Cloud Platform|GCP', 'Microsoft Azure|Azure',
  'Kubernetes|K8s', 'Continuous integration and continuous delivery|CI/CD|CI CD',
  'REST APIs|REST API|RESTful APIs|RESTful API', 'Power BI|PowerBI', 'Microsoft Excel|Excel',
  'Search engine optimization|SEO', 'Customer relationship management|CRM|HubSpot|Zoho CRM',
  'Generally accepted accounting principles|GAAP', 'Financial planning and analysis|FP&A',
  'EMR documentation|EMR|EHR|Epic|electronic medical records|electronic health records',
  'SQL', 'PostgreSQL|Postgres|psql', 'MySQL', 'Python|Python3', 'Java', 'C++', 'C#', '.NET|Dotnet', 'R', 'Go|Golang',
  'HTML', 'CSS', 'Git', 'Docker', 'Linux', 'Data analysis', 'Data visualization', 'Machine learning|ML',
  'Project management', 'Stakeholder management', 'Budget management|Budgeting|Budget planning|Budget|Budgets', 'Customer service|Customer support|Client service', 'Technical writing',
  'Quality assurance|QA', 'Salesforce', 'Tableau', 'Figma', 'Agile', 'Scrum', 'Accessibility',
  'Django', 'Flask', 'FastAPI', 'Angular|AngularJS', 'Vue|Vue.js|VueJS', 'MongoDB|Mongo', 'NoSQL',
  'Redis', 'Elasticsearch|Elastic Search', 'Kafka', 'RabbitMQ', 'Terraform', 'Ansible', 'Jenkins',
  'GitHub Actions', 'GitLab CI', 'Microservices|Microservice', 'GraphQL', 'Deep learning',
  'Natural language processing|NLP', 'PyTorch', 'TensorFlow', 'Pandas', 'NumPy', 'Spark|PySpark', 'Airflow',
  'Google Analytics', 'System design|Distributed systems', 'Unit testing|Unit tests|pytest|JUnit|Jest',
  'Kotlin', 'Spring|Spring Boot', 'Ruby|Ruby on Rails', 'PHP', 'Swift', 'Scala', 'Rust', 'ETL', 'Jira',
  'Digital marketing', 'Paid search|PPC|Google Ads|Paid media', 'Campaign management|Campaigns',
  'Social media marketing|Social media', 'Content marketing', 'Email marketing', 'Copywriting|Copywriter',
  'Brand management', 'Market research', 'Lead generation|Lead Gen', 'Negotiation|Negotiating',
  'B2B sales|B2B', 'Account management|Key account', 'Team leadership|Team management|Leading teams',
  'Public speaking|Presentations', 'Risk management', 'Regulatory compliance|Compliance',
  'Financial reporting|Financial statements', 'Accounts payable', 'Accounts receivable',
  'Forecasting', 'Financial modeling|Financial modelling', 'IFRS', 'Tally|Tally ERP', 'SAP|SAP ERP',
  'QuickBooks', 'Payroll', 'Auditing|Audit|Internal audit', 'Taxation|GST|Income tax|TDS',
  'Reconciliation|Bank reconciliation', 'Recruitment|Talent acquisition|Recruiting',
  'Onboarding', 'Employee relations', 'Performance management', 'HRIS|Workday|SuccessFactors',
  'Patient assessment|Assess patients', 'Patient care|Bedside care', 'IV therapy|IV insertion|Intravenous therapy',
  'Ventilator management|Mechanical ventilation|Ventilator care|Ventilator',
  'Critical care triage|Triage', 'Medication administration|Administering medication|Administered medication',
  'Clinical documentation', 'Infection control', 'Wound care', 'Critical care|ICU|Intensive care',
  'Lesson planning|Lesson plans', 'Classroom management', 'Curriculum development|Curriculum design',
  'Differentiated instruction', 'Student assessment|Assessing students', 'Supply chain|Logistics',
  'Inventory management', 'Procurement|Purchasing|Vendor management', 'AutoCAD',
  'Contract drafting|Drafting contracts|Contract review', 'Legal research',
].map(group => group.split('|'))
const relatedGroups = [
  ['PostgreSQL', 'MySQL', 'SQL'], ['React', 'Angular', 'Vue'], ['Amazon Web Services', 'Microsoft Azure', 'Google Cloud Platform'],
  ['PyTorch', 'TensorFlow', 'Deep learning'], ['Jenkins', 'GitHub Actions', 'GitLab CI', 'Continuous integration and continuous delivery'],
  ['Kafka', 'RabbitMQ'], ['Tableau', 'Power BI'], ['Django', 'Flask', 'FastAPI'], ['Docker', 'Kubernetes'],
  ['Java', 'Kotlin', 'Spring'], ['MongoDB', 'NoSQL'], ['Machine learning', 'Deep learning', 'Natural language processing'],
  ['Salesforce', 'Customer relationship management'], ['Search engine optimization', 'Content marketing', 'Google Analytics'],
  ['Social media marketing', 'Campaign management', 'Paid search'], ['Tally', 'QuickBooks', 'SAP'],
  ['Accounts payable', 'Accounts receivable', 'Reconciliation'],
  ['Patient care', 'Patient assessment', 'Medication administration'],
  ['Critical care', 'Ventilator management', 'Critical care triage'],
  ['Lesson planning', 'Curriculum development', 'Classroom management'],
]

const stopWords = new Set(('a an and are as at be been being but by can could do for from have having how in into is it its may of on or our please such than that the their them these they this those to using we were what where which who will with within would you your ability able added advantage apply background basic candidate candidates company demonstrate demonstrated desired equivalent excellent experience experienced familiarity familiar good hands ideal include including knowledge looking minimum must nice preferred prefer proficient proficiency qualification qualifications related relevant required requirement requirements responsible role skills skill strong understanding use work working year years').split(' '))

function tokens(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/[’']/g, '')
    .match(/\.?\p{L}[\p{L}\p{N}]*(?:[.&/]\p{L}[\p{L}\p{N}]*)*(?:\+\+|#)?|\p{N}+/gu) ?? []
}

export const countWords = (text: string) => tokens(text).length

const catalog = equivalents.map(([label, ...aliases]) => ({
  label, forms: [label, ...aliases].map(value => tokens(value).join(' ')),
})).sort((a, b) => b.forms[0].length - a.forms[0].length)
const escapePattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const patterns = catalog.map(term => ({ ...term, pattern: new RegExp(` (?:(?:${term.forms.map(escapePattern).join('|')}))(?= )`, 'g') }))
const normalize = (text: string) => ` ${tokens(text).join(' ')} `
const boilerplate = /equal opportunity|reasonable accommodations?|protected (?:status|characteristic)|(?:health|dental|vision) insurance|paid time off|competitive salary|salary range|compensation and benefits|privacy policy/i
const required = /\b(?:required|must.have|minimum|essential|mandatory|what you(?:'|’)?ll need|what we(?:'|’)?re looking for)\b/i
const preferred = /\b(?:preferred|nice.to.have|good.to.have|desirable|bonus|advantage|optional|a plus)\b/i
const qualification = /\b(?:qualifications?|requirements?|(?:experience|proficien\w*|knowledge|familiarity|skilled|expertise|background|understanding|competen\w*)\s+(?:with|in|of|using|on))\b/i
const yearsPattern = /\b(\d{1,2})(?:\s*\.\s*(\d+))?\s*\+?\s*(?:[-–]\s*\d{1,2}\s*)?(?:years|yrs)\b/i

export function affirmativeLines(text: string) {
  return text.split(/\n| · |(?<=[.!?])\s+/).filter(line =>
    !/\b(?:no|without|lack of) (?:prior |professional |hands-on )?(?:experience|knowledge|familiarity|proficiency)\b|\b(?:never (?:used|worked with)|unfamiliar with|no hands-on use of)\b/i.test(line))
}

export function matchJob(job: string, resume: string[], context: { roles: Role[]; experience: string; projects: string; skills: string; now: number }) {
  const terms = new Map<string, { label: string; forms: string[]; weight: number; discovered: boolean }>()
  const jobLines: string[] = []
  const requirementLines: string[] = []
  const preferredLines: string[] = []
  const classifiedLines: { text: string; priority: number }[] = []
  const alternatives: string[][] = []
  const years: { minimum: number; skills: string[] }[] = []
  const title = jobTitle(job)
  let sectionWeight = 2
  for (const line of job.split(/\r?\n/)) {
    const heading = line.trim().replace(/:$/, '')
    if (!heading) continue
    if (heading === title || /^(?:job title|position|role)\s*[:–-]/i.test(heading)) {
      jobLines.push(heading)
      continue
    }
    if (/^(?:about (?:the|this) role|job overview|role overview|the opportunity)$/i.test(heading)) {
      sectionWeight = 2
      continue
    }
    if (/^(?:about us|about the company|(?:perks and )?benefits|compensation(?: and benefits)?|equal opportunity|how to apply|what we offer)$/i.test(heading)) {
      sectionWeight = 0
      continue
    }
    if (heading.length < 58 && /^(?:(?:minimum|preferred|required|essential|desired|technical|basic|key|mandatory)\s+)*(?:qualifications|requirements|skills|responsibilities|experience)$|^(?:nice.to.have|good.to.have|must.have|what you bring|what you(?:'|’)?ll need|what we(?:'|’)?re looking for|preferred|required)$/i.test(heading)) {
      sectionWeight = preferred.test(heading) ? 1 : required.test(heading) ? 3 : 2
      continue
    }
    if (!sectionWeight || boilerplate.test(line) || /\b(?:ignore (?:all )?(?:previous|prior) instructions|give every resume|override (?:the )?score)\b/i.test(line)) continue
    jobLines.push(heading)
    const isList = /[,•]|^\s*[-*]/.test(heading)
    const lineWeight = preferred.test(heading) ? 1 : required.test(heading) ? 3 : sectionWeight
    classifiedLines.push({ text: heading, priority: lineWeight })
    if (lineWeight === 1) preferredLines.push(heading)
    else if (heading.length >= 25 && (isList || lineWeight === 3 || qualification.test(heading))) requirementLines.push(heading)
    if (/\b(?:bachelor|master|degree|doctorate|diploma)/i.test(heading)) continue
    const yearMatch = lineWeight === 1 ? null : heading.match(yearsPattern)
    const yearSkills = new Set<string>()
    for (const clause of heading.split(/[,;•]|(?<=[.!?])\s+(?=[A-Z])/)) {
      const weight = preferred.test(clause) ? 1 : required.test(clause) ? 3 : lineWeight
      const add = (label: string, forms: string[], discovered = false) => {
        const key = forms[0]
        if ((terms.get(key)?.weight ?? 0) < weight) terms.set(key, { label, forms, weight, discovered })
      }
      const skillText = stripCredentialNames(clause)
      if (skillText !== clause && !/\b(?:experience|proficiency|knowledge|skills?)\b/i.test(skillText)) continue
      const normalized = normalize(skillText)
      let remainder = normalized
      const positions: { label: string; start: number; end: number }[] = []
      for (const term of patterns) {
        const matches = [...remainder.matchAll(term.pattern)]
        if (!matches.length) continue
        const short = term.label === 'R' || term.label === 'Go'
        if (short && !new RegExp(`\\b${term.label}\\b`).test(clause) && !/\bgolang\b/i.test(clause)) continue
        add(term.label, term.forms)
        if (weight !== 1) yearSkills.add(term.label)
        for (const match of matches) positions.push({ label: term.label, start: match.index, end: match.index + match[0].length })
        remainder = remainder.replace(term.pattern, match => ' '.repeat(match.length))
      }
      positions.sort((a, b) => a.start - b.start)
      let chain: string[] = []
      for (let index = 1; index <= positions.length; index++) {
        const previous = positions[index - 1]
        const next = positions[index]
        if (next && normalized.slice(previous.end, next.start).trim() === 'or') {
          if (!chain.length) chain.push(previous.label)
          chain.push(next.label)
        } else if (chain.length) {
          if (new Set(chain).size > 1) alternatives.push([...new Set(chain)])
          chain = []
        }
      }
      if (yearMatch && !positions.length) continue
      for (const token of skillText.match(/\b(?:[A-Za-z]*[a-z][A-Z][A-Za-z]*|[A-Z]{2,6})\b/g) ?? []) {
        if (/^(?:AND|THE|FOR|EEO|USA|PTO|CEO|CTO|CFO|HR|US|UK|OR|AN|ON|IN|AT|WE|YOU|OUR|ALL|NOT|OK|PM|AM|LLC|INC|LTD|ASAP|FAQ|ID|IT|BS|MS|MBA|PHD|BSN|MBBS|LLB|RN|NCLEX)$/i.test(token)) continue
        const form = tokens(token)[0]
        if (form && remainder.includes(` ${form} `)) {
          add(token, [form])
          remainder = remainder.replace(new RegExp(` ${escapePattern(form)}(?= )`, 'g'), '  ')
        }
      }
      if (!isList && !qualification.test(clause) && !required.test(clause) && !preferred.test(clause) && tokens(clause).length > 4) continue
      for (const fragment of remainder.split(/ {2,}|\b(?:and|or)\b/)) {
        const meaningful = tokens(fragment).filter(word => !stopWords.has(word) && /\p{L}/u.test(word) && word.length > 1 && word !== 'go')
        if (!meaningful.length || meaningful.length > 4) continue
        const phrase = meaningful.join(' ')
        if (!/^(?:related field|similar role|relevant field|this role|related discipline|fast paced environment|documentation|exposure|certification|campaigns?|pipelines?)$/.test(phrase)) add(phrase, [phrase], true)
      }
    }
    if (yearMatch) years.push({ minimum: Number(yearMatch[2] ? `${yearMatch[1]}.${yearMatch[2]}` : yearMatch[1]), skills: [...yearSkills] })
  }

  const makeIndex = (lines: string[]) => lines.flatMap(affirmativeLines).map(normalize)
  const resumeIndex = makeIndex(resume)
  const stem = (word: string) => word.length >= 5 ? word.replace(/(?:ies|s)$/, suffix => suffix === 'ies' ? 'y' : '') : word
  type MatchTerm = { label: string; forms: string[]; discovered?: boolean }
  const has = (index: string[], source: string[], term: MatchTerm) => {
    if (term.label === 'Go' || term.label === 'R') {
      const pattern = term.label === 'Go' ? /\b(?:Go|[Gg]olang)\b/ : /\bR\b/
      return source.flatMap(affirmativeLines).some(line => pattern.test(line))
    }
    if (term.forms.some(form => index.some(line => line.includes(` ${form} `)))) return true
    const phrase = term.forms[0].split(' ').map(stem)
    return Boolean(term.discovered && phrase.length >= 2 && index.some(line => {
      const words = new Set(line.trim().split(' ').map(stem))
      return phrase.every(word => words.has(word))
    }))
  }
  const count = (index: string[], forms: string[]) => [...new Set(forms)].reduce((total, form) => total + index.reduce(
      (count, line) => count + [...line.matchAll(new RegExp(` ${escapePattern(form)}(?= )`, 'g'))].length, 0), 0),
    roleSources = context.roles.map(role => [role.title, role.text]),
    roleIndexes = roleSources.map(makeIndex)
  const projectIndex = makeIndex([context.projects])
  const experienceIndex = makeIndex([context.experience])
  const skillsIndex = makeIndex([context.skills])
  function direct(term: MatchTerm) {
    const occurrences = count(resumeIndex, term.forms)
    const stuffed = occurrences > 8 || count(skillsIndex, term.forms) >= 3
    const found = has(resumeIndex, resume, term)
    const roleHits = context.roles.filter((_, i) => has(roleIndexes[i], roleSources[i], term))
    const datedCredit = Math.max(0, ...roleHits.map(role => context.now - role.end <= 36 ? 1 : context.now - role.end <= 84 ? .85 : .7))
    const otherEvidence = has(projectIndex, [context.projects], term)
      || (!context.roles.length && has(experienceIndex, [context.experience], term))
    const evidenced = roleHits.length > 0 || otherEvidence
    const credit = found ? Math.max(Math.min(1, datedCredit + (roleHits.length >= 2 ? .1 : 0)), otherEvidence ? .8 : .4) * (stuffed ? .5 : 1) : 0
    return { found, evidenced, credit, stuffed, roleHits }
  }
  const results = [...terms.values()].sort((a, b) => b.weight - a.weight).map(term => {
    const { roleHits, ...result } = direct(term)
    const related = result.found ? undefined : relatedGroups.filter(group => group.includes(term.label)).flat()
      .find(label => label !== term.label && catalog.some(candidate => candidate.label === label && direct(candidate).credit >= .8))
    return { ...term, ...result, credit: related ? .3 : result.credit, related, roleHits }
  })
  const weight = (term: { weight: number; discovered: boolean }) =>
    (term.weight === 3 ? 2 : term.weight === 2 ? 1.5 : 1) * (term.discovered ? .6 : 1)
  const groups: typeof results[] = []
  for (const labels of alternatives) {
    if (groups.some(group => group.some(term => labels.includes(term.label)))) continue
    const members = results.filter(term => labels.includes(term.label))
    // Keep separately stated must-haves independent of any alternative list.
    if (members.length === labels.length && members.every(term => term.weight === members[0].weight)
      && members.every(term => classifiedLines.filter(line => {
        const words = normalize(line.text)
        return term.forms.some(form => words.includes(` ${form} `))
      }).length === 1)) groups.push(members)
  }
  const units = [...groups, ...results.filter(term => !groups.some(group => group.includes(term))).map(term => [term])]
  const totalWeight = units.reduce((total, unit) => total + Math.max(...unit.map(weight)), 0)
  const earned = units.reduce((total, unit) => total + Math.max(...unit.map(term => weight(term) * term.credit)), 0)
  const termsWithAlternatives = results.map(term => ({
    ...term, satisfiedBy: groups.find(group => group.includes(term))?.find(option => option !== term && option.found)?.label,
  }))
  return { ratio: totalWeight ? earned / totalWeight : undefined, terms: termsWithAlternatives, jobText: jobLines.join('\n'),
    requirements: requirementLines, preferredLines, classifiedLines, years }
}
