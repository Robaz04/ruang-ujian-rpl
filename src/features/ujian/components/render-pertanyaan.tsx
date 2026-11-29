import type { ReactNode } from 'react'

function isTabelLine(line: string): boolean {
  const trimmedLine = line.trim()
  return trimmedLine.includes(' | ') || (trimmedLine.startsWith('|') && trimmedLine.endsWith('|'))
}

export function renderPertanyaan(text: string): ReactNode {
  const lines = text.split('\n')
  const result: ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.trim() === '') {
      const next = lines[i + 1]
      if (next !== undefined && isTabelLine(next)) {
        i++
        continue
      }
      result.push(<span key={`br-${i}`} className="ujian-pertanyaan__break" />)
      i++
    } else if (isTabelLine(line)) {
      const tableLines: string[] = []
      while (
        i < lines.length &&
        (isTabelLine(lines[i]) || /^[\s|:-]+$/.test(lines[i]))
      ) {
        tableLines.push(lines[i])
        i++
      }
      const dataLines = tableLines.filter(
        (tableLine) => tableLine.trim() !== '' && !/^[\s|:-]+$/.test(tableLine),
      )
      const cleanRows = dataLines.map((tableLine) =>
        tableLine.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim()),
      )
      const [headerCells, ...bodyCells] = cleanRows
      result.push(
        <table key={`tbl-${i}`} className="ujian-tabel">
          <thead>
            <tr>{(headerCells ?? []).map((header, index) => <th key={index}>{header}</th>)}</tr>
          </thead>
          <tbody>
            {bodyCells.map((row, rowIndex) => (
              <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>,
      )
    } else if (line.startsWith('- ')) {
      const items: string[] = []
      while (i < lines.length && lines[i].startsWith('- ')) {
        items.push(lines[i].slice(2))
        i++
      }
      result.push(
        <ul key={`ul-${i}`} className="ujian-list">
          {items.map((item, index) => <li key={index}>{item}</li>)}
        </ul>,
      )
    } else if (/^\d+\. /.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\. /, ''))
        i++
      }
      result.push(
        <ol key={`ol-${i}`} className="ujian-list ujian-list--ol">
          {items.map((item, index) => <li key={index}>{item}</li>)}
        </ol>,
      )
    } else {
      result.push(<span key={`ln-${i}`} className="ujian-pertanyaan__line">{line}</span>)
      i++
    }
  }

  return result
}
