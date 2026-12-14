import {
  CalendarDays,
  ChevronDown,
  CircleAlert,
  ShieldPlus,
  X,
  type LucideIcon,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useId, useRef, useEffect, useState, type ReactNode } from 'react'
import { Expand, spring } from '../animations/Motion'
import { levels } from '../types'

export function Icon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="badge">
      <Icon size={19} />
    </span>
  )
}
export function Header({
  title,
  history,
  children,
}: {
  title: string
  history?: () => void
  children?: ReactNode
}) {
  return (
    <header>
      <h1>{title}</h1>
      {history && (
        <button className="round" aria-label="History" onClick={history}>
          <CalendarDays size={21} />
        </button>
      )}
      {children}
    </header>
  )
}
export function Segment({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly string[]
  value: string
  onChange: (value: string) => void
  label: string
}) {
  const id = useId()
  return (
    <div className="segment" role="group" aria-label={label}>
      {options.map((name) => (
        <button
          type="button"
          key={name}
          aria-pressed={value === name}
          onClick={() => onChange(name)}
        >
          {value === name && (
            <motion.span className="selection" transition={spring} layoutId={id} />
          )}
          <span>{name}</span>
        </button>
      ))}
    </div>
  )
}
export function Disclosure({
  title,
  children,
  initial = false,
}: {
  title: string
  children: ReactNode
  initial?: boolean
}) {
  const [open, toggle] = useState(initial)
  return (
    <section className="card">
      <button
        type="button"
        className="spread full"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <strong>{title}</strong>
        <ChevronDown size={18} style={{ transform: open ? 'rotate(180deg)' : '' }} />
      </button>
      <Expand open={open}>{children}</Expand>
    </section>
  )
}
export function Sheet({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <motion.dialog
      aria-labelledby={id}
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <motion.section
        className="sheet"
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        exit={{ y: 100 }}
        transition={spring}
      >
        <div className="handle" />
        <div className="spread">
          <h2 id={id}>{title}</h2>
          <button aria-label="Close" className="round" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </motion.section>
    </motion.dialog>
  )
}
export function Safety({ urgent = false }: { urgent?: boolean }) {
  const Mark = urgent ? CircleAlert : ShieldPlus
  return (
    <aside className={'safety ' + (urgent ? 'urgent' : '')} role={urgent ? 'alert' : undefined}>
      <Mark size={21} />
      <div>
        <strong>{urgent ? 'Seek emergency care now' : 'Medical guidance'}</strong>
        <p>
          Have rectal bleeding evaluated promptly. Seek emergency care now for heavy or ongoing
          bleeding, black or tarry stools, fainting, dizziness, severe pain or other concerning
          symptoms.
        </p>
      </div>
    </aside>
  )
}
export function Severity({ value }: { value: number }) {
  return (
    <span className="row">
      <i className={'dot level' + value} />
      {levels[value]}
    </span>
  )
}
