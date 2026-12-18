export async function extractText(file: File): Promise<{ text: string; warnings: string[] }> {
  const data = await file.arrayBuffer()
  if (/\.pdf$/i.test(file.name)) return extractPdf(data)
  if (/\.docx$/i.test(file.name)) return extractWord(data)
  throw new Error('Choose a PDF or Word (.docx) file.')
}

async function extractPdf(data: ArrayBuffer) {
  const [{ getDocument, GlobalWorkerOptions }, { default: workerUrl }] = await Promise.all([
    import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  GlobalWorkerOptions.workerSrc = workerUrl
  const loading = getDocument({ data })
  const warnings: string[] = []
  try {
    const pdf = await loading.promise
    const pages = []
    let possibleColumns = false
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n)
      const content = await page.getTextContent()
      const items = content.items.flatMap(item => 'str' in item && item.str.trim()
        ? [{ text: item.str, x: item.transform[4], y: item.transform[5], width: item.width }] : [])
      const width = page.view[2] - page.view[0]
      const lines: typeof items[] = []
      for (const item of items.sort((a, b) => b.y - a.y || a.x - b.x)) {
        const row = lines.at(-1)
        if (row && Math.abs(row[0].y - item.y) < 2) row.push(item)
        else lines.push([item])
      }
      let separated = 0
      pages.push(lines.map(line => {
        line.sort((a, b) => a.x - b.x)
        if (line.some((item, i) => i > 0 && item.x > page.view[0] + width * .45 && item.x - line[i - 1].x - line[i - 1].width > width * .12)
          && line[0].x < page.view[0] + width * .2) separated++
        return line.map(item => item.text).join(' ')
      }).join('\n'))
      if (separated >= 3) possibleColumns = true
      page.cleanup()
    }
    const text = pages.join('\n')
    if (text.trim().length < 200) warnings.push('Very little PDF text was extracted. A scanned résumé may need OCR.')
    if (possibleColumns) warnings.push('Possible multi-column layout. Check that the extracted reading order makes sense.')
    return { text, warnings }
  } finally {
    await loading.destroy()
  }
}

async function extractWord(data: ArrayBuffer) {
  const { default: JSZip } = await import('jszip')
  const archive = await JSZip.loadAsync(data)
  const documentPart = archive.file('word/document.xml')
  if (!documentPart) throw new Error('The Word file has no readable document content.')
  const xml = new DOMParser().parseFromString(await documentPart.async('string'), 'application/xml')
  if (xml.querySelector('parsererror')) throw new Error('The Word document structure could not be read.')
  const paragraphs = Array.from(xml.getElementsByTagNameNS('*', 'p'))
  const text = paragraphs.map(paragraph => {
    const content = Array.from(paragraph.getElementsByTagNameNS('*', '*'))
      .filter(node => ['t', 'br', 'tab'].includes(node.localName))
      .map(node => node.localName === 't' ? node.textContent ?? '' : node.localName === 'br' ? '\n' : ' ')
    return content.join('')
  }).join('\n')
  const warnings = xml.getElementsByTagNameNS('*', 'tbl').length
    ? ['Tables detected. Some ATS parsers may skip or reorder table content.'] : []
  if (!text.trim()) warnings.push('No editable Word text was extracted.')
  return { text, warnings }
}
