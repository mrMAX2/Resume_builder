import { entryLines } from './fields'
import type { Entry, templates } from './fields'

export type Section = { id: string; title: string; body: string; hidden?: boolean; entries?: Entry[] }
export type ScoringProfile = 'auto' | 'default' | 'business' | 'licensed'
export type Resume = { sections: Section[]; job: string; template?: typeof templates[number]['id']; scoringProfile?: ScoringProfile }

export function createBlankResume(): Resume {
  return {
    job: '',
    sections: [
      { id: 'contact', title: 'Personal details', body: '' },
      { id: 'summary', title: 'Summary', body: '' },
      { id: 'experience', title: 'Experience', body: '' },
      { id: 'education', title: 'Education', body: '' },
      { id: 'skills', title: 'Core Skills', body: '' },
      { id: 'projects', title: 'Projects', body: '' },
    ],
  }
}

export function sectionText(section: Section) {
  return [section.body.trim(), ...(section.entries ?? []).map(entry => entryLines(section.id, entry).filter(Boolean).join('\n'))]
    .filter(Boolean).join('\n\n')
}
