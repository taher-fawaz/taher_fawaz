'use client'

import { useEffect } from 'react'

/**
 * The home sections below the hero start with `.defer-render` (content-visibility: auto), so
 * the first load only lays out what is on screen. Their heights are estimates until then, which
 * would make menu jumps land in the wrong place. So once the page is idle the sections are laid
 * out one by one, in small tasks; a click or key press that starts a jump before that has
 * finished lays out the rest first. Arriving with a hash (e.g. /ar#arcade from a game page) lays
 * everything out at once and then lands on the section again, since the browser's own jump used
 * the estimates.
 */
export function DeferredSections() {
  useEffect(() => {
    const pending = Array.from(document.querySelectorAll<HTMLElement>('.defer-render'))
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200))
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout
    let handle = 0
    const id = decodeURIComponent(window.location.hash.slice(1))
    const target = id ? document.getElementById(id) : null
    if (target) {
      pending.forEach((el) => el.classList.remove('defer-render'))
      // The browser's own (smooth) jump to the hash can still be running at load, so land again
      // after it, unless the visitor has started scrolling themselves.
      let frame = 0
      let timer = 0
      const land = () => target.scrollIntoView({ block: 'start', behavior: 'instant' })
      const onLoad = () => { frame = requestAnimationFrame(land); timer = window.setTimeout(land, 600) }
      const cancel = () => { cancelAnimationFrame(frame); clearTimeout(timer); window.removeEventListener('load', onLoad) }
      const userScroll = { once: true, passive: true } as const
      window.addEventListener('wheel', cancel, userScroll)
      window.addEventListener('touchstart', cancel, userScroll)
      window.addEventListener('keydown', cancel, { once: true })
      if (document.readyState === 'complete') onLoad()
      else window.addEventListener('load', onLoad, { once: true })
      return () => {
        cancel()
        window.removeEventListener('wheel', cancel)
        window.removeEventListener('touchstart', cancel)
        window.removeEventListener('keydown', cancel)
      }
    }
    if (!pending.length) return

    const step = () => {
      pending.shift()?.classList.remove('defer-render')
      if (pending.length) handle = idle(step, { timeout: 2000 })
      else stop()
    }
    const all = () => {
      pending.splice(0).forEach((el) => el.classList.remove('defer-render'))
      stop()
    }
    // Header links, footer links and the handheld menu (buttons or Enter) all start with one of these.
    const onIntent = (e: Event) => {
      const t = e.target as Element | null
      if (e.type === 'keydown' || t?.closest('a[href*="#"], button')) all()
    }
    function stop() {
      cancelIdle(handle)
      document.removeEventListener('click', onIntent, true)
      document.removeEventListener('keydown', onIntent, true)
    }

    document.addEventListener('click', onIntent, true)
    document.addEventListener('keydown', onIntent, true)
    handle = idle(step, { timeout: 2000 })
    return stop
  }, [])

  return null
}
