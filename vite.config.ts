import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Every page is plain HTML made from src/pages.tsx. In dev it is rendered on
// request; `npm run build` writes the files (see prerender.mjs).
const pages: Plugin = {
  name: 'pages',
  configureServer(server) {
    return () => {
      server.middlewares.use(async (req, res, next) => {
        try {
          const { render, fill } = await server.ssrLoadModule('/src/pages.tsx')
          const { readFileSync } = await import('node:fs')
          const url = (req as { originalUrl?: string }).originalUrl ?? '/'
          const page = render(url.split('?')[0])
          const html = await server.transformIndexHtml(url, fill(readFileSync('index.html', 'utf8'), page))
          res.statusCode = page.status
          res.setHeader('content-type', 'text/html')
          res.end(html)
        } catch (e) { next(e) }
      })
    }
  },
}

export default defineConfig({ plugins: [react(), pages], server: { port: 4720 } })
