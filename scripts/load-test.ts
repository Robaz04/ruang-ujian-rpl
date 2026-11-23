import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'

interface Metric {
  name: string
  total: number
  success: number
  failed: number
  latencies: number[]
  errors: Record<string, number>
}

interface StudentSession {
  npm: string
  nama: string
  cookie: string
  soalIds: string[]
  soalOpsiMap: Record<string, string[]> // soalId -> array of option ids
}

function parseArgs(): {
  baseUrl: string
  csvPath: string
  limit: number
  autosaveCycles: number
  autosaveIntervalMs: number
} {
  const args = process.argv.slice(2)
  let baseUrl = 'https://ruang-ujian-rpl.vercel.app'
  let csvPath = existsSync('scripts/mahasiswa.csv') ? 'scripts/mahasiswa.csv' : 'scripts/contoh-mahasiswa.csv'
  let limit = Infinity
  let autosaveCycles = 3
  let autosaveIntervalMs = 2500

  for (const arg of args) {
    if (arg.startsWith('--url=')) baseUrl = arg.replace('--url=', '').replace(/\/$/, '')
    if (arg.startsWith('--csv=')) csvPath = arg.replace('--csv=', '')
    if (arg.startsWith('--limit=')) limit = parseInt(arg.replace('--limit=', ''), 10)
    if (arg.startsWith('--cycles=')) autosaveCycles = parseInt(arg.replace('--cycles=', ''), 10)
    if (arg.startsWith('--interval=')) autosaveIntervalMs = parseInt(arg.replace('--interval=', ''), 10)
  }

  return { baseUrl, csvPath, limit, autosaveCycles, autosaveIntervalMs }
}

function extractSessionCookie(res: Response): string | null {
  if (typeof res.headers.getSetCookie === 'function') {
    const cookies = res.headers.getSetCookie()
    for (const c of cookies) {
      const match = c.match(/mhs_session=([^;]+)/)
      if (match) return match[1]
    }
  }
  const raw = res.headers.get('set-cookie')
  if (raw) {
    const match = raw.match(/mhs_session=([^;]+)/)
    if (match) return match[1]
  }
  return null
}

function calcPercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  const index = Math.ceil((p / 100) * sorted.length) - 1
  return sorted[Math.max(0, Math.min(index, sorted.length - 1))]
}

function formatMetrics(metric: Metric): void {
  const sorted = [...metric.latencies].sort((a, b) => a - b)
  const sum = sorted.reduce((acc, v) => acc + v, 0)
  const avg = sorted.length ? Math.round(sum / sorted.length) : 0
  const min = sorted.length ? sorted[0] : 0
  const max = sorted.length ? sorted[sorted.length - 1] : 0
  const p50 = calcPercentile(sorted, 50)
  const p95 = calcPercentile(sorted, 95)
  const p99 = calcPercentile(sorted, 99)
  const rate = metric.total ? Math.round((metric.success / metric.total) * 100) : 0

  console.log(`\n--- [METRIK: ${metric.name}] ---`)
  console.log(`Total Request : ${metric.total}`)
  console.log(`Sukses        : ${metric.success} (${rate}%)`)
  console.log(`Gagal         : ${metric.failed}`)
  console.log(`Latensi (ms)  : Min=${min}ms | Avg=${avg}ms | p50=${p50}ms | p95=${p95}ms | p99=${p99}ms | Max=${max}ms`)

  if (Object.keys(metric.errors).length > 0) {
    console.log(`Detail Error  : ${JSON.stringify(metric.errors)}`)
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

async function main() {
  const { baseUrl, csvPath, limit, autosaveCycles, autosaveIntervalMs } = parseArgs()

  console.log('==================================================================')
  console.log('       RUANG UJIAN RPL — UJI BEBAN (LOAD TEST) SERVERLESS         ')
  console.log('==================================================================')
  console.log(`Target URL : ${baseUrl}`)
  console.log(`File Data  : ${csvPath}`)

  const csvContent = await readFile(csvPath, 'utf8')
  const lines = csvContent.trim().split(/\r?\n/).slice(1).filter(Boolean)
  const rawStudents = lines.map((line) => {
    const [npm, ...nama] = line.split(',')
    return { npm: npm.trim(), nama: nama.join(',').trim() }
  })

  const students = rawStudents.slice(0, Math.min(rawStudents.length, limit))
  console.log(`Jumlah Mhs : ${students.length} peserta virtual`)
  console.log('==================================================================\n')

  const sessions: StudentSession[] = []

  // -------------------------------------------------------------
  // TAHAP 1: LOGIN SERENTAK
  // -------------------------------------------------------------
  console.log(`[TAHAP 1] Menjalankan ${students.length} login serentak...`)
  const loginMetric: Metric = { name: 'Login Serentak', total: students.length, success: 0, failed: 0, latencies: [], errors: {} }

  const loginPromises = students.map(async (mhs) => {
    const start = performance.now()
    try {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ npm: mhs.npm, password: mhs.npm }),
      })
      const latency = Math.round(performance.now() - start)
      loginMetric.latencies.push(latency)

      if (res.ok) {
        const cookie = extractSessionCookie(res)
        if (cookie) {
          loginMetric.success++
          sessions.push({
            npm: mhs.npm,
            nama: mhs.nama,
            cookie,
            soalIds: [],
            soalOpsiMap: {},
          })
          return
        }
      }
      loginMetric.failed++
      const errKey = `HTTP_${res.status}`
      loginMetric.errors[errKey] = (loginMetric.errors[errKey] ?? 0) + 1
    } catch (err: unknown) {
      const latency = Math.round(performance.now() - start)
      loginMetric.latencies.push(latency)
      loginMetric.failed++
      const msg = err instanceof Error ? err.message : 'NetworkError'
      loginMetric.errors[msg] = (loginMetric.errors[msg] ?? 0) + 1
    }
  })

  await Promise.all(loginPromises)
  formatMetrics(loginMetric)

  if (sessions.length === 0) {
    console.error('\n[FATAL] Tidak ada mahasiswa yang berhasil login. Periksa apakah akun mahasiswa sudah di-seed ke database Supabase Vercel.')
    process.exit(1)
  }

  // -------------------------------------------------------------
  // TAHAP 2: WAITING ROOM & MENUNGGU UJIAN "BERJALAN"
  // -------------------------------------------------------------
  console.log('\n[TAHAP 2] Memeriksa status waiting room (/api/status)...')
  const sampleSession = sessions[0]
  let examRunning = false

  while (!examRunning) {
    try {
      const res = await fetch(`${baseUrl}/api/status`, {
        headers: { Cookie: `mhs_session=${sampleSession.cookie}` },
      })
      if (res.ok) {
        const data = (await res.json()) as { config?: { status?: string }; mhs?: { status_mhs?: string } }
        const status = data.config?.status ?? 'UNKNOWN'

        if (status === 'BERJALAN') {
          console.log(`\n>>> [OK] Status ujian terdeteksi: BERJALAN!`)
          examRunning = true
          break
        }

        process.stdout.write(`\r⏳ Status saat ini: "${status}". Menunggu admin klik "Mulai Ujian" di dashboard... `)
      } else {
        process.stdout.write(`\r⚠️ Gagal cek status (HTTP ${res.status}). Mencoba lagi... `)
      }
    } catch {
      process.stdout.write(`\r⚠️ Kesalahan koneksi cek status. Mencoba lagi... `)
    }

    await sleep(1500)
  }

  // -------------------------------------------------------------
  // TAHAP 3: MULAI UJIAN SERENTAK (Ambil Soal Acak)
  // -------------------------------------------------------------
  console.log(`\n\n[TAHAP 3] ${sessions.length} mahasiswa memanggil /api/ujian/mulai serentak...`)
  const mulaiMetric: Metric = { name: 'Mulai Ujian', total: sessions.length, success: 0, failed: 0, latencies: [], errors: {} }

  const mulaiPromises = sessions.map(async (sess) => {
    const start = performance.now()
    try {
      const res = await fetch(`${baseUrl}/api/ujian/mulai`, {
        method: 'POST',
        headers: { Cookie: `mhs_session=${sess.cookie}` },
      })
      const latency = Math.round(performance.now() - start)
      mulaiMetric.latencies.push(latency)

      if (res.ok) {
        const body = (await res.json()) as {
          soal?: Array<{ id: string; pilihan: Array<{ id: string }> }>
        }
        if (body.soal && Array.isArray(body.soal)) {
          sess.soalIds = body.soal.map((s) => s.id)
          for (const s of body.soal) {
            sess.soalOpsiMap[s.id] = s.pilihan.map((p) => p.id)
          }
        }
        mulaiMetric.success++
      } else {
        mulaiMetric.failed++
        const errKey = `HTTP_${res.status}`
        mulaiMetric.errors[errKey] = (mulaiMetric.errors[errKey] ?? 0) + 1
      }
    } catch (err: unknown) {
      const latency = Math.round(performance.now() - start)
      mulaiMetric.latencies.push(latency)
      mulaiMetric.failed++
      const msg = err instanceof Error ? err.message : 'NetworkError'
      mulaiMetric.errors[msg] = (mulaiMetric.errors[msg] ?? 0) + 1
    }
  })

  await Promise.all(mulaiPromises)
  formatMetrics(mulaiMetric)

  // -------------------------------------------------------------
  // TAHAP 4: AUTOSAVE BERKALA (Simulasi Pengerjaan Soal)
  // -------------------------------------------------------------
  console.log(`\n[TAHAP 4] Menjalankan ${autosaveCycles} siklus autosave berkala (jeda ${autosaveIntervalMs}ms)...`)
  const autosaveMetric: Metric = {
    name: 'Autosave Berkala',
    total: sessions.length * autosaveCycles,
    success: 0,
    failed: 0,
    latencies: [],
    errors: {},
  }

  for (let cycle = 1; cycle <= autosaveCycles; cycle++) {
    console.log(`  -> Siklus Autosave ${cycle}/${autosaveCycles}...`)
    const cyclePromises = sessions.map(async (sess) => {
      // Buat map jawaban acak
      const jawaban: Record<string, string> = {}
      for (const id of sess.soalIds) {
        const opsiList = sess.soalOpsiMap[id]
        if (opsiList && opsiList.length > 0) {
          jawaban[id] = opsiList[Math.floor(Math.random() * opsiList.length)]
        }
      }

      const start = performance.now()
      try {
        const res = await fetch(`${baseUrl}/api/ujian/autosave`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Cookie: `mhs_session=${sess.cookie}`,
          },
          body: JSON.stringify({ jawaban, ditandai: [] }),
        })
        const latency = Math.round(performance.now() - start)
        autosaveMetric.latencies.push(latency)

        if (res.ok) {
          autosaveMetric.success++
        } else {
          autosaveMetric.failed++
          const errKey = `HTTP_${res.status}`
          autosaveMetric.errors[errKey] = (autosaveMetric.errors[errKey] ?? 0) + 1
        }
      } catch (err: unknown) {
        const latency = Math.round(performance.now() - start)
        autosaveMetric.latencies.push(latency)
        autosaveMetric.failed++
        const msg = err instanceof Error ? err.message : 'NetworkError'
        autosaveMetric.errors[msg] = (autosaveMetric.errors[msg] ?? 0) + 1
      }
    })

    await Promise.all(cyclePromises)
    if (cycle < autosaveCycles) await sleep(autosaveIntervalMs)
  }

  formatMetrics(autosaveMetric)

  // -------------------------------------------------------------
  // TAHAP 5: SUBMIT SERENTAK
  // -------------------------------------------------------------
  console.log(`\n[TAHAP 5] ${sessions.length} mahasiswa submit ujian serentak (/api/ujian/submit)...`)
  const submitMetric: Metric = { name: 'Submit Serentak', total: sessions.length, success: 0, failed: 0, latencies: [], errors: {} }

  const submitPromises = sessions.map(async (sess) => {
    const start = performance.now()
    try {
      const res = await fetch(`${baseUrl}/api/ujian/submit`, {
        method: 'POST',
        headers: { Cookie: `mhs_session=${sess.cookie}` },
      })
      const latency = Math.round(performance.now() - start)
      submitMetric.latencies.push(latency)

      if (res.ok) {
        submitMetric.success++
      } else {
        submitMetric.failed++
        const errKey = `HTTP_${res.status}`
        submitMetric.errors[errKey] = (submitMetric.errors[errKey] ?? 0) + 1
      }
    } catch (err: unknown) {
      const latency = Math.round(performance.now() - start)
      submitMetric.latencies.push(latency)
      submitMetric.failed++
      const msg = err instanceof Error ? err.message : 'NetworkError'
      submitMetric.errors[msg] = (submitMetric.errors[msg] ?? 0) + 1
    }
  })

  await Promise.all(submitPromises)
  formatMetrics(submitMetric)

  // -------------------------------------------------------------
  // REKAPITULASI DAN KESIMPULAN PRD §12
  // -------------------------------------------------------------
  console.log('\n==================================================================')
  console.log('                    REKAPITULASI UJI BEBAN                        ')
  console.log('==================================================================')
  const allMetrics = [loginMetric, mulaiMetric, autosaveMetric, submitMetric]

  console.log('| Tahap               | Total | Sukses | Gagal | Lat. p50 | Lat. p95 | Status |')
  console.log('|---------------------|-------|--------|-------|----------|----------|--------|')
  for (const m of allMetrics) {
    const sorted = [...m.latencies].sort((a, b) => a - b)
    const p50 = `${calcPercentile(sorted, 50)}ms`.padEnd(8)
    const p95 = `${calcPercentile(sorted, 95)}ms`.padEnd(8)
    const pass = m.failed === 0 && (m.name !== 'Autosave Berkala' || calcPercentile(sorted, 95) <= 500)
    const status = pass ? 'PASS ✅ ' : 'WARN ⚠️ '
    console.log(`| ${m.name.padEnd(19)} | ${String(m.total).padEnd(5)} | ${String(m.success).padEnd(6)} | ${String(m.failed).padEnd(5)} | ${p50} | ${p95} | ${status} |`)
  }
  console.log('==================================================================\n')
  console.log('Pemeriksaan selesai! Silakan periksa halaman Rekap Nilai di dashboard admin untuk memastikan semua nilai terkalkulasi dengan benar.')
}

main().catch((err) => {
  console.error('Fatal error during load test:', err)
  process.exit(1)
})
