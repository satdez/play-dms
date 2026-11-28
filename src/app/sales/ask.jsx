// Ask, placed six ways (Settings › Preferences › Ask placement · Alt+A cycles · ?ask=room).
// One thread lives here, so switching placement mid-conversation keeps it.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Bot, PanelRight, Maximize2, X, ArrowUp, Plus, Check, ListChecks, SlidersHorizontal, Square, Copy, RotateCcw, Pencil, ArrowDown, HelpCircle } from 'lucide-react'
import { useStore } from '../store'
import { Tip, EASE, DRAWER, MOD } from '../../shared/motion'
import { BrandLogo } from '../../shared/brands'
import { Wldd } from '../../loaders/Wldd'
import { AskAnswer } from './ui'
import { useProspect } from './kit'
import { FILTERS, optsOf, run } from './prospect'
import { brandIn } from './state'
import { F_EMPTY } from './data'
import { TodoRow, Composer, openMine } from '../todo/ui'
import { ROLES } from '../data'
import { view } from '../personas'
import { refFor, resolve, Answer, suggestFor } from '../pages/Hub'
import { RoleIcon } from '../ui'

/* ───────── Placements ───────── */
export const ASK_MODES = [
  { value: 'sheet', label: 'Sheet', tip: 'The old overlay: slides over the page and dims it' },
  { value: 'room', label: 'Make room', tip: 'Docks beside the page; the sidebar folds to icons and the filter panel to chips while it is open' },
  { value: 'slot', label: 'Shared', tip: 'Lives in the filter panel as a second tab; no new column' },
  { value: 'tabs', label: 'Side tabs', tip: 'A slim rail on the right, always there: Agent and To-dos' },
  { value: 'bar', label: 'Inline bar', tip: 'A prompt on the page above the results; answers push the list down' },
  { value: 'foot', label: 'Bottom', tip: 'A prompt at the foot of the page; answers open in a lower pane' },
]
const MODES = ASK_MODES.map((m) => m.value)
const initMode = () => {
  try {
    const q = new URLSearchParams(location.search).get('ask')
    if (MODES.includes(q)) return q
    const p = JSON.parse(localStorage.getItem('wldd-prefs') || '{}').ask
    return MODES.includes(p) ? p : 'room'
  } catch { return 'room' }
}

/* ───────── Store ───────── */
let S = { open: false, mode: initMode(), thread: [], tab: 'ask', hosts: 0, mod: 'bd', side: false, draft: '' }
const subs = new Set()
const emit = () => subs.forEach((f) => f())
export const askSet = (p) => { S = { ...S, ...(typeof p === 'function' ? p(S) : p) }; emit() }
export const useAsk = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb) }, () => S)
export const askMode = () => S.mode
const reduced = () => document.documentElement.dataset.motion === 'reduced' || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
const timers = new Map()
export function askQ(text) {
  const t = text.trim()
  if (!t || S.thread.some((m) => m.busy)) return
  const id = Math.random().toString(36).slice(2)
  askSet((s) => ({ open: true, tab: 'ask', thread: [...s.thread, { id, q: t, busy: true, mod: s.mod }] })) // an answer keeps the page it was asked on
  timers.set(id, setTimeout(() => { timers.delete(id); askSet((s) => ({ thread: s.thread.map((x) => (x.id === id ? { ...x, busy: false } : x)) })) }, reduced() ? 150 : 900))
}
const focusBox = () => setTimeout(() => window.dispatchEvent(new Event('ask:focus')), 0)
/** Stop: the pending answer is dropped and marked, and the question goes back into the box to edit. */
export function askStop() {
  const m = S.thread.find((x) => x.busy)
  if (!m) return
  clearTimeout(timers.get(m.id)); timers.delete(m.id)
  askSet((s) => ({ draft: s.draft || m.q, thread: s.thread.map((x) => (x.id === m.id ? { ...x, busy: false, stopped: true } : x)) }))
  focusBox()
}
/** Edit a question: it goes back into the box, and it and everything after it are dropped. */
const askEdit = (m) => { askSet((s) => ({ draft: m.q, thread: s.thread.slice(0, s.thread.findIndex((x) => x.id === m.id)) })); focusBox() }
const askRetry = (m) => { askSet((s) => ({ thread: s.thread.filter((x) => x.id !== m.id) })); askQ(m.q) }
export const askClose = () => askSet({ open: false })
/** The top-bar button and MOD+J: open, or close if already open (the sheet closes itself). */
export const askToggle = () => askSet((s) => ({ open: !(s.open && s.tab === 'ask'), tab: 'ask' }))
/** The filter panel registers itself, so Shared knows whether there is a panel to share. */
export const useSlotHost = (on) => useEffect(() => { if (!on) return; askSet((s) => ({ hosts: s.hosts + 1 })); return () => askSet((s) => ({ hosts: s.hosts - 1 })) }, [on])

/* ───────── Words → filters ───────── */
const FILTERABLE = ['funding', 'cat', 'city', 'kind', 'rel', 'role', 'dept', 'relevance']
const RECENCY = [[/\b(today|last day)\b/i, '1d'], [/\b(this|last) week\b/i, '7d'], [/\b(two|2) weeks\b/i, '14d'], [/\b(this|last) month\b/i, '30d']]
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** Team-size buckets the Employees filter has. "500-1000 emps" picks every bucket the range overlaps. */
const SIZES = [['1-50', 1, 50], ['50-200', 50, 200], ['200-1000', 200, 1000], ['1000-5000', 1000, 5000], ['5000+', 5000, 1e9]]
const num = (x) => { const m = String(x).toLowerCase().replace(/,/g, '').match(/^(\d+(?:\.\d+)?)(k?)$/); return m ? +m[1] * (m[2] ? 1000 : 1) : NaN }
const STAFF = '(?:emps?|employees|people|staff|headcount|team)'
function sizeFrom(text) {
  const t = text.replace(/[–—]/g, '-')
  let lo, hi
  let m = t.match(new RegExp('(\\d[\\d,.]*k?)\\s*(?:-|to)\\s*(\\d[\\d,.]*k?)\\s*' + STAFF, 'i')) || t.match(new RegExp(STAFF + '\\s*(?:of|between)?\\s*(\\d[\\d,.]*k?)\\s*(?:-|to|and)\\s*(\\d[\\d,.]*k?)', 'i'))
  if (m) { lo = num(m[1]); hi = num(m[2]) }
  else if ((m = t.match(new RegExp('(?:over|more than|above|at least)\\s*(\\d[\\d,.]*k?)\\s*' + STAFF, 'i')) || t.match(new RegExp('(\\d[\\d,.]*k?)\\s*\\+\\s*' + STAFF, 'i')))) { lo = num(m[1]); hi = 1e9 }
  else if ((m = t.match(new RegExp('(?:under|less than|below|fewer than)\\s*(\\d[\\d,.]*k?)\\s*' + STAFF, 'i')))) { lo = 1; hi = num(m[1]) }
  if (!(lo >= 0) || !(hi > 0)) return null
  if (lo > hi) [lo, hi] = [hi, lo]
  const hit = SIZES.filter(([, a, b]) => lo < b && hi > a).map(([k]) => k)
  return hit.length ? hit : null
}
const ROLE_WORDS = [[/\b(cxos?|cmos?|ceos?|coos?|cfos?|founders?|chief)\b/i, 'CXO'], [/\bheads? of\b/i, 'Head'], [/\bmanagers?\b/i, 'Manager']]

/** "Series B beauty brands in Mumbai this week" → the same filter the panel would build. Null when nothing matches. */
export function filtersFrom(text, st) {
  const f = {}
  let n = 0
  for (const id of FILTERABLE) {
    const def = FILTERS.find((d) => d.id === id)
    const hit = optsOf(def, st).filter(([k, l]) => new RegExp('\\b' + esc(String(l)) + (id === 'kind' ? '' : '\\b'), 'i').test(text) || (id !== 'rel' && new RegExp('\\b' + esc(String(k)) + '\\b', 'i').test(text) && String(k).length > 2))
    if (hit.length) { f[id] = hit.map(([k]) => k); n++ }
  }
  for (const [re, v] of RECENCY) if (re.test(text)) { f.recency = v; n++; break }
  const size = sizeFrom(text)
  if (size) { f.size = size; n++ }
  const roles = ROLE_WORDS.filter(([re]) => re.test(text)).map(([, k]) => k)
  if (roles.length) { f.role = [...new Set([...(f.role || []), ...roles])]; n++ }
  return n ? f : null
}

// openAsk(q) from anywhere (⌘K, record pages) lands here, in whichever placement is on.
if (typeof window !== 'undefined') window.addEventListener('sales:ask', (e) => { askSet({ open: true, tab: 'ask' }); if (e.detail?.q) askQ(e.detail.q) })

/* ───────── Thread ───────── */
const SUGGEST = ['Series B beauty brands', 'Funding signals this week', 'What do we know about Licious?', 'Who owns Ather Energy?', 'Open pipeline']

function FilterAnswer({ f }) {
  const { st, setF, f: cur } = useProspect()
  // The answer is the question on its own, every part required: not merged with whatever the panel holds.
  const q = { ...F_EMPTY, ...f, match: 'all' }
  const res = run(st, q)
  const top = res.companies.slice(0, 4)
  const applied = JSON.stringify({ ...F_EMPTY, ...cur }) === JSON.stringify(q)
  return (
    <div className="sl-ans ak-fa">
      <div className="ak-fa-chips">{Object.entries(f).map(([id, v]) => { const def = FILTERS.find((d) => d.id === id); const opts = optsOf(def, st); const vals = (Array.isArray(v) ? v : [v]).map((k) => opts.find((o) => o[0] === k)?.[1] || k); return <span key={id} className="chip"><span className="mute">{def.label}</span>{vals.join(', ')}</span> })}</div>
      <div className="ak-fa-n num"><b>{res.signals.length}</b> signals · <b>{res.companies.length}</b> companies · <b>{res.people.length}</b> people</div>
      {top.length > 0 && <div className="ak-fa-co">{top.map(({ c }) => <span key={c.id} className="ak-fa-c"><BrandLogo name={c.name} size={18} radius={5} />{c.name}</span>)}</div>}
      <div className="sl-ans-a">
        <span className="grow" />
        <button className={'b sm' + (applied ? '' : ' ink')} disabled={applied} onClick={() => { setF(q); if (S.mod !== 'bd') location.hash = '#/bd/prospect' }}>{applied ? <><Check size={13} />Applied</> : <><SlidersHorizontal size={13} />Apply filters</>}</button>
      </div>
    </div>
  )
}

/** The workspaces this person can open: Ask answers across all of them, wherever it is asked. */
const modsOf = () => ROLES.filter((r) => view().roles.includes(r.id)).map((r) => r.id)

/** A short, name-like question ("Licious", "What about Mokobara?") can be an unknown brand; a sentence with a verb can't. */
const ASKY = /\b(search|find|show|list|get|give|which|how|why|when|companies|company|brands|people|prospects|leads|with|where|all|me|please|can|could|do|does|should)\b/i
const nameLike = (t) => t.replace(/[?.!]/g, '').trim().split(/\s+/).length <= 4 && !ASKY.test(t.replace(/^(what|who)( do we know)?( about)?/i, ''))

function Miss() {
  return (
    <div className="sl-ans ak-miss">
      <div className="ak-miss-h"><HelpCircle size={15} className="mute" /><b>Not sure</b></div>
      <div className="mute xs">Try a brand, a filter like “Series B beauty, 200–1000 employees”, or a number like “Open pipeline”.</div>
    </div>
  )
}

/** Brand → brand card (BD). Filter-shaped → filters (on BD, or anywhere when it names companies or people). Else the Home chat's KPI engine.
    A name-like miss is an honest Unknown brand; anything else is Not sure, never a made-up record. */
function Reply({ m, close }) {
  const s = useStore()
  const st = s.sales
  const mod = m.mod
  const mods = modsOf()
  const bd = mods.includes('bd')
  if (bd && brandIn(m.q)) return <AskAnswer text={m.q} st={st} s={s} ask={askQ} close={close} />
  const f = bd && (mod === 'bd' || /\b(compan|brand|prospect|signal|people|lead)/i.test(m.q)) && filtersFrom(m.q, st)
  if (f) return <FilterAnswer f={f} />
  const ref = refFor(m.q, null, mods)
  if (ref !== 'miss') return <div className="sl-ans"><Answer a={resolve(ref, mods, s)} ask={(t) => askQ(t)} suggest={suggestFor(mods)} /></div>
  if (bd && nameLike(m.q)) return <AskAnswer text={m.q} st={st} s={s} ask={askQ} close={close} />
  return <Miss />
}

/** One answer's actions: copy what it says, or ask again. Shown on hover (always on touch). */
function MsgActs({ m, box }) {
  const [copied, setCopied] = useState(false)
  const copy = () => { navigator.clipboard?.writeText((box.current?.innerText || '').trim()); setCopied(true); setTimeout(() => setCopied(false), 1200) }
  return (
    <div className="ak-acts">
      <Tip label={copied ? 'Copied' : 'Copy'}><button className="b ghost icon sm" onClick={copy} aria-label="Copy">{copied ? <Check size={13} /> : <Copy size={13} />}</button></Tip>
      <Tip label="Retry"><button className="b ghost icon sm" onClick={() => askRetry(m)} aria-label="Retry"><RotateCcw size={13} /></button></Tip>
    </div>
  )
}
function Msg({ m, close, latest }) {
  const box = useRef(null)
  return (
    <div className="sl-ask-m">
      <div className="ak-me">
        {!m.busy && <Tip label="Edit"><button className="b ghost icon sm ak-edit" onClick={() => askEdit(m)} aria-label="Edit question"><Pencil size={12} /></button></Tip>}
        <div className="sl-ask-q">{m.q}</div>
      </div>
      {m.busy ? <div className="sl-ask-think" role="status" aria-label="Thinking"><Wldd mode="cycle" size={26} tight label="Thinking" /></div>
        : m.stopped ? <div className="mute xs ak-stopped">Stopped</div> : (
        <motion.div initial={latest ? { opacity: 0, y: 4 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: EASE }}>
          <div ref={box}><Reply m={m} close={close} /></div>
          <MsgActs m={m} box={box} />
        </motion.div>
      )}
    </div>
  )
}

/** Messages only. `last` shows just the newest exchange (the Inline bar).
    Follows new messages while you're at the bottom; scrolled up, a Latest button brings you back. */
export function AskMsgs({ close = askClose, last }) {
  const { thread } = useAsk()
  const top = useRef(null)
  const pinned = useRef(true)
  const [away, setAway] = useState(false)
  const sc = () => top.current?.closest('.sl-ask-body, .ak-bar-scroll')
  const toEnd = (smooth) => { const el = sc(); if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduced() ? 'smooth' : 'auto' }) }
  useEffect(() => {
    const el = sc()
    if (!el) return
    const on = () => { pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; setAway(!pinned.current) }
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [])
  const asking = thread[thread.length - 1]?.busy
  useLayoutEffect(() => { if (asking || pinned.current) toEnd(false) }, [thread]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = last ? thread.slice(-1) : thread
  return (
    <div ref={top} className="ak-msgs">
      {list.map((m, i) => <Msg key={m.id} m={m} close={close} latest={i === list.length - 1} />)}
      {away && !last && <button className="b sm ak-latest" onClick={() => toEnd(true)}><ArrowDown size={13} />Latest</button>}
    </div>
  )
}

const PLACEHOLDER = { bd: 'Find prospects or hand over a task', pod: 'Check campaigns or hand over a task', finance: 'Check invoices or hand over a task', todo: 'Work through your to-dos' }
const placeholderFor = (mod) => PLACEHOLDER[mod] || 'Ask, or hand over a task'

/** Starters follow the page: BD gets brand and prospect questions; elsewhere this workspace's KPIs come first. */
export function AskEmpty() {
  const { mod } = useAsk()
  const mods = modsOf()
  if (mod === 'bd' && mods.includes('bd')) return (
    <div className="sl-ask-empty">
      <div className="sl-ask-et">What needs doing?</div>
      <div className="sl-ask-sug">{SUGGEST.map((x) => <button key={x} className="chip" onClick={() => askQ(x)}>{x}</button>)}</div>
    </div>
  )
  const order = mods.includes(mod) ? [mod, ...mods.filter((x) => x !== mod)] : mods
  return (
    <div className="sl-ask-empty">
      <div className="sl-ask-et">What needs doing?</div>
      <div className="sl-ask-sug">{suggestFor(order).map((k) => <button key={k.mod + k.id} className="chip ak-sug" onClick={() => askQ(k.q)}><RoleIcon role={k.mod} size={14} />{k.q}</button>)}</div>
    </div>
  )
}

/** The composer. Enter sends, Shift+Enter breaks the line, the box grows to about 8 lines then scrolls.
    Up in an empty box brings back your last question; Esc stops a pending answer. The draft survives placement switches. */
export function AskInput({ autoFocus = true, placeholder: ph, className = '', onEscape }) {
  const { mod, draft, thread } = useAsk()
  const placeholder = ph || placeholderFor(mod)
  const busy = thread.some((m) => m.busy)
  const box = useRef(null)
  const fit = () => { const el = box.current; if (!el) return; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 180) + 'px' }
  useLayoutEffect(fit, [draft])
  const focus = () => { const el = box.current; if (!el || window.matchMedia('(pointer: coarse)').matches) return; el.focus({ preventScroll: true }); el.setSelectionRange(el.value.length, el.value.length) }
  useEffect(() => { if (autoFocus) setTimeout(focus, 30) }, [autoFocus]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { window.addEventListener('ask:focus', focus); return () => window.removeEventListener('ask:focus', focus) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const send = () => { if (!draft.trim() || busy) return; askQ(draft); askSet({ draft: '' }) }
  const key = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); return }
    if (e.key === 'ArrowUp' && !draft) { const q = [...thread].reverse().find((m) => m.q)?.q; if (q) { e.preventDefault(); askSet({ draft: q }); setTimeout(focus, 0) } return }
    if (e.key === 'Escape') {
      if (busy) { e.stopPropagation(); askStop(); return }
      if (onEscape) { e.stopPropagation(); onEscape() }
    }
  }
  return (
    <form className={'sl-ask-in ak-comp ' + className} onSubmit={(e) => { e.preventDefault(); send() }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); focus() } }}>
      <textarea ref={box} rows={1} value={draft} placeholder={placeholder} aria-label={placeholder} enterKeyHint="send"
        onChange={(e) => askSet({ draft: e.target.value })} onKeyDown={key} />
      {busy
        ? <Tip label="Stop" kbd="Esc"><button type="button" className="b icon sm ak-send" onClick={askStop} aria-label="Stop"><Square size={10} fill="currentColor" /></button></Tip>
        : <Tip label="Send" kbd="Enter"><button type="submit" className="b ink icon sm ak-send" disabled={!draft.trim()} aria-label="Send"><ArrowUp size={14} /></button></Tip>}
    </form>
  )
}

/** Placement is a preference; App listens and saves it. */
export const setAskPref = (v) => window.dispatchEvent(new CustomEvent('ask:mode', { detail: v }))

export function AskHead({ onClose = askClose, title = 'Agent' }) {
  const { thread, mod, side } = useAsk()
  return (
    <div className="sl-ask-hd">
      <Bot size={16} className="mute" />
      <b className="grow">{title}</b>
      {thread.length > 0 && <Tip label="New chat"><button className="b ghost icon sm" onClick={() => askSet({ thread: [] })} aria-label="New chat"><Plus size={15} /></button></Tip>}
      {mod === 'hub' && (side
        ? <Tip label="Fill Home"><button className="b ghost icon sm" onClick={() => askSet({ side: false })} aria-label="Fill Home"><Maximize2 size={14} /></button></Tip>
        : <Tip label="Show Home beside"><button className="b ghost icon sm" onClick={() => askSet({ side: true })} aria-label="Show Home beside"><PanelRight size={15} /></button></Tip>)}
      <Tip label="Close" kbd="Esc"><button className="b ghost icon sm" onClick={onClose} aria-label="Close"><X size={15} /></button></Tip>
    </div>
  )
}

/** Header + messages + input: the whole chat, for any column. */
export function AskThread({ head = true, onClose = askClose, closeOnGo }) {
  const { thread } = useAsk()
  return (
    <div className="ak-thread">
      {head && <AskHead onClose={onClose} />}
      <div className="sl-ask-body">{!thread.length ? <AskEmpty /> : <AskMsgs close={closeOnGo ? askClose : () => {}} />}</div>
      <AskInput />
    </div>
  )
}

const useEsc = (on, fn) => useEffect(() => {
  if (!on) return
  const k = (e) => { if (e.key === 'Escape' && !document.querySelector('.pop, .cmdk-content, [role=dialog]:not(.sl-ask)')) fn() }
  window.addEventListener('keydown', k)
  return () => window.removeEventListener('keydown', k)
}, [on]) // eslint-disable-line react-hooks/exhaustive-deps

/* ───────── 1 · Sheet (today) ───────── */
export function AskSheet() {
  const { open, mode } = useAsk()
  const on = open && mode === 'sheet'
  useEsc(on, askClose)
  return createPortal(
    <AnimatePresence>
      {on && (
        <>
          <motion.div className="sl-ask-scrim" onClick={askClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
          <motion.aside className="sl-ask" role="dialog" aria-label="Agent" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%', transition: { duration: 0.2, ease: EASE } }} transition={{ duration: 0.32, ease: DRAWER }}>
            <AskThread closeOnGo />
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/* ───────── Top-bar button ───────── */
export function AskButton() {
  const { open, mode } = useAsk()
  // The Ask bar, the Bottom prompt and the Side tabs rail are already on screen; the button stays as the shortcut's home.
  const on = open && mode !== 'sheet'
  return (
    <Tip label="Checks, drafts and runs tasks with you">
      <button className={'b sm sl-askp' + (on ? ' on' : '')} aria-pressed={on} onClick={askToggle} aria-label="Agent">
        <Bot size={15} /><span>Agent</span><kbd className="k m-hide">{MOD + 'J'}</kbd>
      </button>
    </Tip>
  )
}

/* ───────── Dock column (Make room · Shared off a filter page · Side tabs) ───────── */
function Dock({ on, w = 400, fluid, children, className = '' }) {
  const t = { duration: reduced() ? 0 : 0.3, ease: DRAWER }
  return (
    <AnimatePresence initial={false}>
      {on && (
        <motion.aside key="ak" className={'ak-dock ' + className} aria-label="Agent" initial={{ width: 0 }} animate={{ width: w }} exit={{ width: 0, transition: t }} transition={t}>
          <div className="ak-dock-in" style={{ width: fluid ? '100%' : w }}>{children}</div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

/* ───────── 4 · Side tabs ───────── */
const TABS = [{ id: 'ask', label: 'Agent', icon: Bot }, { id: 'todo', label: 'To-dos', icon: ListChecks }]
function TabsRail() {
  const { open, tab } = useAsk()
  const s = useStore()
  const n = { todo: openMine(s.todo.items).filter((t) => !t.parent).length }
  return (
    <nav className="ak-rail" aria-label="Side tabs">
      {TABS.map(({ id, label, icon: I }) => {
        const on = open && tab === id
        return (
          <Tip key={id} label={label} kbd={id === 'ask' ? MOD + 'J' : undefined}>
            <button className={'ak-rail-b' + (on ? ' on' : '')} aria-pressed={on} aria-label={label} onClick={() => askSet({ open: !on, tab: id })}>
              <I size={16} />{n[id] > 0 && <span className="ak-rail-n num">{n[id]}</span>}
            </button>
          </Tip>
        )
      })}
    </nav>
  )
}
function TodoTab() {
  const s = useStore()
  const open = openMine(s.todo.items).filter((t) => !t.parent).sort((a, b) => (a.due ? +a.due : 9e15) - (b.due ? +b.due : 9e15))
  return (
    <div className="ak-thread">
      <div className="sl-ask-hd"><ListChecks size={16} className="mute" /><b className="grow">To-dos <span className="mute num">{open.length}</span></b><Tip label="Close" kbd="Esc"><button className="b ghost icon sm" onClick={askClose} aria-label="Close"><X size={15} /></button></Tip></div>
      <div className="sl-ask-body ak-todo">
        <Composer bare placeholder="Add a to-do" />
        <div className="td-rows">{open.map((t) => <TodoRow key={t.id} t={t} edit actions={false} />)}</div>
      </div>
    </div>
  )
}

/* ───────── 5 · Ask bar ───────── */
/** Sits on the page, above the results. Answers drop in under it and push the list; Esc folds them away. */
export function AskInline() {
  const { open, thread, mode } = useAsk()
  useEsc(open && thread.length > 0, askClose)
  if (mode !== 'bar') return null
  const show = open && thread.length > 0
  return (
    <section className={'ak-bar' + (show ? ' open' : '')}>
      <div className="ak-bar-row">
        <Bot size={15} className="mute" />
        <AskInput autoFocus={false} className="ak-bar-in" onEscape={askClose} />
        {thread.length > 0 && !open && <button className="b sm ghost" onClick={() => askSet({ open: true })}>Last answer</button>}
        {show && <><Tip label="New chat"><button className="b ghost icon sm" onClick={() => askSet({ thread: [], open: false })} aria-label="New chat"><Plus size={15} /></button></Tip><Tip label="Fold" kbd="Esc"><button className="b ghost icon sm" onClick={askClose} aria-label="Fold"><X size={15} /></button></Tip></>}
        
      </div>
      <AnimatePresence initial={false}>
        {show && (
          <motion.div key="a" className="ak-bar-ans" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduced() ? 0 : 0.24, ease: EASE }}>
            <div className="ak-bar-scroll"><AskMsgs last close={askClose} /></div>
            {thread.length > 1 && <div className="ak-bar-more mute xs num">{thread.length - 1} earlier · <button className="ak-link" onClick={() => setAskPref('room')}>open as a panel</button></div>}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

/* ───────── 6 · Bottom ───────── */
function Foot() {
  const { open, thread } = useAsk()
  useEsc(open, askClose)
  const show = open && thread.length > 0
  return (
    <div className={'ak-foot' + (show ? ' open' : '')}>
      <AnimatePresence initial={false}>
        {show && (
          <motion.div key="p" className="ak-foot-pane" initial={{ height: 0 }} animate={{ height: '46vh' }} exit={{ height: 0 }} transition={{ duration: reduced() ? 0 : 0.28, ease: DRAWER }}>
            <AskHead />
            <div className="sl-ask-body"><div className="ak-foot-col"><AskMsgs /></div></div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="ak-foot-bar"><AskInput autoFocus={false} className="ak-foot-in" onEscape={askClose} /></div>
    </div>
  )
}

/* ───────── Frame: wraps every page body ───────── */
/** `fold(patch)` lets Make room / Side tabs fold the sidebar and the filter panel, then put them back.
    Home (`home`): the panel never closes on arrival. It grows from its column to fill Home, same thread;
    "Show Home beside" docks it back to the side, and Home's own chat box steps aside so there is only one. */
export function AskFrame({ children, prefs, fold, inline, mod, home }) {
  const { open, mode, hosts, tab, side } = useAsk()
  useEffect(() => { askSet(home ? { mod, side: false } : { mod }) }, [mod]) // eslint-disable-line react-hooks/exhaustive-deps
  const body = useRef(null)
  const [W, setW] = useState(0)
  useEffect(() => {
    const el = body.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const snap = useRef(null)
  const docked = mode === 'room' || (mode === 'slot' && !hosts) || mode === 'tabs'
  // On Home every placement but the sheet shows as this panel (Home has no filter panel, bar or foot of its own to share).
  const show = open && (home ? mode !== 'sheet' : docked)
  const full = home && show && !side
  // Make room folds both; Side tabs folds only the filter panel. Never on Home. Closing (or reaching Home) restores what we changed.
  const wants = show && !home && (mode === 'room' || mode === 'tabs')
  useEffect(() => {
    if (wants && !snap.current) {
      const p = {}
      if (mode === 'room' && !prefs.collapsed && prefs.sidebar !== 'icons') p.collapsed = true
      if (prefs.bdFilters === 'panel') p.bdFilters = 'bar'
      snap.current = p
      if (Object.keys(p).length) fold(p)
    } else if (!wants && snap.current) {
      const p = snap.current
      snap.current = null
      const back = {}
      if (p.collapsed && prefs.collapsed) back.collapsed = false
      if (p.bdFilters && prefs.bdFilters === 'bar') back.bdFilters = 'panel'
      if (Object.keys(back).length) fold(back)
    }
  }, [wants, mode]) // eslint-disable-line react-hooks/exhaustive-deps
  useEsc(show, askClose)
  const rail = mode === 'tabs'
  const w = full ? Math.max(400, W - (rail ? 44 : 0)) : rail ? 380 : 400
  return (
    <div ref={body} className={'ak-body m-' + mode + (home ? ' home' + (show ? (full ? ' full' : ' side') : '') : '')}>
      <div className="ak-main">
        {!home && mode === 'bar' && !inline && <div className="ak-bar-wrap"><AskInline /></div>}
        {children}
        {!home && mode === 'foot' && <Foot />}
      </div>
      <Dock on={show} w={w} fluid={home} className={'k-' + mode}>{rail && tab === 'todo' ? <TodoTab /> : <AskThread />}</Dock>
      {rail && <TabsRail />}
    </div>
  )
}
