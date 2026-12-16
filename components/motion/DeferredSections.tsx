'use client'

import { useEffect } from 'react'

/**
 * The home sections below the hero start with `.defer-render` (content-visibility: auto), so
 * the first load only lays out what is on screen. Their heights are estimates until then, which
 * would make menu jumps land in the wrong place. So once the page is idle the sections are laid
 * out one by one, in small tasks; a click or key press that starts a jump before that has
 * finished lays out the rest first.
 */
export function DeferredSections() {
  useEffect(() => {
    const pending = Array.from(document.querySelectorAll<HTMLElement>('.defer-render'))
    if (!pending.length) return
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200))
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout
    let handle = 0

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
