import {
  AlignmentType, BorderStyle, Document, ExternalHyperlink, HeadingLevel, Packer, Paragraph, TextRun,
} from 'docx'

function textRuns(text: string) {
  return text.split('\n').map((line, index) => new TextRun({ text: line, break: index ? 1 : undefined }))
}

export async function downloadWord(preview: HTMLElement) {
  const classic = preview.dataset.template === 'classic'
  const modern = preview.dataset.template === 'modern'
  const compact = preview.dataset.template === 'compact'
  const tight = preview.dataset.fit === 'tight'
  const dense = compact || tight
  const name = preview.querySelector('.contact h2')?.textContent?.trim() ?? ''
  const paragraphs = [...preview.querySelectorAll<HTMLElement>('h2, h3, h4, p')].map(element => {
    const text = element.textContent ?? ''
    const contact = element.closest('.contact')
    const lastContactLine = contact && !element.nextElementSibling
    const heading = element.matches('h2') ? HeadingLevel.TITLE
      : element.matches('h3') ? HeadingLevel.HEADING_1
        : element.matches('h4') ? HeadingLevel.HEADING_2 : undefined
    return new Paragraph({
      heading,
      alignment: classic && contact ? AlignmentType.CENTER : AlignmentType.LEFT,
      keepNext: Boolean(heading || element.classList.contains('personal-headline')),
      spacing: {
        before: element.matches('h3') ? (dense ? 85 : 150) : 0,
        after: lastContactLine ? (dense ? 70 : 105) : dense ? 30 : 55,
        line: dense ? 240 : 255,
      },
      border: (modern && lastContactLine) || (!modern && element.matches('h3'))
        ? { bottom: { style: BorderStyle.SINGLE, size: modern ? 8 : 4, color: '333333', space: 3 } }
        : undefined,
      children: element.classList.contains('profile-links')
        ? [...element.childNodes].flatMap<TextRun | ExternalHyperlink>(node => node instanceof HTMLAnchorElement
          ? [new ExternalHyperlink({ link: node.href, children: [new TextRun({ text: node.textContent ?? '', underline: {} })] })]
          : textRuns(node.textContent ?? ''))
        : heading || element.classList.contains('personal-headline')
          ? [new TextRun({
              text: element.matches('h3') ? text.toUpperCase() : text,
              bold: !classic || !element.matches('h2'),
              color: '151515',
              size: element.matches('h2') ? (dense ? 42 : 52) : dense ? 20 : 22,
            })]
          : textRuns(text),
    })
  })
  const font = classic ? 'Georgia' : 'Arial'
  const document = new Document({
    title: name ? `${name} résumé` : 'Résumé',
    styles: { default: { document: { run: { font, size: dense ? 20 : 22, color: '151515' } } } },
    sections: [{ properties: { page: {
      size: { width: 11906, height: 16838 },
      margin: { top: dense ? 625 : 795, right: dense ? 625 : 795, bottom: dense ? 625 : 795, left: dense ? 625 : 795 },
    } }, children: paragraphs }],
  })
  const blob = await Packer.toBlob(document)
  const url = URL.createObjectURL(blob)
  const link = window.document.createElement('a')
  link.href = url
  const filename = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '').trim() || 'Resume'
  link.download = `${filename}-resume.docx`
  window.document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
