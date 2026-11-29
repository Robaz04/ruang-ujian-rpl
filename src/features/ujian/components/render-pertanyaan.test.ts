import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { SOAL } from '@/server/soal'
import { renderPertanyaan } from './render-pertanyaan'

describe('renderPertanyaan', () => {
  it.each([
    ['Q011', ['Test Case', 'Input', 'Expected Result', 'Actual Result'], ['TC-01', 'TC-02', 'TC-03']],
    ['Q022', ['Metrik', 'Hasil'], ['Availability', 'Response Time', 'Error Rate', 'CPU Usage']],
  ])('merender tabel pada soal %s sebagai sel tabel', (soalId, headers, bodyCells) => {
    const soal = SOAL.find((item) => item.id === soalId)
    expect(soal).toBeDefined()
    const markup = renderToStaticMarkup(
      createElement('div', null, renderPertanyaan(soal!.pertanyaan)),
    )

    expect(markup).toContain('<table class="ujian-tabel">')
    for (const header of headers) expect(markup).toContain(`<th>${header}</th>`)
    for (const cell of bodyCells) expect(markup).toContain(`<td>${cell}</td>`)
  })
})
