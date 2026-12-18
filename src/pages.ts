const paperWidth = 210 * 96 / 25.4

export function sizePages(preview: HTMLElement) {
  const zoom = String(Math.min(1, preview.clientWidth / paperWidth))
  if (preview.style.getPropertyValue('--page-zoom') !== zoom) preview.style.setProperty('--page-zoom', zoom)
}

export function renderPages(source: HTMLElement, preview: HTMLElement) {
  const measurement = document.createElement('div')
  measurement.className = 'page-measure'
  document.body.append(measurement)
  const pages: HTMLElement[] = []
  let wrappers = new Map<HTMLElement, HTMLElement>()

  function newPage() {
    const page = document.createElement('article')
    page.className = 'paper'
    page.dataset.template = source.dataset.template
    page.dataset.fit = source.dataset.fit
    const content = document.createElement('div')
    content.className = 'page-content'
    page.append(content)
    measurement.append(page)
    pages.push(page)
    wrappers = new Map()
    return content
  }

  source.dataset.fit = 'normal'
  let content = newPage()
  const fits = () => content.scrollHeight <= content.clientHeight

  function container(path: HTMLElement[]) {
    let parent: HTMLElement = content
    for (const original of path) {
      let clone = wrappers.get(original)
      if (!clone) {
        clone = original.cloneNode(false) as HTMLElement
        wrappers.set(original, clone)
        parent.append(clone)
      }
      parent = clone
    }
    return parent
  }

  function tryPlace(node: HTMLElement, path: HTMLElement[]) {
    const parent = container(path)
    const clone = node.cloneNode(true)
    parent.append(clone)
    if (fits()) return true
    clone.parentNode?.removeChild(clone)
    for (const ancestor of [...path].reverse()) {
      const wrapper = wrappers.get(ancestor)
      if (wrapper?.childElementCount) break
      wrapper?.remove()
      wrappers.delete(ancestor)
    }
    return false
  }

  function splitLeaf(node: HTMLElement, path: HTMLElement[]) {
    const text = node.textContent ?? ''
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
    const ranges: { node: Node; start: number; end: number }[] = []
    let offset = 0
    for (let item = walker.nextNode(); item; item = walker.nextNode()) {
      const end = offset + (item.textContent?.length ?? 0)
      ranges.push({ node: item, start: offset, end })
      offset = end
    }
    function slice(start: number, end: number) {
      const result = node.cloneNode(false) as HTMLElement
      const first = ranges.find(range => range.end > start)!
      const last = ranges.find(range => range.end >= end)!
      const range = document.createRange()
      range.setStart(first.node, start - first.start)
      range.setEnd(last.node, end - last.start)
      result.append(range.cloneContents())
      if (range.commonAncestorContainer.nodeType === Node.TEXT_NODE) {
        const link = first.node.parentElement?.closest('a')
        if (link && node.contains(link)) {
          const anchor = link.cloneNode(false) as HTMLElement
          anchor.append(...result.childNodes)
          result.append(anchor)
        }
      }
      return result
    }
    let start = 0
    while (start < text.length) {
      let low = start + 1
      let high = text.length
      let end = start
      const parent = container(path)
      while (low <= high) {
        const middle = Math.floor((low + high) / 2)
        const sample = slice(start, middle)
        parent.append(sample)
        const fitsHere = fits()
        sample.remove()
        if (fitsHere) {
          end = middle
          low = middle + 1
        } else high = middle - 1
      }
      if (end === start) {
        content = newPage()
        continue
      }
      if (end < text.length && !/\s/.test(text[end])) {
        const boundary = text.slice(start, end).search(/\s\S*$/)
        if (boundary > end - start - 25 && boundary > 0) end = start + boundary + 1
      }
      parent.append(slice(start, end))
      start = end
      if (start < text.length) content = newPage()
    }
  }

  function place(node: HTMLElement, path: HTMLElement[] = []) {
    if (tryPlace(node, path)) return
    const previous = (wrappers.get(path.at(-1)!) ?? content).lastElementChild
    const continuesHeading = node.matches('p') && previous?.matches('h2, h3, h4')
    // Keep a complete section or entry together when it fits on a fresh sheet.
    if (content.childElementCount && !continuesHeading) {
      const previousContent = content
      const previousWrappers = wrappers
      content = newPage()
      if (tryPlace(node, path)) return
      pages.pop()?.remove()
      content = previousContent
      wrappers = previousWrappers
    }
    if (node.matches('section, .resume-entry:not(p), .contact')) {
      for (const child of node.children) place(child as HTMLElement, [...path, node])
    } else {
      splitLeaf(node, path)
    }
  }

  try {
    content.innerHTML = source.innerHTML
    if (!fits()) {
      source.dataset.fit = 'tight'
      content.parentElement!.dataset.fit = 'tight'
      if (!fits()) {
        content.replaceChildren()
        for (const child of source.children) place(child as HTMLElement)
      }
    }
    const sheets = pages.map((page, index) => {
      const sheet = document.createElement('div')
      sheet.className = 'page-sheet'
      const label = document.createElement('p')
      label.className = 'page-label'
      label.textContent = `Page ${index + 1} of ${pages.length}`
      sheet.append(label, page)
      return sheet
    })
    preview.replaceChildren(...sheets)
    sizePages(preview)
    return pages.length
  } finally {
    measurement.remove()
  }
}
