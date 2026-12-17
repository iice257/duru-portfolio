import { lazy, Suspense, useEffect } from 'react'
import { lenis, store } from './core'
import { PROJECTS } from './data'
import { gl, goHome, openProject } from './gl'
import { useStore } from './hooks'
import { BadgeStage } from './parts/BadgeStage'
import { BenchUI, DomeUI } from './parts/Work'
import { Contact } from './parts/Contact'
import { Nav } from './parts/Nav'
import { Portal } from './parts/Portal'
import { Shelf } from './parts/Shelf'
import { Archive } from './parts/Archive'

const CaseFile = lazy(() => import('./parts/CaseFile'))
const Desk = lazy(() => import('./parts/Desk'))

export function App() {
  const open = useStore(s => s.open), file = useStore(s => s.file)

  // links like /#/gada open straight on the bench; /#/gada/case opens the file
  useEffect(() => {
    const read = () => {
      const [, id, sub] = location.hash.split('/')
      const ok = PROJECTS.some(p => p.id === id)
      const s = store.get()
      if (!ok) { if (s.open) gl.world?.close(); return }
      if (s.open !== id) openProject(id, sub === 'case')
      else store.set({ file: sub === 'case' })
    }
    if (location.hash.startsWith('#/')) read()
    addEventListener('popstate', read)
    return () => removeEventListener('popstate', read)
  }, [])
  useEffect(() => {
    const want = open ? `#/${open}${file ? '/case' : ''}` : ''
    if (location.hash !== want && (want || location.hash.startsWith('#/'))) history.replaceState(null, '', want || location.pathname)
    document.documentElement.classList.toggle('locked', !!open)
    if (open) lenis.stop()
    else lenis.start()
  }, [open, file])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = store.get()
      if (!s.open) return
      if (e.key === 'Escape') s.file ? store.set({ file: false }) : gl.world?.close()
      if (s.file) return
      const i = PROJECTS.findIndex(p => p.id === s.open), n = PROJECTS.length
      if (e.key === 'ArrowRight') gl.world?.openId(PROJECTS[(i + 1) % n].id)
      if (e.key === 'ArrowLeft') gl.world?.openId(PROJECTS[(i + n - 1) % n].id)
      if (e.key === 'ArrowUp') gl.world?.bench.take(gl.world.bench.amount + 0.1)
      if (e.key === 'ArrowDown') gl.world?.bench.take(gl.world.bench.amount - 0.1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])

  return (
    <>
      <Nav />
      <main>
        <Portal />
        <section id="work" className="work-track" aria-label="Work">
          <h2 className="sr-only">Work</h2>
          <ul className="sr-only">{PROJECTS.map(p => <li key={p.id}><button type="button" onClick={() => openProject(p.id)}>{p.name}</button></li>)}</ul>
        </section>
        <BadgeStage />
        <Suspense fallback={<div className="desk" />}><Desk /></Suspense>
        <Shelf />
        <Archive />
        <Contact onTop={goHome} />
      </main>
      <DomeUI />
      {open && <BenchUI key="bench" id={open} />}
      <Suspense fallback={null}>{open && file && <CaseFile id={open} />}</Suspense>
    </>
  )
}
