import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { onTick, store, type State } from './core'

export const useStore = <T,>(f: (s: State) => T) => useSyncExternalStore(store.sub, () => f(store.get()))

export const useTick = (fn: (dt: number, t: number) => void) => {
  const r = useRef(fn)
  r.current = fn
  useEffect(() => onTick((dt, t) => r.current(dt, t)), [])
}

/** true once the element has come near the screen */
export const useNear = <T extends Element>(margin = '60%') => {
  const ref = useRef<T>(null)
  const [near, set] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { set(true); o.disconnect() } }, { rootMargin: `${margin} 0px` })
    if (ref.current) o.observe(ref.current)
    return () => o.disconnect()
  }, [margin])
  return [ref, near] as const
}

/** live on-screen flag without re-rendering */
export const useSeen = <T extends Element>() => {
  const ref = useRef<T>(null)
  const seen = useRef(false)
  useEffect(() => {
    const o = new IntersectionObserver(e => { seen.current = e[e.length - 1].isIntersecting })
    if (ref.current) o.observe(ref.current)
    return () => o.disconnect()
  }, [])
  return [ref, seen] as const
}
