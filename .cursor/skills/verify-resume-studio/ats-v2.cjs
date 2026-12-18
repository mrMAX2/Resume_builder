const assert = require('node:assert/strict')
const { verifyAtsV3 } = require('./ats-v3.cjs')

const job = `Senior Backend Engineer

About the role
Join our platform team to build scalable services for millions of users.

Requirements:
- 5+ years of professional software development experience
- Strong Python skills and experience building REST APIs
- Hands-on experience with Kubernetes and AWS
- Experience with TypeScript and PostgreSQL
- Bachelor's degree in Computer Science or related field

Nice to have:
- Docker and CI/CD pipelines
- Machine learning exposure`

const cases = [
  ['good match', 1, `Jane Doe
jane@example.com +91 98765 43210
Senior backend engineer with 7 years building distributed systems.

Experience
Senior Software Engineer, Acme Corp  Jan 2021 - Present
- Built Python REST APIs on AWS serving 2M users, reduced p99 latency by 35%
- Migrated 40 services to Kubernetes, cutting infra cost by $40000 annually
- Led a team of 6 and improved deploy time by 50% with CI/CD pipelines
- Designed PostgreSQL schemas and TypeScript internal tooling

Software Engineer, Beta Labs  Jun 2018 - Dec 2020
- Developed Django services with PostgreSQL, handled 10x traffic growth
- Implemented Docker based builds and automated tests, coverage up 30%

Education
B.Tech Computer Science 2014-2018

Skills
Python, TypeScript, Kubernetes, AWS, PostgreSQL, Docker`],
  ['junior', 0, `Raj Kumar
raj@example.com +91 90000 11111

Experience
Software Engineer Intern, Gamma  Jun 2025 - Dec 2025
- Built Flask endpoints in Python and wrote unit tests
- Used Docker to containerise a small service

Education
B.Tech Computer Science 2021-2025

Skills
Python, Flask, MySQL, Docker, Git`],
  ['keyword stuffer', 0, `Sam Fake
sam@example.com +1 555 123 4567

Experience
Office Assistant, Delta  Jan 2022 - Present
- Responsible for filing documents and answering phones

Education
B.Com 2018-2021

Skills
Python Python Python Kubernetes Kubernetes Kubernetes AWS AWS AWS TypeScript TypeScript
PostgreSQL PostgreSQL Docker Docker CI/CD CI/CD Machine Learning Python Kubernetes AWS
Python Kubernetes AWS TypeScript Python Kubernetes AWS TypeScript Python AWS Python`],
  ['unrelated field', 0, `Meera Shah
meera@example.com +91 98000 22222

Experience
Marketing Manager, Zeta  Jan 2016 - Present
- Led social media campaigns that grew followers by 80%
- Managed a Rs 50 lakh annual budget and 5 agencies

Education
MBA 2014-2016

Skills
SEO, Google Analytics, Salesforce, Excel`],
]

async function verifyAtsV2(page, modules = { scoring: '/src/scoring.ts', experience: '/src/experience.ts' }) {
  const { reports, overlap, recency, scoped, alternatives, separate, negated } = await page.evaluate(async ({ job, cases, modules }) => {
    const { scoreText } = await import(modules.scoring)
    const { parseRoles, totalYears } = await import(modules.experience)
    const now = 2026 * 12 + 11
    const reports = cases.map(([name, label, text]) => ({ name, label, ...scoreText(text, job, [], now) }))
    const overlap = totalYears(parseRoles('Engineer, A Jan 2020 - Dec 2022\nEngineer, B Jan 2022 - Dec 2023', now))
    const sample = end => scoreText(`Experience\nEngineer Jan 2017 - Dec ${end}\n- Built Python tools\nSkills\nPython`, 'Requirements:\nPython', [], now)
    const resume = 'Experience\nEngineer Jan 2018 - Dec 2025\n- Built Java services\nEngineer Jan 2026 - Jun 2026\n- Built Python tools'
    return {
      reports, overlap,
      recency: [sample(2025), sample(2018)].map(report => report.terms.find(term => term.label === 'Python')?.credit),
      scoped: scoreText(resume, 'Requirements:\n5+ years of Python experience\nJava', [], now),
      alternatives: scoreText(resume, 'Requirements:\nJava or Kotlin', [], now),
      separate: scoreText(resume, 'Requirements:\nJava or Kotlin\nKotlin', [], now),
      negated: scoreText('Experience\nEngineer Jan 2024 - Present\n- Never used Python', 'Requirements:\nPython', [], now),
    }
  }, { job, cases, modules })
  const [good, junior, stuffer, unrelated] = reports
  assert.equal(overlap, 4)
  assert.deepEqual(recency, [1, .7])
  const experience = scoped.checks.find(check => check.title === 'Relevant experience')
  assert.equal(experience.points, 5)
  assert.match(experience.tip, /0\.5 of 5 requested years for Python/)
  assert.equal(alternatives.terms.find(term => term.label === 'Kotlin').satisfiedBy, 'Java')
  assert.equal(alternatives.checks.find(check => check.title === 'Keyword match').points, 100)
  assert.equal(separate.terms.find(term => term.label === 'Kotlin').satisfiedBy, undefined)
  assert.equal(negated.terms.find(term => term.label === 'Python').found, false)
  assert.ok(reports.slice(1).every(report => good.value > report.value))
  assert.ok(junior.value > stuffer.value)
  assert.equal(good.relevantYears, 103 / 12)
  assert.equal(junior.relevantYears, 7 / 12)
  assert.equal(stuffer.relevantYears, 0)
  assert.equal(unrelated.relevantYears, 0)
  assert.ok(stuffer.terms.some(term => term.stuffed))
  assert.ok(junior.terms.some(term => term.label === 'PostgreSQL' && !term.found))
  assert.equal(good.checks.find(check => check.title === 'Education match').points, 100)
  assert.ok(good.checks.find(check => check.title === 'Requirement coverage').points > 0)
  const ranked = [...reports].sort((a, b) => b.value - a.value)
  const negatives = reports.filter(report => !report.label)
  const auc = negatives.reduce((wins, report) => wins + (good.value > report.value ? 1 : good.value === report.value ? .5 : 0), 0) / negatives.length
  const precisionAt2 = ranked.slice(0, 2).reduce((sum, report) => sum + report.label, 0) / 2
  const ranks = values => values.map(value => values.filter(item => item < value).length
    + (values.filter(item => item === value).length + 1) / 2 - (values.length + 1) / 2)
  const scoreRanks = ranks(reports.map(report => report.value))
  const labelRanks = ranks(reports.map(report => report.label))
  const spearman = scoreRanks.reduce((sum, rank, index) => sum + rank * labelRanks[index], 0)
    / Math.sqrt(scoreRanks.reduce((sum, rank) => sum + rank ** 2, 0) * labelRanks.reduce((sum, rank) => sum + rank ** 2, 0))
  console.log(ranked.map(report => `${report.name}: ${report.value}/100`).join(' · '))
  console.log(`Toy cases: AUC ${auc.toFixed(2)} · precision@2 ${precisionAt2.toFixed(2)} · Spearman ${spearman.toFixed(2)}`)
  await verifyAtsV3(page, cases[0][2], cases[3][2], modules.scoring)
}

module.exports = { verifyAtsV2 }
