export type Entry = Record<string, string>
type Field = { key: string; label: string; multiline?: boolean; url?: boolean }
type Form = { name: string; repeat?: boolean; fields: Field[] }

export const templates = [
  { id: 'classic', name: 'Classic' },
  { id: 'modern', name: 'Modern' },
  { id: 'compact', name: 'Compact' },
] as const

export const customForm: Form = {
  name: 'Entry', repeat: true,
  fields: [{ key: 'heading', label: 'Heading' }, { key: 'detail', label: 'Detail' }, { key: 'body', label: 'Content', multiline: true }],
}

export const profileFields = [
  { key: 'link', label: 'Website or portfolio', url: true },
  { key: 'github', label: 'GitHub', url: true },
  { key: 'linkedin', label: 'LinkedIn', url: true },
  { key: 'x', label: 'X', url: true },
  { key: 'leetcode', label: 'LeetCode', url: true },
  { key: 'hackerrank', label: 'HackerRank', url: true },
  { key: 'edabit', label: 'Edabit', url: true },
  { key: 'otherLink', label: 'Other profile URL', url: true },
]

export const forms: Record<string, Form> = {
  contact: { name: 'Personal details', fields: [
    { key: 'name', label: 'Full name' }, { key: 'headline', label: 'Professional headline' },
    { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }, { key: 'location', label: 'Location' },
    ...profileFields,
  ] },
  education: { name: 'Education', repeat: true, fields: [
    { key: 'level', label: 'Education level' }, { key: 'school', label: 'School, college, or university name' },
    { key: 'headline', label: 'Education headline' }, { key: 'location', label: 'Institution location' },
    { key: 'credential', label: 'Degree, stream, or qualification' }, { key: 'start', label: 'Start year' },
    { key: 'end', label: 'End year' }, { key: 'grade', label: 'CGPA, GPA, or percentage' },
    { key: 'body', label: 'Honors or activities', multiline: true },
  ] },
  experience: { name: 'Experience', repeat: true, fields: [
    { key: 'role', label: 'Job title' }, { key: 'organization', label: 'Organization' },
    { key: 'start', label: 'Start date' }, { key: 'end', label: 'End date' },
    { key: 'body', label: 'Achievements', multiline: true },
  ] },
  projects: { name: 'Project', repeat: true, fields: [
    { key: 'name', label: 'Project name' }, { key: 'tools', label: 'Tools and technologies' },
    { key: 'link', label: 'Project link' }, { key: 'body', label: 'Description and results', multiline: true },
  ] },
  skills: { name: 'Skill group', repeat: true, fields: [
    { key: 'category', label: 'Category' }, { key: 'skills', label: 'Skills (comma separated)', multiline: true },
  ] },
}

const join = (parts: string[], separator = ' · ') => parts.filter(part => part.trim()).join(separator)
export const educationLevels = ['School', 'Intermediate / Class 12', 'University', 'Other']

export function entryLines(id: string, entry: Entry): string[] {
  const get = (key: string) => entry[key]?.trim() ?? ''
  const dates = () => join([get('start'), get('end')], ' – ')
  const body = get('body')
  switch (id) {
    case 'contact': return [
      get('name'), get('headline'), join([get('email'), get('phone'), get('location')]),
      join(profileFields.map(field => get(field.key))),
    ]
    case 'education': {
      const [heading = '', ...details] = [...new Set(['headline', 'level', 'school', 'credential'].map(get).filter(Boolean))]
      return [heading, join([...details, get('location'), dates(), get('grade') && `Grade: ${get('grade')}`]), body]
    }
    case 'experience': return [join([get('role'), get('organization')]), dates(), body]
    case 'projects': return [get('name'), join([get('tools'), get('link')]), body]
    case 'skills': return [join([get('category'), get('skills')], ': ')]
    default: return [get('heading'), get('detail'), body]
  }
}
