import { Fragment, type ReactNode } from 'react'

// Number ranges ("15–25") and runs of Latin words ("I J K L", "Hot Wax").
const LTR_RUN = /(\d+(?:[.,]\d+)?\s*[–-]\s*\d+(?:[.,]\d+)?|[A-Za-z][A-Za-z0-9]*(?:[ .'&+-]+[A-Za-z0-9]+)*)/

/**
 * Keeps left-to-right runs in order inside Arabic text. Without this the bidi algorithm shows
 * ranges reversed ("25–15") and pushes brackets around Latin words to the wrong side.
 * Text with no Arabic is returned as is.
 */
export function isolate(text: string): ReactNode {
  if (!/[\u0600-\u06FF]/.test(text)) return text
  const parts = text.split(LTR_RUN)
  if (parts.length === 1) return text
  return parts.map((p, i) => (i % 2 ? <bdi key={i} dir="ltr">{p}</bdi> : <Fragment key={i}>{p}</Fragment>))
}
