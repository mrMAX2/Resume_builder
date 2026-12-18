import './style.css'
import { example, sectionText } from './resume'
import { scoreResume, scoreText } from './scoring'
import type { Resume, ScoringProfile, Section } from './resume'
import { customForm, educationLevels, entryLines, forms, profileFields, templates } from './fields'
import { renderPages, sizePages } from './pages'

const key = 'resume-studio-v1'
const themeKey = 'resume-studio-theme'
const resume: Resume = (() => {
  try {
    const saved = localStorage.getItem(key)
    if (saved) return JSON.parse(saved) as Resume
  } catch { /* Start with the example if browser storage is unavailable. */ }
  return structuredClone(example)
})()
const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const escaped = (text: string) => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)

find('#app').innerHTML = `
  <header><strong class="brand"><span aria-hidden="true">▤</span> Resume Studio</strong>
    <div class="toolbar"><span id="save" role="status"></span>
      <select id="appearance" aria-label="Appearance"><option value="light">Light mode</option><option value="dark">Dark mode</option></select>
      <button class="export-button" id="word">Download Word</button><button class="primary" id="print">Save as PDF</button>
    </div></header>
  <main><div class="intro"><h1>Résumé builder</h1><p>Build your résumé and check its ATS readiness as you type.</p></div>
    <div class="workspace">
      <section aria-labelledby="sections-title"><div class="heading"><h2 id="sections-title">Résumé sections</h2><button id="clear" class="link">Clear example</button></div>
        <div id="sections"></div><button class="add" id="add">＋ Add custom section</button>
      </section>
      <div>
        <section class="score-card" aria-labelledby="score-title">
          <div class="score-main"><div><h2 id="score-title">Live ATS score</h2><p id="score-mode"></p></div>
            <div id="gauge" class="gauge"><div><output id="score" aria-label="ATS score out of 100"></output><small>/ 100</small></div></div></div>
          <p id="credential-alert" class="job-feedback" hidden></p>
          <details><summary>Scoring breakdown</summary><div id="checks"></div></details>
          <details><summary>Match a job description</summary><label>Job description<textarea id="job" rows="4" placeholder="Paste a job description"></textarea></label>
            <label>Scoring profile<select id="scoring-profile"><option value="auto">Automatic</option><option value="default">General</option><option value="business">Business</option><option value="licensed">Licensed professions</option></select></label>
            <div id="job-terms"></div>
          </details>
          <details><summary>Check an exported PDF or Word file</summary>
            <label>Résumé file<input id="ats-file" type="file" accept=".pdf,.docx"></label>
            <div id="file-report" aria-live="polite"></div>
          </details>
        </section>
        <div class="heading preview-heading"><h2>Live preview</h2></div>
        <fieldset class="template-picker"><legend>Résumé template</legend>
          ${templates.map(template => `<label class="template-option">
            <input type="radio" name="template" value="${template.id}" ${template.id === resume.template ? 'checked' : ''}>
            <span class="template-sheet template-sheet-${template.id}" aria-hidden="true"><i></i><b></b><b></b><b></b></span>
            <span>${template.name}</span>
          </label>`).join('')}
        </fieldset>
        <div id="preview" aria-label="Résumé preview"></div>
      </div>
    </div>
  </main>`

const sections = find('#sections')
const preview = find('#preview')
const resumeContent = document.createElement('div')
new ResizeObserver(() => requestAnimationFrame(() => sizePages(preview))).observe(preview)
const expanded = new Set<string>()
const job = find<HTMLTextAreaElement>('#job')
const clear = find<HTMLButtonElement>('#clear')
const formFor = (id: string) => id.startsWith('custom-') ? customForm : forms[id]
const sample = (section: Section) => example.sections.some(original => original.id === section.id
  && Boolean(sectionText(section)) && sectionText(original) === sectionText(section))
const template = find<HTMLFieldSetElement>('.template-picker')
if (!template.querySelector(':checked')) find<HTMLInputElement>('[name="template"][value="classic"]').checked = true
const appearance = find<HTMLSelectElement>('#appearance')
try {
  appearance.value = localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light'
} catch { /* Light mode stays available without storage. */ }
document.documentElement.dataset.theme = appearance.value
appearance.addEventListener('change', () => {
  document.documentElement.dataset.theme = appearance.value
  try { localStorage.setItem(themeKey, appearance.value) } catch { /* Use the setting for this session. */ }
})

function profileUrl(value: string) {
  try {
    const link = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`)
    return (link.protocol === 'https:' || link.protocol === 'http:') && link.hostname.includes('.') ? link.href : ''
  } catch {
    return ''
  }
}

function renderFields(section: Section) {
  const form = formFor(section.id)
  if (!form) return `<label>${escaped(section.title)}<textarea data-field="body" rows="4">${escaped(section.body)}</textarea></label>`

  const entries = section.entries?.length ? section.entries : [{}]
  const fields = entries.map((entry, index) => {
    const controls = form.fields.map(field => {
      const value = entry[field.key] ?? ''
      const data = `data-entry="${index}" data-field="${field.key}"`
      if (field.key === 'level') {
        return `<label>${field.label}<select ${data}><option value="">Select level</option>${educationLevels.map(level =>
          `<option ${level === value ? 'selected' : ''}>${level}</option>`).join('')}</select></label>`
      }
      if (field.multiline) {
        return `<label class="wide">${field.label}<textarea ${data} rows="3">${escaped(value)}</textarea></label>`
      }
      const type = field.url ? 'url' : field.key === 'email' ? 'email' : field.key === 'phone' ? 'tel' : 'text'
      return `<label>${field.label}<input ${data} type="${type}" value="${escaped(value)}"></label>`
    })
    if (section.id === 'contact') {
      const split = form.fields.findIndex(field => field.url)
      return `<div class="entry-fields">${controls.slice(0, split).join('')}</div>
        <details class="profile-fields" ${profileFields.some(field => entry[field.key]?.trim()) ? 'open' : ''}>
          <summary>Profile links</summary><div class="entry-fields">${controls.slice(split).join('')}</div>
        </details>`
    }
    const fieldMarkup = controls.join('')
    return form.repeat ? `<fieldset class="entry"><legend>${form.name} ${index + 1}</legend><div class="entry-fields">${fieldMarkup}</div>
      <button class="link remove" data-action="remove-entry" data-index="${index}" ${section.entries?.length ? '' : 'hidden'}>Remove ${form.name.toLowerCase()} ${index + 1}</button></fieldset>`
      : `<div class="entry-fields">${fieldMarkup}</div>`
  }).join('')
  return `${section.body ? `<label>Previously saved text<textarea data-field="body" rows="4">${escaped(section.body)}</textarea></label>` : ''}
    ${fields}${form.repeat ? `<button class="entry-add" data-action="add-entry">Add ${form.name.toLowerCase()}</button>` : ''}`
}

function renderEditor() {
  sections.innerHTML = resume.sections.map((section, index) => {
    const title = escaped(section.id === 'contact' ? 'Personal details' : section.title.trim() || 'Custom section')
    const open = expanded.has(section.id)
    const custom = section.id.startsWith('custom-')
    return `<div class="section" data-id="${section.id}">
      <div class="section-bar"><button class="toggle" data-action="expand" aria-expanded="${open}" aria-controls="fields-${section.id}">
        <span class="section-icon" aria-hidden="true">≡</span><span class="section-name">${title}</span><span class="chevron" aria-hidden="true">${open ? '⌃' : '⌄'}</span></button>
        <div class="moves">
          <button data-action="up" aria-label="Move ${title} up" ${index === 0 ? 'disabled' : ''}>↑</button>
          <button data-action="down" aria-label="Move ${title} down" ${index === resume.sections.length - 1 ? 'disabled' : ''}>↓</button>
          <button data-action="hide" aria-label="${section.hidden ? 'Show' : 'Hide'} ${title}">${section.hidden ? 'Show' : 'Hide'}</button>
        </div></div>
      <div class="fields" id="fields-${section.id}" ${open ? '' : 'hidden'}>
        ${custom ? `<label>Section title<input data-field="title" value="${escaped(section.title)}" placeholder="e.g. Certifications"></label>` : ''}
        ${renderFields(section)}
        ${custom ? '<button class="link remove" data-action="remove">Remove section</button>' : ''}
      </div></div>`
  }).join('')
}

function checkMarkup(checks: ReturnType<typeof scoreResume>['checks']) {
  return checks.map(check => `<div class="check"><strong>${check.title}</strong> <span>${check.points}/${check.max}</span>
    <p>${escaped(check.tip)} <small>(${check.weight}% of overall)</small></p></div>`).join('')
}

function termMarkup(terms: ReturnType<typeof scoreResume>['terms']) {
  const missing = terms.filter(term => !term.found && !term.related && !term.satisfiedBy)
  const listed = terms.filter(term => term.found && !term.evidenced)
  const supported = terms.filter(term => term.evidenced)
  return ([
    ['Missing terms', missing.filter(term => term.weight !== 1)],
    ['Missing preferred terms', missing.filter(term => term.weight === 1)],
    ['Satisfied by an accepted alternative', terms.filter(term => !term.found && term.satisfiedBy)],
    ['Related skills with partial credit', terms.filter(term => term.related && !term.satisfiedBy)],
    ['Listed without an example', listed],
    ['Supported by experience or projects', supported],
  ] as const).map(([heading, group]) => {
    if (!group.length) return ''
    return `<div class="job-feedback"><strong>${heading}</strong><ul>${group.map(term =>
      `<li>${escaped(term.label)}${term.satisfiedBy && !term.found ? ` · accepted alternative: ${escaped(term.satisfiedBy)}` : term.weight === 3 ? ' (required)' : ''}${term.related && !term.satisfiedBy ? ` · related skill: ${escaped(term.related)}` : ''}${term.stuffed ? ' (repeated heavily)' : ''}</li>`).join('')}</ul></div>`
  }).join('')
}

const profileLabels = { default: 'General', business: 'Business', licensed: 'Licensed professions' }

function renderResult() {
  const { value, checks, terms, mode, confidence, profile, credentials } = scoreResume(resume)
  find('#score').textContent = String(value)
  find('#score-mode').textContent = `${mode} estimate${mode.startsWith('Job') ? ` · ${profileLabels[profile]} · ${confidence} confidence` : ''}`
  const credentialAlert = find('#credential-alert')
  credentialAlert.hidden = !credentials.missingMandatory.length
  credentialAlert.textContent = `Required credentials not found in résumé: ${credentials.missingMandatory.join(', ')}.`
  find('#checks').innerHTML = checkMarkup(checks)
  find('#job-terms').innerHTML = termMarkup(terms) || (job.value.trim()
    ? '<p class="job-feedback">No clear requirements detected. Try pasting the qualifications or skills from the job description.</p>' : '')
  preview.dataset.template = resume.template ?? 'classic'
  resumeContent.dataset.template = preview.dataset.template
  resumeContent.innerHTML = resume.sections.filter(section => !section.hidden && sectionText(section)).map(section => {
    if (section.id === 'contact') {
      const legacy = section.body.trim().split('\n')
      const personal = section.entries?.[0] ?? {}
      const [name, headline, details] = entryLines('contact', personal)
      const legacyName = legacy.shift() ?? ''
      const heading = name || legacyName
      if (name && legacyName && name !== legacyName) legacy.unshift(legacyName)
      const contact = [details, ...legacy].filter(Boolean).join('\n')
      const links = profileFields.flatMap(field => {
        const value = personal[field.key]?.trim()
        if (!value) return []
        const url = profileUrl(value)
        return [url ? `<a href="${escaped(url)}" target="_blank" rel="noopener noreferrer">${field.label}</a>` : escaped(value)]
      }).join(' · ')
      return `<div class="contact">${heading ? `<h2>${escaped(heading)}</h2>` : ''}
        ${headline ? `<p class="personal-headline">${escaped(headline)}</p>` : ''}
        ${contact ? `<p>${escaped(contact)}</p>` : ''}
        ${links ? `<p class="profile-links">${links}</p>` : ''}</div>`
    }
    const entries = (section.entries ?? []).map(entry => {
      const lines = entryLines(section.id, entry)
      if (!lines.some(Boolean)) return ''
      if (section.id === 'skills') return `<p class="resume-entry">${escaped(lines[0])}</p>`
      const [heading, details, body] = lines
      return `<div class="resume-entry">
        ${heading ? `<h4>${escaped(heading)}</h4>` : ''}
        ${details ? `<p class="entry-detail">${escaped(details)}</p>` : ''}
        ${body ? `<p>${escaped(body)}</p>` : ''}
      </div>`
    }).join('')
    return `<section><h3>${escaped(section.title.trim() || 'Custom section')}</h3>
      ${section.body.trim() ? `<p class="resume-entry">${escaped(section.body.trim())}</p>` : ''}${entries}</section>`
  }).join('')
  renderPages(resumeContent, preview)
  clear.hidden = !resume.sections.some(sample)
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(resume))
    find('#save').textContent = 'Saved on this device'
  } catch {
    find('#save').textContent = 'Browser storage unavailable'
  }
  renderResult()
}

sections.addEventListener('input', event => {
  const field = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  const row = field.closest<HTMLElement>('[data-id]')
  const section = resume.sections.find(item => item.id === row?.dataset.id)
  if (!section || !field.dataset.field) return
  if (field.dataset.entry !== undefined) {
    const index = Number(field.dataset.entry)
    const entries = section.entries ??= []
    const entry = entries[index] ??= {}
    entry[field.dataset.field] = field.value
    const remove = field.closest('.entry')?.querySelector<HTMLButtonElement>('[data-action="remove-entry"]')
    if (remove) remove.hidden = false
  } else if (field.dataset.field === 'title') {
    section.title = field.value
    const title = section.title.trim() || 'Custom section'
    row?.querySelector('.section-name')?.replaceChildren(title)
    row?.querySelector('[data-action="up"]')?.setAttribute('aria-label', `Move ${title} up`)
    row?.querySelector('[data-action="down"]')?.setAttribute('aria-label', `Move ${title} down`)
    row?.querySelector('[data-action="hide"]')?.setAttribute('aria-label', `${section.hidden ? 'Show' : 'Hide'} ${title}`)
  } else {
    section.body = field.value
  }
  save()
})

sections.addEventListener('click', event => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')
  const id = button?.closest<HTMLElement>('[data-id]')?.dataset.id
  const index = resume.sections.findIndex(section => section.id === id)
  if (!button || index < 0) return
  const section = resume.sections[index]
  const action = button.dataset.action
  let focusSelector = `[data-action="${action}"]:enabled`
  switch (action) {
    case 'expand':
      if (expanded.has(section.id)) expanded.delete(section.id)
      else expanded.add(section.id)
      break
    case 'hide':
      section.hidden = !section.hidden
      break
    case 'remove':
      if (sectionText(section) && !window.confirm('Remove this custom section?')) return
      resume.sections.splice(index, 1)
      expanded.delete(section.id)
      break
    case 'add-entry': {
      if (!section.entries?.length) section.entries = [{}]
      const entryIndex = section.entries.push({}) - 1
      focusSelector = `[data-entry="${entryIndex}"]`
      break
    }
    case 'remove-entry': {
      const entryIndex = Number(button.dataset.index)
      const entry = section.entries?.[entryIndex]
      if (!entry) return
      if (Object.values(entry).some(value => value.trim()) && !window.confirm('Remove this entry?')) return
      section.entries?.splice(entryIndex, 1)
      focusSelector = '[data-action="add-entry"]'
      break
    }
    case 'up':
    case 'down': {
      const next = index + (action === 'up' ? -1 : 1)
      if (next < 0 || next >= resume.sections.length) return
      resume.sections.splice(index, 1)
      resume.sections.splice(next, 0, section)
      break
    }
  }
  renderEditor()
  const row = sections.querySelector(`[data-id="${section.id}"]`)
  const nextFocus = row?.querySelector<HTMLElement>(focusSelector) ?? row?.querySelector<HTMLButtonElement>('.toggle') ?? find('#add')
  nextFocus.focus()
  if (action !== 'expand') save()
})

find('#add').addEventListener('click', () => {
  const id = `custom-${crypto.randomUUID()}`
  resume.sections.push({ id, title: '', body: '' })
  expanded.add(id)
  renderEditor()
  save()
  find(`[data-id="${id}"] input`).focus()
})

clear.addEventListener('click', () => {
  for (const section of resume.sections) {
    if (sample(section)) {
      section.body = ''
      delete section.entries
    }
  }
  expanded.add('contact')
  renderEditor()
  save()
  find('[data-id="contact"] input').focus()
})

job.value = resume.job
const scoringProfile = find<HTMLSelectElement>('#scoring-profile')
scoringProfile.value = resume.scoringProfile ?? 'auto'
const fileInput = find<HTMLInputElement>('#ats-file')
const fileReport = find('#file-report')
let extracted: { text: string; warnings: string[] } | undefined

function renderFileReport() {
  if (!extracted) return
  const report = scoreText(extracted.text, resume.job, extracted.warnings, undefined, resume.scoringProfile)
  fileReport.innerHTML = `<p class="job-feedback"><strong>File score ${report.value}/100</strong>${report.mode.startsWith('Job') ? ` · ${report.confidence} confidence` : ''}</p>${checkMarkup(report.checks)}${termMarkup(report.terms)}`
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0]
  extracted = undefined
  fileReport.textContent = ''
  if (!file) return
  fileReport.textContent = 'Reading file…'
  try {
    const { extractText } = await import('./file-analysis')
    const result = await extractText(file)
    if (fileInput.files?.[0] !== file) return
    extracted = result
    renderFileReport()
  } catch {
    if (fileInput.files?.[0] === file) fileReport.textContent = 'Could not read this file. Choose a readable PDF or .docx file.'
  }
})

job.addEventListener('input', () => {
  resume.job = job.value
  save()
  renderFileReport()
})
scoringProfile.addEventListener('change', () => {
  resume.scoringProfile = scoringProfile.value as ScoringProfile
  save()
  renderFileReport()
})
find('#print').addEventListener('click', () => window.print())
const word = find<HTMLButtonElement>('#word')
word.addEventListener('click', async () => {
  word.disabled = true
  try {
    const { downloadWord } = await import('./word')
    await downloadWord(resumeContent)
  } catch {
    window.alert('Word download failed. Try again.')
  } finally {
    word.disabled = false
  }
})
template.addEventListener('change', () => {
  resume.template = templates.find(option => option.id === template.querySelector<HTMLInputElement>(':checked')?.value)?.id
  save()
})
renderEditor()
renderResult()
