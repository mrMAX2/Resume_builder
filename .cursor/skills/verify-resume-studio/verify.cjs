const assert = require('node:assert/strict')
const { mkdir } = require('node:fs/promises')
const { join } = require('node:path')
const { verifyAtsV2 } = require('./ats-v2.cjs')
const { chromium } = require(process.env.RESUME_VERIFY_PACKAGE)

async function verify() {
  const evidence = process.env.RESUME_VERIFY_EVIDENCE
  await mkdir(evidence, { recursive: true })
  const browser = await chromium.launch({ executablePath: process.env.RESUME_VERIFY_BROWSER })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    const browserErrors = []
    page.on('pageerror', error => browserErrors.push(error.message))
    await page.goto('http://127.0.0.1:4173/')
    assert.equal(await page.title(), 'Resume Studio')
    await verifyAtsV2(page)
    const scoring = await page.evaluate(async () => {
      const { scoreResume, scoreText } = await import('/src/scoring.ts')
      const job = 'Required skills:\nAmazon Web Services, C++, Java, REST APIs\nPreferred skills:\nKubernetes\nBenefits:\nExcel and competitive salary'
      const base = [
        { id: 'contact', title: 'Personal details', body: '', entries: [{ name: 'Taylor Smith', email: 'taylor@example.com', github: 'https://github.com/Java' }] },
        { id: 'skills', title: 'Core Skills', body: 'JavaScript, AWS, C++, RESTful API, Kubernetes' },
      ]
      const statement = 'Built RESTful APIs on AWS and reduced latency by 35%.'
      const evidence = { id: 'projects', title: 'Projects', body: '',
        entries: [{ name: 'Inventory API', tools: 'AWS', body: statement }] }
      const score = sections => scoreResume({ sections, job })
      return {
        listed: score(base),
        evidenced: score([...base, evidence]),
        hidden: score([...base, { ...evidence, hidden: true }]),
        repeated: score([...base, { ...evidence, entries: [{ ...evidence.entries[0], body: `${statement}\n${statement}` }] }]),
        stuffed: score([base[0], { ...base[1], body: `${base[1].body}, ${'AWS, '.repeat(10)}` }, evidence]),
        boilerplateOnly: scoreResume({ sections: base, job: 'Benefits:\nCompetitive salary and health insurance' }),
        parsed: scoreText('Taylor Smith\ntaylor@example.com\n+1 (512) 555-0142\nWork History\nEngineer 2021–2023\nEducation\nBA\nCore Skills\nAWS', '', ['Tables detected.']),
      }
    })
    const term = label => scoring.evidenced.terms.find(item => item.label === label)
    assert.equal(term('Amazon Web Services').evidenced, true)
    assert.equal(term('REST APIs').evidenced, true)
    assert.equal(term('C++').found, true)
    assert.equal(term('Java').found, false)
    assert.equal(term('Kubernetes').weight, 1)
    assert.equal(term('Microsoft Excel'), undefined)
    assert.ok(scoring.evidenced.value > scoring.listed.value)
    assert.equal(scoring.hidden.value, scoring.listed.value)
    assert.equal(scoring.repeated.value, scoring.evidenced.value)
    assert.equal(scoring.boilerplateOnly.mode, 'General résumé readiness')
    assert.ok(scoring.evidenced.checks.find(item => item.title === 'Keyword match').weight > 30)
    assert.equal(scoring.evidenced.checks.find(item => item.title === 'Relevant experience'), undefined)
    assert.ok(scoring.stuffed.checks.find(item => item.title === 'Keyword match').points
      < scoring.evidenced.checks.find(item => item.title === 'Keyword match').points)
    assert.equal(scoring.parsed.checks.find(item => item.title === 'Parseability').points, 75)
    assert.equal(scoring.parsed.checks.find(item => item.title === 'Structure').points, 100)
    const score = async () => Number(await page.locator('#score').textContent())
    const startingScore = await score()
    assert.equal(startingScore, 1)
    await page.getByRole('button', { name: 'Personal details', exact: true }).click()
    assert.equal(await page.getByRole('textbox', { name: 'Full name' }).inputValue(), '')
    await page.getByRole('textbox', { name: 'Full name' }).fill('Jamie Chen')
    await page.getByRole('textbox', { name: 'Email' }).fill('jamie@example.com')
    const visitor = await browser.newPage()
    await visitor.goto(page.url())
    assert.equal(await visitor.locator('#preview').getByText('Jamie Chen', { exact: true }).count(), 0)
    await visitor.getByRole('button', { name: 'Personal details', exact: true }).click()
    assert.equal(await visitor.getByRole('textbox', { name: 'Full name' }).inputValue(), '')
    await visitor.close()
    assert.ok(await score() > 1)
    await page.getByRole('textbox', { name: 'Professional headline' }).fill('Full-stack developer')
    await page.getByText('Profile links', { exact: true }).click()
    await page.getByRole('textbox', { name: 'GitHub', exact: true }).fill('github.com/jamie')
    await page.getByRole('textbox', { name: 'LeetCode', exact: true }).fill('https://leetcode.com/u/jamie/')
    assert.equal(await page.locator('#preview').getByRole('link', { name: 'GitHub' }).getAttribute('href'), 'https://github.com/jamie')
    assert.ok(await page.locator('#preview').getByText('Full-stack developer', { exact: true }).isVisible())
    await page.getByRole('button', { name: 'Add custom section' }).click()
    await page.getByRole('textbox', { name: 'Section title' }).fill('Certifications')
    await page.getByRole('textbox', { name: 'Content', exact: true }).fill('AWS Certified Cloud Practitioner')
    const row = page.locator('.section').filter({ has: page.getByRole('button', { name: 'Certifications', exact: true }) })
    await row.getByRole('button', { name: /^Move .* up$/ }).click()
    assert.equal(await page.locator('.section-name').nth(5).textContent(), 'Certifications')
    await page.getByText('Match a job description', { exact: true }).click()
    await page.getByRole('textbox', { name: 'Job description' }).fill('AWS');
    const matched = await score()
    assert.ok(await page.getByText('Listed without an example', { exact: true }).isVisible())
    await page.getByRole('button', { name: 'Hide Certifications' }).click()
    assert.ok(await score() < matched)
    assert.ok(await page.getByText('Missing terms', { exact: true }).isVisible())
    assert.equal(await page.locator('#preview').getByText('Certifications').count(), 0)
    await page.getByRole('button', { name: 'Show Certifications' }).click()
    assert.equal(await score(), matched)
    await page.reload()
    assert.equal(await score(), matched)
    assert.equal(await page.locator('.section-name').nth(5).textContent(), 'Certifications')
    assert.ok(await page.locator('#preview').getByText('AWS Certified Cloud Practitioner').isVisible())
    await page.getByRole('button', { name: 'Education', exact: true }).click()
    const education = page.locator('[data-id="education"]')
    const school = education.getByRole('group', { name: 'Education 1' })
    await school.getByLabel('Education level').selectOption('School')
    await school.getByLabel('School, college, or university name').fill('Central High School')
    await school.getByLabel('End year').fill('2021')
    await school.getByLabel('CGPA, GPA, or percentage').fill('92%')
    await school.getByLabel('Institution location').fill('Pune, India')
    await school.getByLabel('Education headline').fill('Secondary education')
    await education.getByRole('button', { name: 'Add education' }).click()
    const university = education.getByRole('group', { name: 'Education 2' })
    await university.getByLabel('Education level').selectOption('University')
    await university.getByLabel('School, college, or university name').fill('State University')
    await university.getByLabel('CGPA, GPA, or percentage').fill('8.7/10')
    assert.ok(await page.locator('#preview').getByText('Central High School').isVisible())
    assert.ok(await page.locator('#preview').getByRole('heading', { name: 'Secondary education' }).isVisible())
    assert.ok(await page.locator('#preview').getByText(/Central High School · Pune, India/).isVisible())
    assert.ok(await page.locator('#preview').getByRole('heading', { name: 'University' }).isVisible())
    assert.ok(await page.locator('#preview').getByText('State University · Grade: 8.7/10').isVisible())
    const structuredScore = await score()
    for (const [name, id] of [['Classic', 'classic'], ['Modern', 'modern'], ['Compact', 'compact']]) {
      await page.getByRole('radio', { name }).check()
      assert.equal(await page.locator('#preview').getAttribute('data-template'), id)
      assert.equal(await score(), structuredScore)
      await page.screenshot({ path: join(evidence, `template-${id}.png`), fullPage: true })
    }
    await page.getByRole('combobox', { name: 'Appearance' }).selectOption('dark')
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
    assert.equal(await page.locator('#appearance').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(34, 34, 34)')
    await page.reload()
    assert.equal(await page.getByRole('combobox', { name: 'Appearance' }).inputValue(), 'dark')
    assert.equal(await page.getByRole('radio', { name: 'Compact' }).isChecked(), true)
    assert.ok(await page.locator('#preview').getByText('State University').isVisible())
    const wordDownload = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download Word' }).click()
    const word = await wordDownload
    assert.equal(word.suggestedFilename(), 'Jamie Chen-resume.docx')
    await word.saveAs(join(evidence, 'resume.docx'))
    await page.screenshot({ path: join(evidence, 'desktop.png'), fullPage: true })
    await page.emulateMedia({ media: 'print' })
    assert.equal(await page.getByRole('button', { name: 'Save as PDF' }).isVisible(), false)
    assert.equal(await page.getByRole('button', { name: 'Download Word' }).isVisible(), false)
    assert.ok(await page.locator('#preview').isVisible())
    assert.equal(await page.getByRole('radio', { name: 'Compact' }).isVisible(), false)
    assert.equal(await page.getByText('Page 1 of 1', { exact: true }).isVisible(), false)
    await page.pdf({ path: join(evidence, 'resume.pdf'), preferCSSPageSize: true, displayHeaderFooter: true })
    await page.emulateMedia({ media: 'screen' })
    await page.getByText('Check an exported PDF or Word file', { exact: true }).click()
    const file = page.getByLabel('Résumé file')
    for (const filename of ['resume.docx', 'resume.pdf']) {
      await file.setInputFiles(join(evidence, filename))
      await page.locator('#file-report').getByText(/^File score \d+\/100$/).waitFor()
      assert.ok(await page.locator('#file-report').getByText('Parseability', { exact: true }).isVisible())
    }
    await page.getByText('Check an exported PDF or Word file', { exact: true }).click()
    await page.getByText('Match a job description', { exact: true }).click()
    await page.getByLabel('Job description').fill('Registered Nurse – ICU\nRequirements:\nValid RN license and current BLS and ACLS certification')
    assert.ok(await page.locator('#credential-alert').isVisible())
    assert.match(await page.locator('#credential-alert').textContent(), /RN license, BLS, ACLS/)
    assert.ok(await score() <= 55)
    await page.getByLabel('Scoring profile').selectOption('business')
    await page.reload()
    assert.equal(await page.getByLabel('Scoring profile').inputValue(), 'business')
    assert.match(await page.locator('#score-mode').textContent(), /Business/)
    assert.ok(await page.locator('#credential-alert').isVisible())
    await page.setViewportSize({ width: 360, height: 800 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    await page.screenshot({ path: join(evidence, 'mobile.png'), fullPage: true })
    await page.setViewportSize({ width: 320, height: 800 })
    await page.waitForFunction(() => document.querySelector('.page-sheet .paper').getBoundingClientRect().right <= window.innerWidth)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    await page.getByRole('combobox', { name: 'Appearance' }).selectOption('light')
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light')
    await page.evaluate(() => localStorage.setItem('resume-studio-v1', JSON.stringify({
      job: '',
      sections: [{ id: 'education', title: 'Education', body: 'Previously entered college and credential' }],
    })))
    await page.reload()
    assert.ok(await page.locator('#preview').getByText('Previously entered college and credential').isVisible())
    await page.getByRole('button', { name: 'Education', exact: true }).click()
    assert.equal(await page.getByLabel('Previously saved text').inputValue(), 'Previously entered college and credential')

    await page.evaluate(() => localStorage.setItem('resume-studio-v1', JSON.stringify({
      job: '',
      sections: [{ id: 'summary', title: 'Summary', body: '' }],
    })))
    await page.reload()
    await page.getByRole('button', { name: 'Summary', exact: true }).click()
    const summary = page.getByRole('textbox', { name: 'Summary' })
    const lines = count => Array.from({ length: count }, (_, index) => `Line ${index + 1} of résumé content.`)
    await summary.fill(lines(57).join('\n'))
    assert.equal(await page.locator('.page-sheet').count(), 1)
    assert.equal(await page.locator('.page-sheet .paper').first().getAttribute('data-fit'), 'tight')
    assert.ok(await page.getByText('Page 1 of 1', { exact: true }).isVisible())

    await summary.fill(lines(155).join('\n'))
    const pageCount = await page.locator('.page-sheet').count()
    assert.equal(pageCount, 3)
    assert.ok(await page.getByText('Page 3 of 3', { exact: true }).isVisible())
    const rendered = (await page.locator('.page-content').allTextContents()).join(' ').replace(/\s+/g, ' ')
    assert.ok(lines(155).every(line => rendered.includes(line)))
    assert.ok(await page.locator('.page-content').evaluateAll(nodes => nodes.every(node => node.scrollHeight <= node.clientHeight)))
    await page.emulateMedia({ media: 'print' })
    await page.pdf({ path: join(evidence, 'resume-three-pages.pdf'), preferCSSPageSize: true, displayHeaderFooter: true })
    assert.deepEqual(browserErrors, [])
    console.log('Verified weighted ATS scoring, PDF and Word parsing, both downloads, mobile appearance, and paginated PDF output.')
  } finally {
    await browser.close()
  }
}

verify().catch(error => {
  console.error(error)
  process.exitCode = 1
})
