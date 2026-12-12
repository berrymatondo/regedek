'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Info } from 'lucide-react'

/** Petite icône « i » : l'explication s'affiche au survol, au focus clavier ou au toucher. */
export function InfoTip({ text, label = 'Plus d’informations', align = 'center' }: { text: ReactNode; label?: string; align?: 'center' | 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  return <span ref={ref} className={`info-tip ${open ? 'open' : ''} align-${align}`} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    <button type="button" aria-label={label} aria-describedby={open ? id : undefined} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={(e) => { e.stopPropagation(); setOpen((v) => !v) }} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}><Info size={13} /></button>
    {open && <span role="tooltip" id={id} className="info-tip-bubble">{text}</span>}
  </span>
}

/** Menu déroulant ancré à un bouton ; se ferme au clic extérieur ou avec Échap. */
export function Dropdown({ trigger, children, align = 'right', className = '', label }: { trigger: (props: { open: boolean; toggle: () => void }) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; className?: string; label?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])
  return <div ref={ref} className={`dropdown ${className}`}>
    {trigger({ open, toggle: () => setOpen((v) => !v) })}
    {open && <div className={`dropdown-panel align-${align}`} role="menu" aria-label={label}>{children(() => setOpen(false))}</div>}
  </div>
}
