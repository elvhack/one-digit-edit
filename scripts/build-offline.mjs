import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import messages from '../src/i18n/en.json' with { type: 'json' }

const { outputFiles } = await build({
  entryPoints: ['src/offline.tsx'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  define: { 'process.env.NODE_ENV': '"production"' },
  target: 'es2022',
})
const js = outputFiles[0].text.replaceAll('</script', '<\\/script')
const css = await readFile('src/app/globals.css', 'utf8')
const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">
<title>${messages.title}</title><style>${css}</style></head>
<body><div id="root"></div><script>${js}</script></body></html>`

await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', page)
