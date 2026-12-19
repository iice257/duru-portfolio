// Writes one HTML file per page into dist, from the template Vite built.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fill, paths, render } from './.ssr/pages.js'

const template = readFileSync('dist/index.html', 'utf8')
for (const path of paths) {
  const file = path === '/404' ? 'dist/404.html' : `dist${path === '/' ? '' : path}/index.html`
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, fill(template, render(path)))
}
rmSync('.ssr', { recursive: true, force: true })
console.log(`${paths.length} pages written`)
