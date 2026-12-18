import { entryLines } from './fields'
import type { Entry, templates } from './fields'

export type Section = { id: string; title: string; body: string; hidden?: boolean; entries?: Entry[] }
export type ScoringProfile = 'auto' | 'default' | 'business' | 'licensed'
export type Resume = { sections: Section[]; job: string; template?: typeof templates[number]['id']; scoringProfile?: ScoringProfile }

export const example: Resume = {
  job: '',
  sections: [
    { id: 'contact', title: 'Personal details', body: '', entries: [{ name: 'Alex Morgan', email: 'alex@example.com', location: 'Austin, TX', phone: '(512) 555-0142' }] },
    { id: 'summary', title: 'Summary', body: 'Product-minded software developer with experience building accessible web applications. Skilled in TypeScript, React, and collaborating with design teams to turn customer feedback into practical improvements.' },
    { id: 'experience', title: 'Experience', body: '', entries: [{ role: 'Software Developer', organization: 'Northstar Studio', start: '2023', end: 'Present', body: '• Built reusable React components for 4 internal products.\n• Reduced dashboard load time by 28% through performance profiling.' }] },
    { id: 'education', title: 'Education', body: '', entries: [{ school: 'University of Texas', credential: 'B.S. in Computer Science', level: 'University', start: '2019', end: '2023' }] },
    { id: 'skills', title: 'Core Skills', body: '', entries: [{ skills: 'TypeScript, React, HTML, CSS, Git, Accessibility, REST APIs' }] },
    { id: 'projects', title: 'Projects', body: '', entries: [{ name: 'Open Budget', body: '• Designed and built a personal budgeting app with accessible charts and CSV imports.' }] },
  ],
}

export function sectionText(section: Section) {
  return [section.body.trim(), ...(section.entries ?? []).map(entry => entryLines(section.id, entry).filter(Boolean).join('\n'))]
    .filter(Boolean).join('\n\n')
}
