import fs from 'node:fs/promises'
import { spawn } from 'node:child_process'

const target = new URL(process.argv[2] ?? 'http://127.0.0.1:5189/')
if (!['http:', 'https:'].includes(target.protocol)) throw new Error('评测地址必须为 HTTP 或 HTTPS')
const npm = process.env.npm_execpath
if (!npm) throw new Error('请通过 npm run perf:desktop -- <页面地址> 运行')

await fs.mkdir('artifacts/lighthouse', { recursive: true })
// Run the pinned CLI without a shell so Windows paths and URL query strings
// are passed literally. Keep Lighthouse out of the application's dependencies.
const child = spawn(
  process.execPath,
  [
    npm,
    'exec',
    '--yes',
    '--package=lighthouse@13.6.0',
    '--',
    'lighthouse',
    target.href,
    '--preset=desktop',
    '--only-categories=performance,accessibility,best-practices,seo',
    '--output=json',
    '--output=html',
    '--output-path=artifacts/lighthouse/report',
    '--chrome-flags=--headless=new --disable-extensions',
  ],
  { stdio: 'inherit', windowsHide: true },
)
child.on('error', (error) => {
  console.error(error.message)
  process.exitCode = 1
})
child.on('exit', (code) => {
  process.exitCode = code ?? 1
})
