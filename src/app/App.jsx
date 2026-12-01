import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Command } from 'cmdk'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import {
  Sun, Moon, Search, Bell, Plus, ChevronsUpDown, Check, Inbox, Megaphone, CheckCheck, BookOpen, LayoutGrid, Receipt, Banknote,
  FileSignature, Store, BarChart3, Send, MailOpen, Pin, ChevronRight, Building2, Eye, X, PanelLeftClose, PanelLeftOpen, House,
  ChevronDown, Users, MoreHorizontal, MessageCircle, PanelRight,
} from 'lucide-react'
import { useVariantRoot } from '../shared/ui'
import { BrandLogo } from '../shared/brands'
import { Tip, TextMorph, Ticker, SlidePanel, openNewCampaign, EASE, ALT, MOD } from '../shared/motion'
import { ROLES, PODS, clients, team, me, fmt } from './data'
import { PERSONAS, personaOf, setView } from './personas'
import { kbTotal } from '../data'
import { StoreProvider, useStore } from './store'
import { go, Seg, Popover, RoleIcon, ROLE_ICON, ExpCtx, DockCtx, useDock } from './ui'
import Home from './pages/Home'
import Hub, { HOME_LAYOUTS } from './pages/Hub'
import { Wldd } from '../loaders/Wldd'
import { CampaignList, CampaignPage, PodApprovals } from './pages/Pod'
import { FinCampaigns, FinInvoices, Payments, Requests, Vendors } from './pages/Finance'
import { Feed, Discover, Inbound as SalesInbound, Accounts, Contacts, Pipeline, Cases } from './sales/pages'
import { DealPage } from './sales/Deal'
import { AddLeadSheet, SalesBell, openAddLead, openAsk } from './sales/ui'
import { AskButton, AskSheet, AskFrame, askSet, askToggle, ASK_MODES } from './sales/ask'
import { isOpen } from './sales/state'
import { ViewInfo } from './sales/ViewInfo'
import { Prospect } from './sales/Prospecting'
import { setTourOn } from './sales/Tour'
import { CompaniesFirst } from './sales/Companies'
import { Stream } from './sales/Stream'
import { CompanySearch } from './sales/Search'
import { LAYOUTS as BD_LAYOUTS, BD_HOME, BD_PAGES, setBdLayout, setBdFilters, setBdFilterSide, companyById } from './sales/prospect'
import { brandOf as salesBrandOf } from './sales/data'
import './sales/bdv.css'
import { Radar, Compass, BookUser, Kanban, Library, RotateCcw, MessageCircleQuestion, Filter, Flame, Rows3, Handshake } from 'lucide-react'
import { toast } from 'sonner'
import './sales/sales.css'
import './sales/ask.css'
import Knowledge from './pages/Knowledge'
import Settings, { SETTINGS_FLAT, SETTINGS_SECTIONS } from './pages/Settings'
import { fmt as baseFmt } from '../data'
import './app.css'
import './pages.css'
import './styles.css'
import './exp.css'
import './settings.css'
import './media.css'
import './noir.css'
import './mobile.css'
import './todo/todo.css'
import { TodoHost } from './todo/Host'
import { ShortcutsPanel, openShortcuts } from './shortcuts'
import { TodoPage } from './todo/Page'
import { TodoButton, TodoBellRows, dueMine } from './todo/ui'
import { TODO_HOME, openTodoAdd, openTodos } from './todo/state'
import { ListChecks, ListPlus, Keyboard } from 'lucide-react'
import { Settings as Gear, Menu as MenuIcon } from 'lucide-react'
import { PopTuner, PRESETS, TUNE_AXES, normTune, presetOf, applyTune, clearTune, toneSwatch, Orb } from './popTune'
import { NoirTuner, NOIR_AXES, NOIR_DEFAULTS, DESK_ON, DESK_OFF, deskIsOn, DeskPreset, DockPanel, useAssistant, applyNoir, clearNoir, noirSwatch, toastDesk } from './noir'

export const STYLES = [
  { id: 'paper', label: 'Khadi' },
  { id: 'ink', label: 'Kajal' },
  { id: 'pop', label: 'Pop' },
  { id: 'noir', label: 'Noir' },
]
/* Experiences change structure (shell, navigation, default layouts, how records open). Styles only change paint. */
export const EXPERIENCES = [
  { id: 'linear', label: 'Linear' },
  { id: 'vercel', label: 'Vercel' },
  { id: 'attio', label: 'Attio' },
  { id: 'velin', label: 'Velin' },
]
/** Velin is Linear's structure with the main panel flush, not inset. Everything structural reads it as Linear. */
const shellOf = (exp) => (exp === 'velin' ? 'linear' : exp)
const swatch = { paper: ['#fafaf9', '#18181b'], ink: ['#08080a', '#5fcf86'], pop: ['#eeefe9', '#f2bd2f'], noir: ['#000000', '#7c8cff'] }
const Swatch = ({ id, tune, on, prefs }) => {
  const dark = document.documentElement.dataset.theme === 'dark'
  const sw = id === 'pop' && tune ? toneSwatch(tune, dark) : id === 'noir' && prefs ? noirSwatch(prefs) : swatch[id]
  return <Orb sw={sw} size={16} on={on} />
}
/** Tiny wireframe of each experience's shell. */
const ExpGlyph = ({ id }) => (
  <svg width="22" height="16" viewBox="0 0 22 16" fill="none" style={{ flex: 'none' }} aria-hidden>
    <rect x=".5" y=".5" width="21" height="15" rx="3" stroke="currentColor" opacity=".45" />
    {id === 'velin' && <><path d="M6.5 1v14" stroke="currentColor" opacity=".45" /><path d="M6.5 1h15v14h-15z" fill="currentColor" opacity=".18" /><path d="M9 5h9M9 7.5h9M9 10h6" stroke="currentColor" strokeLinecap="round" /></>}
    {id === 'linear' && <><path d="M6.5 1v14" stroke="currentColor" opacity=".45" /><rect x="8.5" y="3" width="11" height="10" rx="1.5" fill="currentColor" opacity=".18" /><path d="M10 6h8M10 8.5h8M10 11h6" stroke="currentColor" strokeLinecap="round" /></>}
    {id === 'vercel' && <><path d="M1 4.5h20" stroke="currentColor" opacity=".45" /><rect x="3" y="7" width="7.5" height="6" rx="1.2" stroke="currentColor" /><rect x="11.5" y="7" width="7.5" height="6" rx="1.2" stroke="currentColor" /></>}
    {id === 'attio' && <><path d="M6.5 1v14" stroke="currentColor" opacity=".45" /><path d="M6.5 5.5h15M6.5 8.5h15M6.5 11.5h15M11 5.5v10M16 5.5v10" stroke="currentColor" opacity=".8" /></>}
  </svg>
)
/** Tiny wireframe of each Home layout, drawn like ExpGlyph: frame at .45, structure at full ink. */
const HomeGlyph = ({ id }) => (
  <svg width="22" height="16" viewBox="0 0 22 16" fill="none" style={{ flex: 'none' }} aria-hidden>
    <rect x=".5" y=".5" width="21" height="15" rx="3" stroke="currentColor" opacity=".45" />
    {id === 'stack' && <><rect x="3" y="3" width="4.5" height="3.5" rx=".8" fill="currentColor" opacity=".35" /><rect x="8.75" y="3" width="4.5" height="3.5" rx=".8" fill="currentColor" opacity=".35" /><rect x="14.5" y="3" width="4.5" height="3.5" rx=".8" fill="currentColor" opacity=".35" /><rect x="3.5" y="10" width="15" height="3" rx="1.5" stroke="currentColor" /></>}
    {id === 'split' && <><path d="M15.5 1v14" stroke="currentColor" opacity=".45" /><path d="M17.5 4h2M17.5 6.5h2M17.5 9h2" stroke="currentColor" strokeLinecap="round" opacity=".6" /><rect x="3" y="10" width="10.5" height="3" rx="1.5" stroke="currentColor" /></>}
    {id === 'focus' && <><path d="M8 4.5h6" stroke="currentColor" strokeLinecap="round" /><rect x="4.5" y="6.5" width="13" height="3" rx="1.5" stroke="currentColor" /><path d="M6 12h2.5M9.75 12h2.5M13.5 12h2.5" stroke="currentColor" strokeLinecap="round" opacity=".5" /></>}
    {id === 'brief' && <><rect x="3" y="2.5" width="16" height="4" rx="1" fill="currentColor" opacity=".35" /><path d="M3.5 8.5h4M9 8.5h4M14.5 8.5h4" stroke="currentColor" strokeLinecap="round" opacity=".6" /><rect x="3" y="10.5" width="16" height="3" rx="1" stroke="currentColor" /></>}
    {id === 'dock' && <><path d="M14 1v14" stroke="currentColor" opacity=".45" /><rect x="3" y="3" width="4" height="4" rx=".8" fill="currentColor" opacity=".35" /><rect x="8" y="3" width="4" height="4" rx=".8" fill="currentColor" opacity=".35" /><rect x="3" y="8.5" width="4" height="4" rx=".8" fill="currentColor" opacity=".35" /><rect x="8" y="8.5" width="4" height="4" rx=".8" fill="currentColor" opacity=".35" /><rect x="15.5" y="11" width="4.5" height="2" rx="1" stroke="currentColor" /></>}
  </svg>
)
/** Tiny wireframe of each BD layout. */
const BdGlyph = ({ id }) => (
  <svg width="22" height="16" viewBox="0 0 22 16" fill="none" style={{ flex: 'none' }} aria-hidden>
    <rect x=".5" y=".5" width="21" height="15" rx="3" stroke="currentColor" opacity=".45" />
    {id === 'sources' && <><path d="M6.5 1v14" stroke="currentColor" opacity=".45" /><path d="M2.5 4h2M2.5 6.5h2M2.5 9h2M2.5 11.5h2" stroke="currentColor" strokeLinecap="round" opacity=".6" /><path d="M9 5h9M9 8h9M9 11h6" stroke="currentColor" strokeLinecap="round" /></>}
    {id === 'prospect' && <><rect x="3" y="3" width="16" height="2.5" rx="1.2" fill="currentColor" opacity=".35" /><path d="M3.5 8h3M8 8h3M12.5 8h3" stroke="currentColor" strokeLinecap="round" /><path d="M3.5 11.5h15" stroke="currentColor" strokeLinecap="round" opacity=".5" /></>}
    {id === 'accounts' && <><path d="M9 1v14" stroke="currentColor" opacity=".45" /><path d="M3 4h4M3 6.5h4M3 9h4M3 11.5h3" stroke="currentColor" strokeLinecap="round" opacity=".6" /><rect x="11" y="3" width="8" height="2.5" rx="1" fill="currentColor" opacity=".35" /><path d="M11.5 8.5h7M11.5 11h5" stroke="currentColor" strokeLinecap="round" /></>}
    {id === 'stream' && <><rect x="6" y="2.5" width="10" height="3" rx="1" stroke="currentColor" /><rect x="6" y="7" width="10" height="3" rx="1" stroke="currentColor" /><rect x="6" y="11.5" width="10" height="2" rx="1" fill="currentColor" opacity=".35" /></>}
  </svg>
)
const read = (k, d) => { try { return localStorage.getItem(k) || d } catch { return d } }

/** One-time look reset: bump LOOK_RESET to put every browser back on the default theme once.
    Clears light/dark, style, experience, Pop tune and the appearance prefs; work data and layout choices stay. */
const LOOK_RESET = '1'
try {
  if (localStorage.getItem('wldd-look-reset') !== LOOK_RESET) {
    ;['wldd-theme', 'wldd-style', 'wldd-exp', 'wldd-pop'].forEach((k) => localStorage.removeItem(k))
    const p = JSON.parse(localStorage.getItem('wldd-prefs') || '{}')
    ;['font', 'accent', 'density', 'motion', 'noirHl', 'noirCanvas', 'noirGrid'].forEach((k) => delete p[k])
    localStorage.setItem('wldd-prefs', JSON.stringify(p))
    localStorage.setItem('wldd-look-reset', LOOK_RESET)
  }
} catch {}

/** One-time sidebar default: bump SIDEBAR_DEFAULT to move every browser onto PREF_DEFAULTS.sidebar once.
    After that, whatever someone picks in Settings sticks. */
const SIDEBAR_DEFAULT = 'tree-1'
try {
  if (localStorage.getItem('wldd-sidebar-default') !== SIDEBAR_DEFAULT) {
    const p = JSON.parse(localStorage.getItem('wldd-prefs') || '{}')
    p.sidebar = 'tree'
    localStorage.setItem('wldd-prefs', JSON.stringify(p))
    localStorage.setItem('wldd-sidebar-default', SIDEBAR_DEFAULT)
  }
} catch {}

const ROLE_KEY = 'wldd-role'
/** Black or white text, whichever reads better on a hex background. */
const readableOn = (hex) => {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16)
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#141414' : '#ffffff'
}
const PREF_DEFAULTS = { font: 'style', accent: null, density: 'comfortable', motion: 'full', sidebar: 'tree', home: 'stack', peek: 'overlay', assistant: 'off', ask: 'room', bd: 'prospect', bdFilters: 'bar', bdFilterSide: 'left', todoHome: 'strip', tour: 'off', ...NOIR_DEFAULTS, viewAs: 'admin', collapsed: false, startRole: 'last', confirmApprove: false, numbers: 'indian', date: 'dmy', week: 'mon', tz: 'Asia/Kolkata' }

/** The persona being previewed (Settings › View as). Shell sets it every render, before any child reads it. */
let VIEW = PERSONAS[0]
/** BD layout (Settings › Preferences › BD layout). Shell sets it every render, like VIEW. */
let BDL = 'prospect'
/** Workspaces the current persona can open, in ⌥1–3 order. */
const seen = () => ROLES.filter((r) => VIEW.roles.includes(r.id))

/** BD on phones: a thumb-reachable tab bar. The layout's home, Discover, Pipeline and one more; More opens the full menu. */
function BdTabBar({ path, openNav }) {
  const s = useStore()
  const nav = useNav('bd', s)
  const pick = ['/bd/discover', '/bd/pipeline', BDL === 'sources' ? '/bd/inbound' : '/bd/accounts']
  const items = [nav[0], ...pick.map((to) => nav.find((n) => n.to === to)).filter(Boolean)]
  const at = (to) => path === to || path.startsWith(to + '/')
  return (
    <nav className="bd-tabbar" aria-label="BD">
      {items.map((x) => {
        const I = x.icon
        const on = at(x.to)
        return (
          <a key={x.to} href={'#' + x.to} className={'bd-tab' + (on ? ' on' : '')} aria-current={on ? 'page' : undefined}>
            <span className="bd-tab-i"><I size={20} />{x.n > 0 && <span className="bd-tab-n num">{x.n > 99 ? '99+' : x.n}</span>}</span>
            <span className="bd-tab-l">{x.label}</span>
          </a>
        )
      })}
      <button className="bd-tab" onClick={openNav} aria-label="More"><span className="bd-tab-i"><MoreHorizontal size={20} /></span><span className="bd-tab-l">More</span></button>
    </nav>
  )
}

/** Case Library and the knowledge base are one place in BD: a switch in the page header. */
function KbSwitch({ at }) {
  return <Seg value={at} onChange={(v) => go('/bd/' + v)} options={[{ value: 'kb', label: 'Clients' }, { value: 'cases', label: 'Cases' }]} />
}

function useNav(role, s) {
  return navFor(role, s).filter((n) => !VIEW.hide?.includes(n.to))
}
/** To-do is global, beside Home, so it is not one of a workspace's pages. */
function navFor(role, s) {
  const inLead = s.invoices.filter((x) => x.stage === 'lead').length
  const inFin = s.invoices.filter((x) => x.stage === 'finance').length
  const sched = s.invoices.filter((x) => x.stage === 'scheduled').length
  return {
    pod: [
      { to: '/home', label: 'Inbox', icon: Inbox },
      { to: '/pod/campaigns', label: 'Campaigns', icon: Megaphone },
      { to: '/pod/approvals', label: 'Approvals', icon: CheckCheck, n: inLead },
      { to: '/pod/kb', label: 'Knowledge base', icon: BookOpen },
    ],
    finance: [
      { to: '/home', label: 'Inbox', icon: Inbox },
      { to: '/finance/campaigns', label: 'Campaigns', icon: LayoutGrid },
      { to: '/finance/invoices', label: 'Invoices', icon: Receipt, n: inFin },
      { to: '/finance/payments', label: 'Payments', icon: Banknote, n: sched },
      { to: '/finance/requests', label: 'Requests', icon: FileSignature, n: s.requests.length },
      { to: '/finance/vendors', label: 'Vendors', icon: Store },
    ],
    bd: BDL !== 'sources' ? bdNav(BDL, s) : [
      { to: '/bd/feed', label: 'Feed', icon: Radar, n: s.sales.signals.filter((x) => x.status === 'new').length },
      { to: '/bd/discover', label: 'Discover', icon: Compass },
      { to: '/bd/inbound', label: 'Inbound', icon: MailOpen, n: s.sales.inbound.filter((x) => x.status === 'open' && !x.owner).length },
      { to: '/bd/accounts', label: 'Accounts', icon: Building2 },
      { to: '/bd/contacts', label: 'Contacts', icon: BookUser },
      { to: '/bd/pipeline', label: 'Pipeline', icon: Kanban },
      { to: '/bd/kb', label: 'Knowledge base', icon: BookOpen },
    ],
  }[role]
}

/** The other BD layouts share Accounts, Pipeline, Case Library and the knowledge base. */
function bdNav(l, s) {
  const first = {
    prospect: { to: '/bd/prospect', label: 'Prospecting', icon: Filter, n: s.sales.signals.filter((x) => x.status === 'new').length },
    accounts: { to: '/bd/companies', label: 'Companies', icon: Flame },
    stream: { to: '/bd/stream', label: 'Stream', icon: Rows3, n: s.sales.inbound.filter((x) => x.status === 'open' && !x.owner).length },
  }[l]
  return [
    first,
    { to: '/bd/accounts', label: 'Accounts', icon: Building2 },
    { to: '/bd/pipeline', label: 'Pipeline', icon: Kanban },
    { to: '/bd/kb', label: 'Knowledge base', icon: BookOpen },
  ]
}

export default function DmsApp({ path }) {
  return <StoreProvider><Shell path={path} /></StoreProvider>
}

function Shell({ path }) {
  // mode = what the person picked (light · dark · system); theme = what's applied
  const [mode, setMode] = useState(() => { const v = read('wldd-theme', 'light'); return ['light', 'dark', 'system'].includes(v) ? v : 'light' })
  const [sysDark, setSysDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false)
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!m) return
    const on = (e) => setSysDark(e.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  const theme = mode === 'system' ? (sysDark ? 'dark' : 'light') : mode
  const setTheme = (t) => setMode(typeof t === 'function' ? t(theme) : t)
  const [prefs, setPrefsRaw] = useState(() => { try { const p = { ...PREF_DEFAULTS, ...JSON.parse(read('wldd-prefs', '{}')) }; return p } catch { return PREF_DEFAULTS } })
  const setPrefs = (p) => { setPrefsRaw(p); try { localStorage.setItem('wldd-prefs', JSON.stringify(p)) } catch {} }
  VIEW = personaOf(prefs.viewAs); setView(VIEW)
  BDL = 'prospect'; setBdLayout(BDL); setBdFilters(prefs.bdFilters); setBdFilterSide(prefs.bdFilterSide)
  useEffect(() => setTourOn(prefs.tour === 'on'), [prefs.tour])
  // The in-page "side panel / bar" switch writes the same preference as Settings.
  useEffect(() => { const on = (e) => setPrefsRaw((p) => { const n = { ...p, ...(e.detail.mode && { bdFilters: e.detail.mode }), ...(e.detail.side && { bdFilterSide: e.detail.side }) }; try { localStorage.setItem('wldd-prefs', JSON.stringify(n)) } catch {} return n }); window.addEventListener('bd:filters', on); return () => window.removeEventListener('bd:filters', on) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Ask placement: the store follows the preference; Ask's own Placement menu writes it back here.
  useEffect(() => { askSet({ mode: prefs.ask || 'room' }) }, [prefs.ask])
  useEffect(() => { const on = (e) => setPrefsRaw((p) => { const n = { ...p, ask: e.detail }; try { localStorage.setItem('wldd-prefs', JSON.stringify(n)) } catch {} return n }); window.addEventListener('ask:mode', on); return () => window.removeEventListener('ask:mode', on) }, [])
  const [role, setRole] = useState(() => {
    const m = path.split('/').filter(Boolean)[0]
    if (['pod', 'finance', 'bd'].includes(m)) return m // deep link decides — no switch animation on load
    if (prefs.startRole !== 'last') return prefs.startRole
    try { return localStorage.getItem(ROLE_KEY) || 'pod' } catch { return 'pod' }
  })
  const [cmd, setCmd] = useState(false)
  const [navOpen, setNavOpen] = useState(false) // phone drawer
  const qs = new URLSearchParams(location.search)
  const [style, setStyle] = useState(() => { const v = qs.get('style') || read('wldd-style', 'paper'); return swatch[v] ? v : 'paper' })
  const [exp, setExp] = useState(() => { const v = qs.get('exp') || read('wldd-exp', 'velin'); return EXPERIENCES.some((x) => x.id === v) ? v : 'velin' })
  const [tune, setTuneRaw] = useState(() => {
    let saved = {}
    try { saved = JSON.parse(read('wldd-pop', '{}')) } catch {}
    // Saves from before v2 held the font and corners presets used to force; they weren't choices.
    if (saved.v !== 2) { delete saved.font; delete saved.corner }
    const fromUrl = Object.fromEntries(TUNE_AXES.map((a) => [a.id, qs.get(a.id)]).filter(([, v]) => v))
    return normTune({ ...saved, ...fromUrl })
  })
  // Picking a colour tone switches to Pop; changing type or corners never changes the style.
  const setTune = (t, toPop = true) => { setTuneRaw(normTune(t)); if (toPop) setStyle('pop') }
  useVariantRoot('app', style === 'noir' ? 'dark' : theme) // Noir is dark-only, like Kajal
  useEffect(() => { applyNoir(prefs) }, [prefs.noirHl, prefs.noirCanvas, prefs.noirGrid]) // eslint-disable-line
  useEffect(() => () => clearNoir(), [])
  // Right-hand dock: a record (Preferences › Record peek › Docked) or the assistant. One slot.
  const [dock, setDock] = useState(null)
  const chat = useAssistant()
  useEffect(() => {
    applyTune(tune)
    try { localStorage.setItem('wldd-pop', JSON.stringify({ ...tune, v: 2 })) } catch {}
  }, [tune])
  useEffect(() => () => clearTune(), [])
  baseFmt.intl = prefs.numbers === 'intl' // read at render by fmt.inr
  useEffect(() => {
    const d = document.documentElement.dataset
    d.density = prefs.density; d.motion = prefs.motion
    return () => { delete d.density; delete d.motion }
  }, [prefs.density, prefs.motion])
  // Font override + custom accent. Inline custom properties outrank every style/tone block.
  useEffect(() => {
    const r = document.documentElement
    if (prefs.font && prefs.font !== 'style') r.dataset.font = prefs.font; else delete r.dataset.font
    const props = ['--ink', '--ink-fg', '--cta', '--cta-fg', '--cta-lip', '--hl']
    if (prefs.accent) {
      const fg = readableOn(prefs.accent)
      r.style.setProperty('--ink', prefs.accent); r.style.setProperty('--ink-fg', fg)
      r.style.setProperty('--cta', prefs.accent); r.style.setProperty('--cta-fg', fg); r.style.setProperty('--hl', prefs.accent)
      r.style.setProperty('--cta-lip', `color-mix(in oklab, ${prefs.accent} 72%, #000)`)
    } else props.forEach((p) => r.style.removeProperty(p))
    return () => { delete r.dataset.font; props.forEach((p) => r.style.removeProperty(p)) }
  }, [prefs.font, prefs.accent])
  useEffect(() => {
    document.documentElement.dataset.style = style
    document.documentElement.dataset.exp = shellOf(exp)
    document.documentElement.dataset.shell = exp
    try { localStorage.setItem('wldd-theme', mode); localStorage.setItem(ROLE_KEY, role); localStorage.setItem('wldd-style', style); localStorage.setItem('wldd-exp', exp) } catch {}
  }, [mode, role, style, exp])
  useEffect(() => () => { delete document.documentElement.dataset.style; delete document.documentElement.dataset.exp; delete document.documentElement.dataset.shell }, [])
  /** Noir desk preset: every piece on at once, or every piece back to today's defaults (Velin · Khadi · Tree · Stack).
      It also flips the campaign view to Table (the grid the docked peek is made for) and puts the old layout back after. */
  const setDesk = (on) => {
    setPrefs({ ...prefs, ...(on ? DESK_ON : DESK_OFF), ...(on && { accent: null, collapsed: false }) })
    setStyle(on ? 'noir' : 'paper'); setExp('velin')
    if (!on) setDock(null)
    try {
      const k = 'wldd-display-linear', snap = 'wldd-desk-layout'
      const d = JSON.parse(localStorage.getItem(k) || '{}')
      if (on && localStorage.getItem(snap) === null) { localStorage.setItem(snap, d.layout || ''); d.layout = 'table' }
      if (!on && localStorage.getItem(snap) !== null) { d.layout = localStorage.getItem(snap) || undefined; localStorage.removeItem(snap) }
      localStorage.setItem(k, JSON.stringify(d))
    } catch {}
    toastDesk(on)
  }
  /** One button back to the shipped look: Dark · Khadi · Velin · Stack home, every desk piece and tuner at its default.
      Region (numbers, dates, time zone) and View as are not part of the look, so they stay. */
  const resetLook = () => {
    const keep = Object.fromEntries(['numbers', 'date', 'week', 'tz', 'viewAs', 'startRole', 'confirmApprove'].map((k) => [k, prefs[k]]))
    setPrefs({ ...PREF_DEFAULTS, ...keep })
    setMode('dark'); setStyle('paper'); setExp('velin'); setTuneRaw(normTune({})); setDock(null)
    try { const k = 'wldd-display-linear', snap = 'wldd-desk-layout'; if (localStorage.getItem(snap) !== null) { const d = JSON.parse(localStorage.getItem(k) || '{}'); d.layout = localStorage.getItem(snap) || undefined; localStorage.removeItem(snap); localStorage.setItem(k, JSON.stringify(d)) } } catch {}
    toast('Back to default')
  }
  const look = { resetLook, persona: VIEW, exp, setExp, style, setStyle, theme, setTheme, mode, setMode, tune, setTune, prefs, setPrefs, styles: STYLES, exps: EXPERIENCES, setDesk }

  const parts = path.split('/').filter(Boolean) // e.g. ['pod','campaigns','c1','plan']
  const mod = parts[0] || 'home'
  // URL module wins over stored role, so deep links land in the right workspace.
  useEffect(() => { if (['pod', 'finance', 'bd'].includes(mod) && mod !== role && VIEW.roles.includes(mod)) setRole(mod) }, [mod]) // eslint-disable-line
  // View as: keep the person inside what their role can open.
  useEffect(() => {
    if (!VIEW.roles.includes(role)) setRole(VIEW.roles[0])
    const blocked = (['pod', 'finance', 'bd'].includes(mod) && !VIEW.roles.includes(mod)) || VIEW.hide?.some((h) => path.startsWith(h))
      || (mod === 'settings' && VIEW.id !== 'admin' && SETTINGS_SECTIONS[1].items.some((x) => x.id === parts[1]))
    if (blocked) go(mod === 'settings' ? '/settings/preferences' : '/home')
  }, [prefs.viewAs, path]) // eslint-disable-line

  // Keyboard: ⌘K, C = new campaign (Pod), ⌥1–3 switch role. Capture so pages never see them.
  useEffect(() => {
    const on = (e) => {
      const t = e.target
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd((o) => !o); return }
      if ((e.metaKey || e.ctrlKey) && e.key === ',') { e.preventDefault(); go('/settings'); return }
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'j' && prefs.assistant === 'docked') { e.preventDefault(); setDock((d) => (d?.kind === 'assistant' ? null : { kind: 'assistant' })); return }
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'j' && prefs.assistant !== 'docked' && mod !== 'hub') { e.preventDefault(); askToggle(); return }
      // ⌘B / Ctrl+B collapses the sidebar (list ⇄ board moved to ⇧⌘B). It morphs like the mouse toggles (Linear does the same).
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b' && exp !== 'vercel') { e.preventDefault(); markSidebarMorph(); setPrefs({ ...prefs, collapsed: !prefs.collapsed }); return }
      if (typing || e.metaKey || e.ctrlKey) return
      if (e.altKey && e.key === '0') { e.preventDefault(); go('/hub'); return }
      if (e.altKey && /^[1-3]$/.test(e.key)) { e.preventDefault(); const t = seen()[+e.key - 1]; if (t) switchRole(t.id); return }
      if (e.altKey && e.code === 'KeyH') { e.preventDefault(); const i = HOME_LAYOUTS.findIndex((x) => x.value === prefs.home); setPrefs({ ...prefs, home: HOME_LAYOUTS[(i + 1) % HOME_LAYOUTS.length].value }); go('/hub'); return }
      if (e.altKey && e.code === 'KeyA') { e.preventDefault(); const i = ASK_MODES.findIndex((x) => x.value === (prefs.ask || 'room')); const n = ASK_MODES[(i + 1) % ASK_MODES.length]; setPrefs({ ...prefs, ask: n.value }); toast('Agent · ' + n.label, { description: n.tip }); return }
      if (e.altKey && e.code === 'KeyE') { e.preventDefault(); setExp((s) => EXPERIENCES[(EXPERIENCES.findIndex((x) => x.id === s) + 1) % EXPERIENCES.length].id); return }
      if (e.altKey && e.code === 'KeyS') { e.preventDefault(); setStyle((s) => STYLES[(STYLES.findIndex((x) => x.id === s) + 1) % STYLES.length].id); return }
      if (e.altKey && e.code === 'KeyP') { e.preventDefault(); const i = PRESETS.findIndex((p) => p.id === presetOf(tune)?.id); setTune({ ...tune, ...PRESETS[style === 'pop' ? (i + 1) % PRESETS.length : Math.max(i, 0)].v }); return }
      if (e.key === 'f' && exp === 'vercel' && !e.altKey) { e.preventDefault(); setCmd(true); return }
      if (e.key === 'c' && role === 'pod' && !e.altKey) { e.preventDefault(); openNewCampaign('key') }
      if (e.key.toLowerCase() === 't' && !e.altKey && !e.shiftKey && !t?.isContentEditable && !document.querySelector('.cmdk, [role=dialog]')) { e.preventDefault(); openTodoAdd() }
    }
    window.addEventListener('keydown', on, true)
    return () => window.removeEventListener('keydown', on, true)
  }) // re-bind each render; cheap and keeps role fresh

  // Sidebar collapse/expand morph (mouse and ⌘B). The new sidebar mounts at its final width so nothing
  // inside it reflows; the page panel slides from where its left edge was via a margin on the sidebar, and the new
  // content fades up underneath. Measured from the panel's live edge, so a toggle mid-flight continues from there.
  useLayoutEffect(() => {
    const from = sbFrom; sbFrom = null
    if (from == null || reducedMotion(prefs.motion)) return
    const shell = document.querySelector('.d'), main = shell?.querySelector(':scope > .d-main')
    if (!main) return
    const delta = from - main.getBoundingClientRect().left
    if (Math.abs(delta) < 1) return
    const side = shell.querySelector(':scope > .d-side')
    const opts = { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' }
    shell.classList.add('sb-anim')
    const el = side || main, prop = side ? 'marginRight' : 'marginLeft'
    const base = parseFloat(getComputedStyle(el)[prop]) || 0
    const a = el.animate([{ [prop]: base + delta + 'px' }, { [prop]: base + 'px' }], opts)
    side?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' })
    a.finished.catch(() => {}).finally(() => shell.classList.remove('sb-anim'))
    return () => a.cancel()
  }, [prefs.collapsed])
  useEffect(() => { setNavOpen(false) }, [path])
  // A docked record belongs to the page it was opened from; the assistant stays.
  useEffect(() => { setDock((d) => (d?.kind === 'record' ? null : d)) }, [mod, parts[1], parts[2]]) // eslint-disable-line
  useEffect(() => {
    setDock((d) => (d?.kind === 'record' && prefs.peek !== 'docked') || (d?.kind === 'assistant' && prefs.assistant !== 'docked') ? null : d)
  }, [prefs.peek, prefs.assistant])
  useEffect(() => {
    if (!navOpen) return
    const k = (e) => { if (e.key === 'Escape') setNavOpen(false) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [navOpen])
  // Phones: split views stack list over detail, so picking a row brings its detail into view.
  useEffect(() => {
    const on = (e) => {
      if (window.innerWidth > 760 || !e.target.closest?.('.split-l .li')) return
      setTimeout(() => document.querySelector('.split-r')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    }
    document.addEventListener('click', on)
    return () => document.removeEventListener('click', on)
  }, [])
  const scrim = <div className={'m-scrim' + (navOpen ? ' on' : '')} onClick={() => setNavOpen(false)} aria-hidden />

  const switchRole = (r) => {
    const home = r === 'bd' ? BD_HOME[BDL] : '/home'
    // Already this workspace: from Home or Settings, the click still takes you in; inside it, nothing changes.
    if (r === role) { if (mod !== r && mod !== 'home') go(home); return }
    setRole(r); go(home)
  }
  // BD has no Inbox: its home is the layout's first page (the Daily Feed in Sources).
  useEffect(() => { if (mod === 'home' && role === 'bd') location.replace('#' + BD_HOME[BDL]) }, [mod, role])
  // A page another BD layout owns lands on this layout's home, so the sidebar always shows where you are.
  useEffect(() => { if (mod === 'bd' && parts[1] && !BD_PAGES[BDL].includes(parts[1])) location.replace('#' + BD_HOME[BDL]) }, [mod, parts[1], BDL]) // eslint-disable-line

  let page = null
  if (mod === 'hub') page = <Hub layout={prefs.home} todos={prefs.todoHome} />
  else if (mod === 'todo') page = <TodoPage />
  else if (mod === 'home') page = <Home role={role} />
  else if (mod === 'pod') {
    if (parts[1] === 'campaigns' && parts[2]) page = <CampaignPage id={parts[2]} tab={parts[3] || 'overview'} />
    else if (parts[1] === 'approvals') page = <PodApprovals />
    else if (parts[1] === 'kb') page = <Knowledge base="/pod/kb" id={parts[2]} />
    else page = <CampaignList />
  } else if (mod === 'finance') {
    page = { invoices: <FinInvoices />, payments: <Payments />, requests: <Requests />, vendors: <Vendors /> }[parts[1]] || <FinCampaigns open={parts[2]} />
  } else if (mod === 'settings') {
    page = <Settings section={parts[1]} look={look} />
  } else if (mod === 'bd') {
    // The old Dashboard/Outreach/Proposals pages fold into the Pipeline.
    if (parts[1] === 'pipeline' && parts[2]) page = <DealPage id={parts[2]} tab={parts[3]} />
    else if (BDL !== 'sources' && parts[1] === 'discover') page = <CompanySearch id={parts[2]} />
    else if (BDL !== 'sources' && (!parts[1] || !BD_PAGES[BDL].includes(parts[1]))) page = { prospect: <Prospect />, accounts: <CompaniesFirst />, stream: <Stream /> }[BDL]
    else page = { prospect: <Prospect />, companies: <CompaniesFirst id={parts[2]} />, stream: <Stream />, feed: <Feed />, discover: <Discover id={parts[2]} />, inbound: <SalesInbound />, accounts: <Accounts id={parts[2]} />, contacts: <Contacts />, pipeline: <Pipeline />, cases: <Cases id={parts[2]} lead={<KbSwitch at="cases" />} />, dashboard: <Pipeline />, outreach: <Pipeline />, proposals: <Pipeline />, kb: <Knowledge base="/bd/kb" id={parts[2]} lead={<KbSwitch at="kb" />} /> }[parts[1]] || <Feed />
  }

  const cmdk = <><AppCommand open={cmd} setOpen={setCmd} role={role} switchRole={switchRole} look={look} toggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))} /><AskSheet />{VIEW.roles.includes('bd') && <AddLeadSheet />}<TodoHost path={path} /><ShortcutsPanel /></>
  const scroll = <MotionConfig reducedMotion={prefs.motion === 'reduced' ? 'always' : 'user'}><div className="d-scroll" key={mod === 'settings' ? 'settings' : mod + '/' + (parts[1] || '') + '/' + (mod === 'bd' && ['discover', 'accounts', 'cases', 'companies'].includes(parts[1]) ? '' : parts[2] || '')}>{page}</div></MotionConfig>
  // Docking is opt-in: without it the page tree is exactly what it was.
  const reduced = prefs.motion === 'reduced' || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  // Every page but Home (which has its own chat): Ask sits in the layout in whichever placement is on (Settings › Preferences › Ask placement).
  // Home stays wrapped but off, so leaving a page with Ask open still unfolds the sidebar.
  const asked = <AskFrame home={mod === 'hub'} prefs={prefs} mod={mod} inline={mod === 'bd' && (!parts[1] || parts[1] === 'prospect')} fold={(p) => { if ('collapsed' in p) markSidebarMorph(); setPrefs({ ...prefs, ...p }) }}>{scroll}</AskFrame>
  const body = prefs.peek === 'docked' || prefs.assistant === 'docked'
    ? <div className={'nd-body' + (dock ? ' has-dock' : '')}>{asked}<DockPanel dock={dock} setDock={setDock} chat={chat} reduced={reduced} /></div>
    : asked
  const dockCtx = { dock, setDock, peek: prefs.peek, assistant: prefs.assistant }

  if (exp === 'vercel') {
    return (
      <DockCtx.Provider value={dockCtx}><ExpCtx.Provider value={exp}>
        <div className="d vx">
          <VxSidebar role={role} switchRole={switchRole} path={path} setCmd={setCmd} look={look} open={navOpen} />
          {scrim}
          <main className="vx-main">
            <VxBar parts={parts} role={role} openNav={() => setNavOpen(true)} look={look} />
            {body}
          </main>
          {cmdk}
        </div>
      </ExpCtx.Provider></DockCtx.Provider>
    )
  }
  return (
    <DockCtx.Provider value={dockCtx}><ExpCtx.Provider value={shellOf(exp)}>
      <div className={'d' + (prefs.collapsed && prefs.sidebar === 'icons' ? ' no-side' : '') + (prefs.sideW ? ' sized' : '')} style={prefs.sideW ? { '--side-w': prefs.sideW + 'px' } : undefined}>
        <Sidebar role={role} switchRole={switchRole} path={path} look={look} open={navOpen} />
        {!(prefs.collapsed && prefs.sidebar === 'icons') && <SideEdge look={look} />}
        {scrim}
        <main className={'d-main' + (mod === 'bd' ? ' has-tabbar' : '')}>
          <TopBar parts={parts} role={role} setCmd={setCmd} openNav={() => setNavOpen(true)} look={look} />
          {body}
          {(mod === 'bd') && <BdTabBar path={path} openNav={() => setNavOpen(true)} />}
        </main>
        {cmdk}
      </div>
    </ExpCtx.Provider></DockCtx.Provider>
  )
}

/** Top-bar pill that opens the assistant dock. Only there when Preferences › Assistant is Docked. */
function AskPill() {
  const dk = useDock()
  if (dk.assistant !== 'docked') return null
  const on = dk.dock?.kind === 'assistant'
  return (
    <Tip label="Ask WLDD" kbd={MOD + 'J'}>
      <button className={'b sm nd-ask' + (on ? ' on' : '')} aria-pressed={on} onClick={() => dk.setDock(on ? null : { kind: 'assistant' })} aria-label="Ask WLDD">
        <MessageCircle size={14} /><span className="m-hide">Ask WLDD</span>
      </button>
    </Tip>
  )
}

/* ───────── Vercel: flat sidebar (scope · Find · nav) + header bar ───────── */
function VxSidebar({ role, switchRole, path, setCmd, look, open }) {
  const s = useStore()
  const todoDue = dueMine(s.todo.items).length
  const nav = useNav(role, s)
  const r = ROLES.find((x) => x.id === role)
  const pinned = s.campaigns.filter((c) => c.pinned)
  const active = (to) => path === to || (to !== '/home' && (path.startsWith(to) || (to === '/bd/kb' && path.startsWith('/bd/cases')))) || (to === '/home' && (path === '/' || path === ''))
  return (
    <aside className={'vx-side' + (open ? ' open' : '')}>
      <Popover align="left" width={232} trigger={({ toggle }) => (
        <button className="vx-scope" onClick={toggle}>
          <Mark />
          <span className="vx-badge"><RoleIcon role={r.id} size={16} /><TextMorph>{r.label}</TextMorph></span>
          <ChevronsUpDown size={14} className="mute" style={{ marginLeft: 'auto' }} />
        </button>
      )}>
        {(close) => seen().map((x, i) => (
          <button key={x.id} onClick={() => { close(); switchRole(x.id) }}>
            <RoleIcon role={x.id} size={22} /> {x.label}
            <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>{x.id === role && <Check size={14} />}<kbd className="k">{ALT}{i + 1}</kbd></span>
          </button>
        ))}
      </Popover>
      <button className="vx-find" onClick={() => setCmd(true)}><Search size={15} /><span>Find</span><kbd className="k">F</kbd></button>
      <nav className="vx-nav">
        <a href="#/hub" className={'vx-item' + (onHub(path) ? ' on' : '')}><House size={16} strokeWidth={1.75} />Home</a>
        <a href="#/todo" className={'vx-item' + (onTodo(path) ? ' on' : '')}><ListChecks size={16} strokeWidth={1.75} />To-do{todoDue > 0 && <span className="vx-n num">{todoDue}</span>}</a>
        {nav.map((n) => (
          <a key={n.to} href={'#' + n.to} className={'vx-item' + (active(n.to) ? ' on' : '')}>
            <n.icon size={16} strokeWidth={1.75} />{n.label}
            {n.n ? <span className="vx-n num">{n.n}</span> : null}
          </a>
        ))}
      </nav>
      {role === 'pod' && pinned.length > 0 && (
        <>
          <div className="vx-sec">Pinned</div>
          {pinned.map((c) => (
            <a key={c.id} href={`#/pod/campaigns/${c.id}`} className={'vx-item' + (path.includes(c.id) ? ' on' : '')}>
              <BrandLogo name={c.client} size={16} radius={4} /><span className="ell">{c.client}</span>
            </a>
          ))}
        </>
      )}
      <div className="vx-foot">
        <Avatar size={22} />
        <span className="ell grow">{VIEW.person.name}</span>
        <Tip label="Settings" kbd={MOD + ','} side="top"><a className={'b ghost icon sm' + (path.startsWith('/settings') ? ' on' : '')} href="#/settings" aria-label="Settings"><Gear size={15} /></a></Tip>
        <Notifications role={role} />
      </div>
    </aside>
  )
}

/** Shown while previewing another role; one click back to Admin. */
function ViewingAs({ look }) {
  if (look.persona.id === 'admin') return null
  return (
    <Tip label={'Viewing as ' + look.persona.person.name + ' · back to Admin'}>
      <button className="b sm vw-chip" onClick={() => look.setPrefs({ ...look.prefs, viewAs: 'admin' })}><Eye size={13} /><span className="m-hide">{look.persona.label}</span><X size={12} className="mute" /></button>
    </Tip>
  )
}

function VxBar({ parts, role, openNav, look }) {
  const meta = usePageMeta(parts, role)
  return (
    <header className="vx-bar">
      <div className="vx-bar-l"><button className="b ghost icon m-menu" onClick={openNav} aria-label="Menu"><MenuIcon size={18} /></button>{meta.detail && <a href={'#' + meta.to} className="vx-back">← {meta.title}</a>}</div>
      <div className="vx-bar-c ell">{meta.detail ? <span className={meta.plain ? '' : 'mono'}>{meta.detail}</span> : <>{meta.title}{meta.count != null && <span className="mute num" style={{ fontWeight: 400, marginLeft: 8 }}>{meta.count}</span>}</>}</div>
      <div className="vx-bar-r">
        <ViewingAs look={look} />
        <AskPill />
        {parts[0] !== 'hub' && <AskButton />}
        <TodoButton path={'/' + parts.join('/')} />
        {role === 'pod' && parts[0] !== 'hub' && <button className="vx-create" onClick={() => openNewCampaign()}><Plus size={15} /><span className="m-hide">Create New</span></button>}
      </div>
    </header>
  )
}

/* ───────── Notifications ───────── */
function Notifications({ role }) {
  return role === 'bd' ? <SalesBell /> : <TeamBell />
}
function TeamBell() {
  const [unread, setUnread] = useState(3)
  return (
    <Popover width={320} trigger={({ toggle }) => (
      <Tip label="Notifications"><button className="b ghost icon" onClick={() => { toggle(); setUnread(0) }} aria-label="Notifications" style={{ position: 'relative' }}>
        <Bell size={16} />
        <AnimatePresence>{unread > 0 && <motion.i initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.15 }} style={{ position: 'absolute', top: 7, right: 8, width: 7, height: 7, borderRadius: 9, background: 'var(--pink)', boxShadow: '0 0 0 2px var(--surface)' }} />}</AnimatePresence>
      </button></Tip>
    )}>
      {(close) => (
        <div style={{ padding: 4 }}>
          <TodoBellRows close={close} />
          {[[team[1], 'shared a report', 'Netflix India × Diwali Drop', '12m'], [team[6], 'flagged GST mismatch', 'INV/26-27/0515', '1h'], [team[3], 'mentioned you', 'District × S5 Launch', '3h'], [team[8], 'converted a proposal', 'Licious', '1d']].map(([u, t, c, a], i) => (
            <div key={i} className="row" style={{ alignItems: 'flex-start', gap: 10, padding: '8px 8px' }}>
              <span className="av" style={{ width: 22, height: 22, fontSize: 9, background: `oklch(0.52 0.12 ${u.hue})` }}>{u.name.split(' ').map((p) => p[0]).join('')}</span>
              <div className="grow"><div><b style={{ fontWeight: 600 }}>{u.short}</b> <span className="fg2">{t}</span></div><div className="mute xs ell">{c}</div></div>
              <span className="mute xs">{a}</span>
            </div>
          ))}
        </div>
      )}
    </Popover>
  )
}

/* ───────── Sidebar ─────────
   Four shapes, picked in Settings › Preferences (prefs.sidebar). Same nav data, same footer controls.
   panel   — logo, workspace switcher, pages
   rail    — workspace rail on the left, the workspace's pages beside it
   icons   — 56px column, labels in tooltips (full labels again in the phone drawer)
   stack   — every workspace in one list; the current one open, the others show their pending total
   tree    — icon rows with chevrons; the open workspace's pages on a guide line, a spring pill between them (default)
   Navigation itself never animates: the active item is an instant fill. */
/** Mouse toggles morph: remember where the page panel's left edge is, the shell animates from there after the swap. */
let sbFrom = null
const reducedMotion = (m) => m === 'reduced' || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
const markSidebarMorph = () => { const m = document.querySelector('.d > .d-main'); sbFrom = m ? m.getBoundingClientRect().left : null }
function CollapseBtn({ look, side }) {
  const c = look.prefs.collapsed
  return (
    <Tip label={c ? 'Expand sidebar' : 'Collapse sidebar'} kbd={MOD + 'B'} side={side}>
      <button className="b ghost icon sm sb-col" onClick={() => { markSidebarMorph(); look.setPrefs({ ...look.prefs, collapsed: !c }) }} aria-label={c ? 'Expand sidebar' : 'Collapse sidebar'}>
        {c ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
      </button>
    </Tip>
  )
}

/** The sidebar's right edge. Hovering shows the line and a hint at the pointer.
   Click collapses or expands; drag resizes the wide shapes, and dragging far left collapses, far right expands.
   The width is committed on release; while dragging it is written straight to --side-w so nothing re-renders. */
const SIDE_MIN = 200, SIDE_MAX = 380
function SideEdge({ look }) {
  const { prefs, setPrefs } = look
  const c = prefs.collapsed
  const sizable = !c && prefs.sidebar !== 'icons' && prefs.sidebar !== 'rail'
  const ref = useRef(null)
  const timer = useRef()
  const st = useRef(null) // { x0, w0, moved }
  const dragged = useRef(false)
  const [hint, setHint] = useState(null) // { x, y }
  const [drag, setDrag] = useState(false)
  const at = (y) => ({ x: ref.current.getBoundingClientRect().right + 6, y })
  const hide = () => { clearTimeout(timer.current); setHint(null) }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(hide, [c])

  const enter = (e) => {
    if (e.pointerType === 'touch' || st.current) return
    const y = e.clientY
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHint(at(y)), 260)
  }
  const move = (e) => {
    const s = st.current
    if (!s) { if (hint) setHint(at(e.clientY)); else if (e.pointerType !== 'touch') { clearTimeout(timer.current); const y = e.clientY; timer.current = setTimeout(() => setHint(at(y)), 260) } return }
    const dx = e.clientX - s.x0
    if (!s.moved) {
      if (Math.abs(dx) < 4) return
      s.moved = true; hide(); setDrag(true); document.documentElement.classList.add('sb-dragging')
    }
    if (s.collapsed) { if (e.clientX > 150) { end(); dragged.current = true; markSidebarMorph(); setPrefs({ ...prefs, collapsed: false }) } return }
    if (!s.sizable) return
    if (e.clientX < 96) { end(); dragged.current = true; markSidebarMorph(); setPrefs({ ...prefs, collapsed: true }); return }
    s.w = Math.round(Math.min(SIDE_MAX, Math.max(SIDE_MIN, s.w0 + dx)))
    const shell = ref.current.parentElement
    shell.classList.add('sized'); shell.style.setProperty('--side-w', s.w + 'px')
  }
  const end = () => {
    const s = st.current
    st.current = null
    setDrag(false); document.documentElement.classList.remove('sb-dragging')
    return s
  }
  const down = (e) => {
    if (e.button !== 0) return
    e.preventDefault() // no text selection or native link drag starting under the pointer
    e.currentTarget.setPointerCapture(e.pointerId)
    hide(); dragged.current = false
    st.current = { x0: e.clientX, w0: ref.current.previousElementSibling?.getBoundingClientRect().width || 236, moved: false, collapsed: c, sizable }
  }
  const up = (e) => {
    if (st.current && e.type === 'pointerup') move(e) // land exactly where the pointer was released
    const s = end()
    if (!s?.moved) return
    dragged.current = true // swallow the click that follows a drag
    if (s.w) setPrefs({ ...prefs, sideW: s.w })
  }
  const click = () => {
    if (dragged.current) { dragged.current = false; return }
    markSidebarMorph(); setPrefs({ ...prefs, collapsed: !c })
  }

  return (
    <div ref={ref} className={'sb-edge' + (sizable ? ' sizable' : '') + (drag ? ' drag' : '')}>
      <button type="button" className="sb-edge-h" aria-label={c ? 'Expand sidebar' : 'Collapse sidebar'}
        onPointerEnter={enter} onPointerMove={move} onPointerLeave={() => { if (!st.current) hide() }}
        onPointerDown={down} onMouseDown={(e) => e.preventDefault()} onPointerUp={up} onPointerCancel={up} onClick={click} />
      {hint && createPortal(
        <span className="tip tip-right sb-tip" style={{ left: hint.x, top: hint.y }}>
          {sizable && <span className="sb-tip-r"><b>Drag</b> to resize</span>}
          <span className="sb-tip-r"><b>Click</b> to {c ? 'expand' : 'collapse'}<span className="tip-k">{MOD + 'B'}</span></span>
        </span>, document.body)}
    </div>
  )
}

function ThemeToggle({ look, side }) {
  const { theme, setTheme } = look
  return (
    <Tip label={theme === 'light' ? 'Dark' : 'Light'} side={side}>
      <button className="b ghost icon sm" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label="Toggle theme">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={theme} initial={{ opacity: 0, rotate: -60, scale: 0.7 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 60, scale: 0.7 }} transition={{ duration: 0.22, ease: EASE }} style={{ display: 'grid' }}>
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          </motion.span>
        </AnimatePresence>
      </button>
    </Tip>
  )
}

function RoleMenu({ role, switchRole, close }) {
  return (
    <>
      <div className="pop-h">Switch workspace</div>
      {seen().map((x, i) => (
        <button key={x.id} onClick={() => { close(); switchRole(x.id) }}>
          <RoleIcon role={x.id} size={22} /> {x.label}
          <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
            {x.id === role && <Check size={14} />}<kbd className="k">{ALT}{i + 1}</kbd>
          </span>
        </button>
      ))}
    </>
  )
}

const initials = (n) => n.split(' ').map((p) => p[0]).join('').slice(0, 2)
const Avatar = ({ size = 24 }) => <span className="av" style={{ width: size, height: size, fontSize: size > 22 ? 10 : 9, background: `oklch(0.52 0.12 ${VIEW.person.hue})` }}>{initials(VIEW.person.name)}</span>

const SettingsBtn = ({ path, side = 'top' }) => (
  <Tip label="Settings" kbd={MOD + ','} side={side}><a className={'b ghost icon sm' + (path.startsWith('/settings') ? ' on' : '')} href="#/settings" aria-label="Settings"><Gear size={15} /></a></Tip>
)

/** Pages of one workspace. `tips` puts the label in a tooltip for the icon-only column. */
function NavItems({ nav, active, tips }) {
  return nav.map((n) => {
    const on = active(n.to)
    const a = (
      <a key={n.to} href={'#' + n.to} className={'d-item' + (on ? ' on' : '')} title={tips ? undefined : n.label} aria-label={tips ? n.label : undefined}>
        <n.icon size={16} strokeWidth={1.75} /> <span className="d-lbl">{n.label}</span>
        {n.n ? <span className="n num"><Ticker value={n.n} /></span> : null}
      </a>
    )
    return tips ? <Tip key={n.to} label={n.n ? `${n.label} · ${n.n}` : n.label} side="right">{a}</Tip> : a
  })
}

/** Companies pinned from a dossier (prospecting layouts). Same look as pinned campaigns. */
function BdPinned({ path }) {
  const s = useStore()
  if (BDL === 'sources' || !s.sales.pins.length) return null
  const list = s.sales.pins.map((n) => salesBrandOf(n) || s.sales.db.stubs.find((x) => x.name === n)).filter(Boolean)
  const base = BDL === 'accounts' ? '/bd/companies/' : '/bd/discover/'
  return (
    <>
      <div className="d-sec">Pinned companies</div>
      {list.map((c) => (
        <a key={c.id} href={'#' + base + c.id} className={'d-item d-pin' + (path === base + c.id ? ' on' : '')}>
          <BrandLogo name={c.name} size={16} radius={4} /><span className="ell d-lbl">{c.name}</span>
        </a>
      ))}
    </>
  )
}

function Pinned({ pinned, path, tips }) {
  if (!pinned.length) return null
  return (
    <>
      <div className="d-sec">Pinned</div>
      {pinned.map((c) => {
        const a = (
          <a key={c.id} href={`#/pod/campaigns/${c.id}`} className={'d-item d-pin' + (path.includes(c.id) ? ' on' : '')} aria-label={tips ? c.client : undefined}>
            <BrandLogo name={c.client} size={16} radius={4} /><span className="ell d-lbl">{c.client}</span>
          </a>
        )
        return tips ? <Tip key={c.id} label={c.client} side="right">{a}</Tip> : a
      })}
    </>
  )
}

/** ≤960px the sidebar is a drawer, so collapsing doesn't apply there. */
function useNarrow() {
  const q = '(max-width: 960px)'
  const [n, setN] = useState(() => window.matchMedia?.(q).matches ?? false)
  useEffect(() => { const m = window.matchMedia?.(q); if (!m) return; const on = (e) => setN(e.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on) }, [])
  return n
}

/** Collapsed (⌘B) = the slim Icons column; collapsing the Icons shape itself hides the sidebar (the top bar brings it back). */
function Sidebar(props) {
  const kind = props.look.prefs.sidebar
  const narrow = useNarrow()
  if (props.look.prefs.collapsed && !narrow) return kind === 'icons' ? null : <IconSidebar {...props} />
  if (kind === 'rail') return <RailSidebar {...props} />
  if (kind === 'icons') return <IconSidebar {...props} />
  if (kind === 'stack') return <StackSidebar {...props} />
  if (kind === 'sections') return <SectionsSidebar {...props} />
  if (kind === 'tree') return <TreeSidebar {...props} />
  return <PanelSidebar {...props} />
}

function useSide(role, path) {
  const s = useStore()
  return {
    s,
    nav: useNav(role, s),
    r: ROLES.find((x) => x.id === role),
    idx: seen().findIndex((x) => x.id === role),
    pinned: s.campaigns.filter((c) => c.pinned),
    active: (to) => path === to || (to !== '/home' && (path.startsWith(to) || (to === '/bd/kb' && path.startsWith('/bd/cases')))) || (to === '/home' && (path === '/' || path === '')),
  }
}

/** Home sits beside the workspaces for everyone: KPIs from every workspace the person can open, plus chat. */
const HUB = { id: 'hub', label: 'Home', color: 'var(--fg)', icon: House }
const onHub = (path) => path === '/hub'
const onTodo = (path) => path === '/todo'
/** Open to-dos due today or overdue: the dot / count that rides on the global To-do entry. */
const useTodoDue = () => dueMine(useStore().todo.items).length
const TODO_WS = { id: 'todo', label: 'To-do', color: 'var(--fg)', icon: ListChecks }
function TodoItem({ path }) {
  const n = useTodoDue()
  return <Tip label="To-do" side="right"><a href="#/todo" className={'d-item d-hub' + (onTodo(path) ? ' on' : '')}><ListChecks size={16} strokeWidth={1.75} /> <span className="d-lbl">To-do</span>{n > 0 && <span className="n num">{n}</span>}</a></Tip>
}
const HubIcon = ({ size = 22 }) => <span className="role-ic hub-ic" style={{ width: size, height: size }}><House size={Math.round(size * 0.62)} strokeWidth={2.25} /></span>
function HubItem({ path, tips }) {
  const a = <a href="#/hub" className={'d-item d-hub' + (onHub(path) ? ' on' : '')} aria-label={tips ? 'Home' : undefined}><House size={16} strokeWidth={1.75} /> <span className="d-lbl">Home</span></a>
  return <Tip label="Home" kbd={ALT + '0'} side="right">{a}</Tip>
}

function PanelSidebar({ role, switchRole, path, look, open }) {
  const { nav, r, idx, pinned, active } = useSide(role, path)
  return (
    <aside className={'d-side' + (open ? ' open' : '')}>
      <div className="d-brand">
        <a href="#/hub" aria-label="WLDD home"><Mark /></a>
        <span className="sb-tools"><ThemeToggle look={look} /><CollapseBtn look={look} /></span>
      </div>

      <nav className="d-nav d-hubnav"><HubItem path={path} /><TodoItem path={path} /></nav>

      {seen().length > 1 ? (
        <Popover align="left" width={216} match trigger={({ toggle }) => (
          <button className="d-role press" onClick={toggle}>
            <RoleIcon role={r.id} size={22} />
            <TextMorph>{r.label}</TextMorph>
            <span className="d-role-k"><ChevronsUpDown size={13} /></span>
          </button>
        )}>
          {(close) => <RoleMenu role={role} switchRole={switchRole} close={close} />}
        </Popover>
      ) : (
        <div className="d-role"><RoleIcon role={r.id} size={22} />{r.label}</div> /* one workspace: nothing to switch */
      )}

      <SlidePanel k={role} index={idx} className="d-nav-wrap">
        <nav className="d-nav"><NavItems nav={nav} active={active} /></nav>
        {role === 'pod' && <Pinned pinned={pinned} path={path} />}
        {role === 'bd' && <BdPinned path={path} />}
      </SlidePanel>

      <div className="d-side-f">
        <Avatar />
        <span className="ell grow" style={{ fontWeight: 500 }}>{VIEW.person.name}</span>
        <SettingsBtn path={path} />
      </div>
    </aside>
  )
}

/** A workspace on the rail: line icon + short label; the open one sits on a filled tile in its module colour. */
function WsButton({ x, i, on, due, onClick, kbd }) {
  const I = x.icon || ROLE_ICON[x.id]
  return (
    <Tip label={x.label} kbd={kbd === undefined ? ALT + i : kbd} side="right">
      <button className={'sb-ws' + (on ? ' on' : '')} style={{ '--rc': x.color }} onClick={onClick} aria-label={x.label} aria-current={on || undefined}>
        <span className="sb-ws-t"><I size={18} strokeWidth={on ? 2 : 1.75} />{due > 0 && !on && <i className="sb-due" />}</span>
        <span className="sb-ws-l">{x.label}</span>
      </button>
    </Tip>
  )
}

/** Workspaces live on the rail, one click each; the panel only lists the current workspace's pages. */
function RailSidebar({ role, switchRole, path, look, open }) {
  const todoDue = useTodoDue()
  const { s, nav, r, idx, pinned, active } = useSide(role, path)
  return (
    <aside className={'d-side sb-rail' + (open ? ' open' : '')}>
      <div className="sb-railcol">
        <a href="#/hub" className="sb-mark" aria-label="WLDD home"><Mark /></a>
        <WsButton x={HUB} i={0} on={onHub(path)} onClick={() => go('/hub')} />
        <WsButton x={TODO_WS} i={0} kbd={null} on={onTodo(path)} due={todoDue} onClick={() => go('/todo')} />
        {seen().map((x, i) => {
          const due = pendingOf(x.id, s)
          return (
            <WsButton key={x.id} x={x} i={i + 1} on={x.id === role && !onHub(path) && !onTodo(path)} due={due} onClick={() => switchRole(x.id)} />
          )
        })}
        <div className="sb-railf">
          <SettingsBtn path={path} side="right" />
          <Tip label={VIEW.person.name} side="right"><span className="sb-av"><Avatar size={24} /></span></Tip>
        </div>
      </div>
      <div className="sb-panel">
        <div className="sb-ph">
          <span className="sb-pt"><TextMorph>{r.label}</TextMorph></span>
          <span className="sb-tools"><ThemeToggle look={look} /><CollapseBtn look={look} /></span>
        </div>
        <SlidePanel k={role} index={idx} className="d-nav-wrap">
          <nav className="d-nav"><NavItems nav={nav} active={active} /></nav>
          {role === 'pod' && <Pinned pinned={pinned} path={path} />}
        </SlidePanel>
      </div>
    </aside>
  )
}

/** One slim column, top to bottom: logo · workspaces · pages · pinned · controls.
    Workspaces are one click each (like the rail); every label lives in a tooltip, a dot marks a live count.
    In the phone drawer the page labels come back (mobile.css). */
function IconSidebar({ role, switchRole, path, look, open }) {
  const todoDue = useTodoDue()
  const { s, nav, pinned, active } = useSide(role, path)
  return (
    <aside className={'d-side sb-icons' + (open ? ' open' : '')}>
      <a href="#/hub" className="sb-mark" aria-label="WLDD home"><Mark /></a>
      <div className="sb-wsrow">
        <WsButton x={HUB} i={0} on={onHub(path)} onClick={() => go('/hub')} />
        <WsButton x={TODO_WS} i={0} kbd={null} on={onTodo(path)} due={todoDue} onClick={() => go('/todo')} />
        {seen().map((x, i) => {
          const due = pendingOf(x.id, s)
          return (
            <WsButton key={x.id} x={x} i={i + 1} on={x.id === role && !onHub(path) && !onTodo(path)} due={due} onClick={() => switchRole(x.id)} />
          )
        })}
      </div>
      <i className="sb-hr" />
      <nav className="d-nav"><NavItems nav={nav} active={active} tips /></nav>
      {role === 'pod' && pinned.length > 0 && (
        <>
          <i className="sb-hr" />
          {pinned.map((c) => (
            <Tip key={c.id} label={c.client} side="right">
              <a href={`#/pod/campaigns/${c.id}`} className={'d-item d-pin' + (path.includes(c.id) ? ' on' : '')} aria-label={c.client}>
                <BrandLogo name={c.client} size={18} radius={5} /><span className="ell d-lbl">{c.client}</span>
              </a>
            </Tip>
          ))}
        </>
      )}
      <div className="sb-railf">
        <CollapseBtn look={look} side="right" />
        <ThemeToggle look={look} side="right" />
        <SettingsBtn path={path} side="right" />
        <Tip label={VIEW.person.name} side="right"><span className="sb-av"><Avatar size={24} /></span></Tip>
      </div>
    </aside>
  )
}

/** Every workspace at once: handoffs are visible without switching. Opening another workspace switches to it. */
/** The WLDD wordmark, drawn in code. At rest it is the logo; on hover the letters press into their shadows. */
function Mark() {
  const [on, setOn] = useState(false)
  return <span className="wl-logo" onMouseEnter={() => setOn(true)} onMouseLeave={() => setOn(false)}><Wldd mode="press" done={!on} size={30} label="WLDD" /></span>
}

function StackSidebar({ role, switchRole, path, look, open }) {
  const todoDue = useTodoDue()
  const { s, nav, pinned, active } = useSide(role, path)
  return (
    <aside className={'d-side sb-stack' + (open ? ' open' : '')}>
      <div className="d-brand">
        <a href="#/hub" aria-label="WLDD home"><Mark /></a>
        <span className="sb-tools"><ThemeToggle look={look} /><CollapseBtn look={look} /></span>
      </div>
      {/* Middle scrolls; brand and footer stay put. */}
      <div className="sb-scroll">
        <nav className="d-nav">
          <div className={'sb-ws-g sb-hub' + (onHub(path) ? ' on' : '')} style={{ '--rc': 'var(--fg)' }}>
            <Tip label="Home" kbd={ALT + '0'} side="right">
              <a href="#/hub" className="sb-wsh" aria-current={onHub(path) || undefined}><HubIcon size={24} /> <span className="grow ell">Home</span></a>
            </Tip>
          </div>
          <div className={'sb-ws-g sb-hub' + (onTodo(path) ? ' on' : '')} style={{ '--rc': 'var(--fg)' }}>
            <Tip label="To-do" side="right">
              <a href="#/todo" className="sb-wsh" aria-current={onTodo(path) || undefined}><span className="role-ic hub-ic" style={{ width: 24, height: 24 }}><ListChecks size={15} strokeWidth={2.25} /></span> <span className="grow ell">To-do</span>{todoDue > 0 && <span className="n num">{todoDue}</span>}</a>
            </Tip>
          </div>
          {seen().map((x, i) => {
            const on = x.id === role
            const due = pendingOf(x.id, s)
            return (
              /* On Home the last workspace stays open (no jump) but steps back: one "you are here" at a time. */
              <div key={x.id} className={'sb-ws-g' + (on ? ' on' : '') + (on && (onHub(path) || onTodo(path)) ? ' rest' : '')} style={{ '--rc': x.color }}>
                <Tip label={on ? x.label : 'Switch to ' + x.label} kbd={ALT + (i + 1)} side="right">
                  <button className="sb-wsh" onClick={() => switchRole(x.id)} aria-expanded={on}>
                    <RoleIcon role={x.id} size={24} /> <span className="grow ell">{x.label}</span>
                    {!on && due > 0 && <span className="n num">{due}</span>}
                  </button>
                </Tip>
                {on && <div className="sb-sub"><div className="sb-tree"><NavItems nav={nav} active={active} /></div></div>}
              </div>
            )
          })}
        </nav>
        {/* One shared Pinned list, outside any workspace: it stays put when you switch. */}
        {VIEW.roles.includes('pod') && <div className="sb-pins"><Pinned pinned={pinned} path={path} /></div>}
        {role === 'bd' && BDL !== 'sources' && s.sales.pins.length > 0 && <div className="sb-pins"><BdPinned path={path} /></div>}
      </div>
      <div className="d-side-f">
        <Avatar />
        <span className="ell grow" style={{ fontWeight: 500 }}>{VIEW.person.name}</span>
        <SettingsBtn path={path} />
      </div>
    </aside>
  )
}

/** Flat sections: a workspace pill on top, then Work · Company · Your pods as plain lists under small labels.
    Pods list their pinned campaigns as indented rows (no tree lines). Same nav data as every other shape. */
function SectionsSidebar({ role, switchRole, path, look, open }) {
  const { s, nav, r, active } = useSide(role, path)
  const work = nav.filter((n) => !n.to.endsWith('/kb'))
  const company = [
    ...nav.filter((n) => n.to.endsWith('/kb')),
    VIEW.id === 'admin' && { to: '/settings/members', label: 'Members', icon: Users },
    { to: '/settings', label: 'Settings', icon: Gear },
  ].filter(Boolean)
  const onCompany = (to) => (to === '/settings' ? path.startsWith('/settings') && !path.startsWith('/settings/members') : path.startsWith(to))
  const pods = VIEW.roles.includes('pod') ? PODS : []
  return (
    <aside className={'d-side sb-sec' + (open ? ' open' : '')}>
      <div className="sbs-top">
        {seen().length > 1 ? (
          <Popover align="left" width={216} trigger={({ toggle }) => (
            <button className="sbs-ws press" onClick={toggle} aria-label="Switch workspace">
              <RoleIcon role={r.id} size={18} /><TextMorph>{r.label}</TextMorph><ChevronDown size={13} className="mute" />
            </button>
          )}>
            {(close) => <RoleMenu role={role} switchRole={switchRole} close={close} />}
          </Popover>
        ) : <span className="sbs-ws"><RoleIcon role={r.id} size={18} />{r.label}</span>}
        <span className="sb-tools"><Notifications role={role} /><CollapseBtn look={look} /></span>
      </div>
      <div className="sb-scroll">
        <div className="sbs-h">Work</div>
        <nav className="d-nav"><HubItem path={path} /><TodoItem path={path} /><NavItems nav={work} active={active} /></nav>
        <div className="sbs-h">Company</div>
        <nav className="d-nav">
          {company.map((n) => (
            <a key={n.to} href={'#' + n.to} className={'d-item' + (onCompany(n.to) ? ' on' : '')}><n.icon size={16} strokeWidth={1.75} /> <span className="d-lbl">{n.label}</span></a>
          ))}
        </nav>
        {pods.length > 0 && (
          <>
            <div className="sbs-h">Your pods</div>
            <nav className="d-nav">
              {pods.map((p) => {
                const views = s.campaigns.filter((c) => c.pinned && c.pod === p)
                const live = s.campaigns.filter((c) => c.pod === p && c.stage >= 4 && c.stage < 6).length
                return (
                  <div key={p} className="sbs-pod">
                    <a href="#/pod/campaigns" className="d-item sbs-podh"><span className="sbs-av" data-pod={p}>{p[0]}</span><span className="d-lbl">{p}</span>{live > 0 && <span className="n num">{live}</span>}</a>
                    {views.map((c) => (
                      <a key={c.id} href={`#/pod/campaigns/${c.id}`} className={'d-item sbs-view' + (path.includes('/' + c.id) ? ' on' : '')}><span className="ell d-lbl">{c.name}</span></a>
                    ))}
                    {!views.length && <span className="sbs-empty">Nothing pinned</span>}
                  </div>
                )
              })}
              <a href="#/pod/campaigns" className="d-item sbs-view sbs-more"><MoreHorizontal size={15} /> <span className="d-lbl">More</span></a>
            </nav>
          </>
        )}
      </div>
      <div className="d-side-f sbs-foot">
        <a href="#/settings/profile" className="sbs-me"><Avatar size={22} /><span className="ell">{VIEW.person.name}</span><ChevronRight size={13} className="mute" /></a>
      </div>
    </aside>
  )
}

/** Squash and stretch for the Tree bar, timed against the glide spring (390ms, peak speed ~20%, overshoot ~60%).
    Everything scales with the trip: t = distance ÷ the list's full span (first page to last). The longest trip
    (first ⇄ last) stretches most in flight and squashes hardest on landing; a one-row hop barely flexes.
    It reaches ahead from its trailing end, squashes against the side it arrives on, one rebound. Taller = thinner. */
function squash(el, dy, span) {
  if (!el?.animate || !dy || !span) return
  if (document.documentElement.dataset.motion === 'reduced' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const t = Math.min(1, Math.abs(dy) / span)
  const st = 1 + 1.1 * t // flight stretch: ×1.1 per full span → up to 2.1× tall
  const sq = 0.32 * t // landing squash: up to 32% shorter
  const rb = 0.08 * t // rebound
  const f = (n) => n.toFixed(3)
  const lead = dy > 0 ? 'top' : 'bottom'
  const land = dy > 0 ? 'bottom' : 'top'
  el.getAnimations().forEach((a) => a.cancel())
  el.animate([
    { transform: 'scale(1, 1)', transformOrigin: lead },
    { transform: `scale(${f(1 / Math.sqrt(st))}, ${f(st)})`, transformOrigin: lead, offset: 0.2, easing: 'cubic-bezier(.3, 0, .2, 1)' },
    { transform: 'scale(1, 1)', transformOrigin: 'center', offset: 0.46, easing: 'cubic-bezier(.2, 0, .3, 1)' },
    { transform: `scale(${f(1 / (1 - sq))}, ${f(1 - sq)})`, transformOrigin: land, offset: 0.6, easing: 'cubic-bezier(.3, 0, .2, 1)' },
    { transform: `scale(${f(1 - rb)}, ${f(1 + rb)})`, transformOrigin: 'center', offset: 0.8 },
    { transform: 'scale(1, 1)', transformOrigin: 'center' },
  ], { duration: 390, easing: 'linear' })
}

/** A workspace's pages in the Tree sidebar. One pill (fill + bar on the guide) glides to the active page when you
    switch pages inside the workspace; it lands without moving when the list first opens or the workspace changes.
    Exception to the instant-nav rule, Tree only, by request. */
function TreeKids({ items, isOn, open }) {
  const box = useRef(null)
  const [pos, setPos] = useState(null) // { y, h, move }
  const onIdx = items.findIndex((n) => isOn(n.to))
  const last = useRef(-1)
  const lastY = useRef(0)
  const nub = useRef(null)
  useLayoutEffect(() => {
    const el = onIdx >= 0 ? box.current?.querySelectorAll('.sbt-k')[onIdx] : null
    if (!el) { setPos(null); last.current = -1; return }
    const move = last.current >= 0 && last.current !== onIdx
    const dy = el.offsetTop - lastY.current
    last.current = onIdx
    lastY.current = el.offsetTop
    setPos({ y: el.offsetTop, h: el.offsetHeight, move })
    if (move) {
      const ks = box.current.querySelectorAll('.sbt-k')
      squash(nub.current, dy, ks.length > 1 ? ks[ks.length - 1].offsetTop - ks[0].offsetTop : 0)
    }
  }, [onIdx, items.length])
  const st = pos && { transform: `translateY(${pos.y}px)`, height: pos.h }
  const cls = pos?.move ? ' move' : ''
  return (
    <div className="sbt-kids" ref={box}>
      {pos && <i className={'sbt-pill' + cls} style={st} aria-hidden />}
      {items.map((n) => (
        <a key={n.to} href={'#' + n.to} className={'d-item sbt-k' + (isOn(n.to) ? ' on' : '')} tabIndex={open ? undefined : -1} aria-current={isOn(n.to) ? 'page' : undefined}>
          <span className="d-lbl ell">{n.label}</span>
          {n.n ? <span className="n num"><Ticker value={n.n} /></span> : null}
        </a>
      ))}
      {pos && <i className={'sbt-bar' + cls} style={st} aria-hidden><b ref={nub} /></i>}
    </div>
  )
}

/** Tree: every entry is a plain line-icon row. Workspaces carry a chevron; the open one lists its pages
    (no icons) on a thin guide line, the active page a filled pill with a short bar sitting on the line.
    Clicking another workspace switches to it; clicking the current one folds or unfolds it. */
function TreeSidebar({ role, switchRole, path, look, open }) {
  const todoDue = useTodoDue()
  const { s, nav, pinned, active } = useSide(role, path)
  const [fold, setFold] = useState(false)
  useEffect(() => setFold(false), [role])
  return (
    <aside className={'d-side sb-tr' + (open ? ' open' : '')}>
      <div className="d-brand">
        <a href="#/hub" aria-label="WLDD home"><Mark /></a>
        <span className="sb-tools"><ThemeToggle look={look} /><CollapseBtn look={look} /></span>
      </div>
      <div className="sb-scroll">
        <nav className="d-nav">
          <a href="#/hub" className={'d-item' + (onHub(path) ? ' on' : '')}><House size={18} strokeWidth={1.75} /><span className="d-lbl">Home</span></a>
          <a href="#/todo" className={'d-item' + (onTodo(path) ? ' on' : '')}><ListChecks size={18} strokeWidth={1.75} /><span className="d-lbl">To-do</span>{todoDue > 0 && <span className="n num">{todoDue}</span>}</a>
          {seen().map((x) => {
            const cur = x.id === role
            const exp = cur && !fold
            const due = pendingOf(x.id, s)
            const I = ROLE_ICON[x.id]
            return (
              <div key={x.id} className="sbt-g">
                <button className="d-item sbt-h" onClick={() => (cur ? setFold((v) => !v) : switchRole(x.id))} aria-expanded={exp}>
                  {I && <I size={18} strokeWidth={1.75} />}<span className="d-lbl">{x.label}</span>
                  {due > 0 && <span className="n num sbt-due">{due}</span>}
                  <span className="sbt-chev"><ChevronRight size={15} /></span>
                </button>
                {/* Every workspace keeps its pages mounted so it can fold shut while the next one unfolds. */}
                <div className="sbt-fold" inert={exp ? undefined : ''}>
                  <TreeKids items={cur ? nav : navFor(x.id, s).filter((n) => !VIEW.hide?.includes(n.to))} isOn={(to) => cur && active(to)} open={exp} />
                </div>
              </div>
            )
          })}
        </nav>
        {VIEW.roles.includes('pod') && <div className="sb-pins"><Pinned pinned={pinned} path={path} /></div>}
        {role === 'bd' && BDL !== 'sources' && s.sales.pins.length > 0 && <div className="sb-pins"><BdPinned path={path} /></div>}
      </div>
      <div className="d-side-f">
        <Avatar />
        <span className="ell grow" style={{ fontWeight: 500 }}>{VIEW.person.name}</span>
        <SettingsBtn path={path} />
      </div>
    </aside>
  )
}

/** Sum of a workspace's live counts (approvals, invoices, payments, inbound…). */
const pendingOf = (role, s) => navFor(role, s).filter((n) => !VIEW.hide?.includes(n.to)).reduce((t, n) => t + (n.n || 0), 0)

/* ───────── Top bar ───────── */
const LABEL = { home: 'Inbox', pod: 'Pod', finance: 'Finance', bd: 'BD', campaigns: 'Campaigns', approvals: 'Approvals', kb: 'Knowledge base', invoices: 'Invoices', payments: 'Payments', requests: 'Requests', vendors: 'Vendors', outreach: 'Pipeline', proposals: 'Pipeline', inbound: 'Inbound', dashboard: 'Pipeline', feed: 'Feed', discover: 'Discover', accounts: 'Accounts', contacts: 'Contacts', pipeline: 'Pipeline', cases: 'Knowledge base', prospect: 'Prospecting', companies: 'Companies', stream: 'Stream' }
/** The page title lives here only — pages don't repeat it. Icon + live count make the space useful. */
function usePageMeta(parts, role) {
  const s = useStore()
  const nav = useNav(role, s)
  if (parts[0] === 'settings') {
    const sec = SETTINGS_FLAT.find((x) => x.id === parts[1]) || SETTINGS_FLAT[0]
    return { title: 'Settings', icon: Gear, to: '/settings', detail: sec.label, plain: true }
  }
  if (parts[0] === 'hub') return { title: 'Home', icon: House, to: '/hub' }
  if (parts[0] === 'todo') return { title: 'To-do', icon: ListChecks, to: '/todo', count: s.todo.items.filter((t) => !t.done).length }
  const home = !parts.length || parts[0] === 'home'
  const raw = home ? 'home' : parts[1] || (parts[0] === 'bd' ? BD_HOME[BDL].split('/')[2] : 'campaigns')
  const sec = parts[0] === 'bd' && ['dashboard', 'outreach', 'proposals'].includes(raw) ? 'pipeline' : raw
  const to = home ? '/home' : `/${parts[0]}/${sec}`
  const item = nav.find((n) => n.to === to)
  const count = {
    campaigns: s.campaigns.length, kb: kbTotal, invoices: s.invoices.length, payments: s.invoices.filter((x) => x.stage === 'scheduled').length,
    requests: s.requests.length, vendors: s.vendors.length, inbound: s.inbound.length,
    ...(parts[0] === 'bd' && { feed: s.sales.signals.filter((x) => x.status === 'new').length, accounts: s.sales.accounts.length, contacts: s.sales.contacts.length, pipeline: s.sales.deals.filter(isOpen).length, prospect: s.sales.signals.filter((x) => x.status !== 'dismissed').length }),
    approvals: s.invoices.filter((x) => x.stage === 'lead').length,
  }[sec]
  const c = parts[0] !== 'bd' && parts[2] && s.campaigns.find((x) => x.id === parts[2])
  const deal = parts[0] === 'bd' && sec === 'pipeline' && parts[2] && s.sales.deals.find((x) => x.id === parts[2])
  // A company opened from Discover or Companies: the title links back to the list or search.
  const co = parts[0] === 'bd' && ['discover', 'companies'].includes(sec) && parts[2] && (companyById(parts[2], s.sales) || { name: decodeURIComponent(parts[2]).replace(/^~/, '') })
  return { title: LABEL[sec], icon: item?.icon, to, count, detail: c ? c.code : deal ? deal.code : co ? co.name : null, plain: !!co, info: parts[0] === 'bd' ? sec : null }
}

function Crumb({ meta }) {
  const I = meta.icon
  return (
    <div className="d-crumb">
      {meta.detail ? (
        <>
          <a href={'#' + meta.to} className="row" style={{ gap: 8 }}>{I && <I size={15} />}{meta.title}</a>
          <ChevronRight size={13} className="mute" />
          <span className={'cur' + (meta.plain ? '' : ' mono')}>{meta.detail}</span>
          {meta.info && meta.plain && <ViewInfo sec={meta.info} />}
        </>
      ) : (
        <span className="cur row" style={{ gap: 8 }}>{I && <I size={15} className="mute" />}{meta.title}{meta.count != null && <span className="mute num" style={{ fontWeight: 400 }}>{meta.count}</span>}{meta.info && <ViewInfo sec={meta.info} />}</span>
      )}
    </div>
  )
}

function TopBar({ parts, role, setCmd, openNav, look }) {
  const meta = usePageMeta(parts, role)
  const hidden = look.prefs.collapsed && look.prefs.sidebar === 'icons'
  return (
    <header className="d-top">
      {hidden && <Tip label="Show sidebar" kbd={MOD + 'B'}><button className="b ghost icon sb-show" onClick={() => { markSidebarMorph(); look.setPrefs({ ...look.prefs, collapsed: false }) }} aria-label="Show sidebar"><PanelLeftOpen size={16} /></button></Tip>}
      <button className="b ghost icon m-menu" onClick={openNav} aria-label="Menu"><MenuIcon size={18} /></button>
      <Crumb meta={meta} />
      <div className="d-top-r">
        <ViewingAs look={look} />
        <Tip label="Search" kbd={MOD + 'K'}><button className="b ghost icon" onClick={() => setCmd(true)} aria-label="Search"><Search size={16} /></button></Tip>
        <TodoButton path={'/' + parts.join('/')} />
        {look.prefs.sidebar !== 'sections' && <Notifications role={role} /> /* Sections keeps the bell in the sidebar */}
        <AskPill />
        {parts[0] !== 'hub' && <AskButton />}
        {role === 'pod' && parts[0] !== 'settings' && parts[0] !== 'hub' && <Tip label="New campaign" kbd="C"><button className="b ink" onClick={() => openNewCampaign()} style={{ marginLeft: 6 }}><Plus size={15} /><span className="m-hide">New</span></button></Tip>}
      </div>
    </header>
  )
}

/* ───────── ⌘K ───────── */
function AppCommand({ open, setOpen, role, switchRole, toggleTheme, look }) {
  const s = useStore()
  const [q, setQ] = useState('')
  useEffect(() => { if (!open) setQ('') }, [open])
  const run = (fn) => () => { setOpen(false); fn() }
  const nav = useNav(role, s)
  return (
    <Command.Dialog open={open} onOpenChange={setOpen} label="Search" className="cmdk" overlayClassName="cmdk-overlay" contentClassName="cmdk-content" loop>
      <Command.Input value={q} onValueChange={setQ} placeholder="Search or jump to…" />
      <Command.List>
        <Command.Empty>Nothing found</Command.Empty>
        {!q && (
          <Command.Group heading="Go to">
            <Command.Item value="keyboard shortcuts keys help" onSelect={run(() => setTimeout(openShortcuts, 0))}><Keyboard size={15} /> Keyboard shortcuts<kbd className="k" style={{ marginLeft: 'auto' }}>?</kbd></Command.Item>
            <Command.Item value="go home" onSelect={run(() => go('/hub'))}><House size={15} /> Home<kbd className="k" style={{ marginLeft: 'auto' }}>{ALT}0</kbd></Command.Item>
            {nav.map((n) => <Command.Item key={n.to} value={'go ' + n.label} onSelect={run(() => go(n.to))}><n.icon size={15} /> {n.label}</Command.Item>)}
          </Command.Group>
        )}
        <Command.Group heading="Campaigns">
          {s.campaigns.slice(0, q ? 40 : 5).map((c) => (
            <Command.Item key={c.id} value={c.name + ' ' + c.code} onSelect={run(() => go(`/pod/campaigns/${c.id}`))}><Megaphone size={15} /> <span className="cmdk-t">{c.name}</span><span className="cmdk-meta">{c.code}</span></Command.Item>
          ))}
        </Command.Group>
        {q && (
          <Command.Group heading="Clients">
            {clients.map((c) => <Command.Item key={c.id} value={'client ' + c.name} onSelect={run(() => go(`/${role === 'bd' ? 'bd' : 'pod'}/kb/${c.id}`))}><Building2 size={15} /> {c.name}<span className="cmdk-meta">{c.campaigns}</span></Command.Item>)}
          </Command.Group>
        )}
        {VIEW.roles.includes('bd') && (
          <Command.Group heading="BD">
            <Command.Item value="add lead to pipeline" onSelect={run(() => { if (role !== 'bd') switchRole('bd'); setTimeout(() => openAddLead({ source: 'Discover' }), 0) })}><Plus size={15} /> Add lead<span className="cmdk-meta">BD</span></Command.Item>
            <Command.Item value="ask about a brand" onSelect={run(() => setTimeout(() => openAsk(), 0))}><MessageCircleQuestion size={15} /> Ask about a brand<span className="cmdk-meta">BD</span></Command.Item>
            {(BDL === 'sources' ? [['feed', 'Feed', Radar], ['discover', 'Discover', Compass], ['inbound', 'Inbound', MailOpen], ['accounts', 'Accounts', Building2], ['contacts', 'Contacts', BookUser], ['pipeline', 'Pipeline', Kanban], ['cases', 'Case Library', Library]]
              : bdNav(BDL, s).filter((n) => !n.to.endsWith('/kb')).map((n) => [n.to.split('/')[2], n.label, n.icon])).map(([id, l, I]) => (
              <Command.Item key={id} value={'bd business development sales ' + l} onSelect={run(() => go('/bd/' + id))}><I size={15} /> {l}<span className="cmdk-meta">BD</span></Command.Item>
            ))}
            {q && s.sales.deals.map((d) => <Command.Item key={d.id} value={'deal ' + d.brand + ' ' + d.code} onSelect={run(() => go('/bd/pipeline/' + d.id))}><BrandLogo name={d.brand} size={16} radius={4} /> <span className="cmdk-t">{d.brand}</span><span className="cmdk-meta">{d.code}</span></Command.Item>)}
            <Command.Item value="reset bd demo business development sales" onSelect={run(() => { s.sales.reset(); toast('BD demo reset') })}><RotateCcw size={15} /> Reset BD demo<span className="cmdk-meta">BD</span></Command.Item>
          </Command.Group>
        )}
        <Command.Group heading="Actions">
          <Command.Item onSelect={run(() => openNewCampaign('key'))}><Plus size={15} /> New campaign</Command.Item>
          {seen().filter((r) => r.id !== role).map((r) => <Command.Item key={r.id} value={'switch ' + r.label} onSelect={run(() => switchRole(r.id))}><RoleIcon role={r.id} size={20} /> Switch to {r.label}</Command.Item>)}
          <Command.Item onSelect={run(toggleTheme)}><Moon size={15} /> Toggle theme</Command.Item>
        </Command.Group>
        <Command.Group heading="Settings">
          {(VIEW.id === 'admin' ? SETTINGS_FLAT : SETTINGS_SECTIONS[0].items).map((x) => <Command.Item key={x.id} value={'settings ' + x.label} onSelect={run(() => go('/settings/' + x.id))}><x.icon size={15} /> {x.label}<span className="cmdk-meta">Settings</span></Command.Item>)}
        </Command.Group>
        <Command.Group heading="To-do">
          <Command.Item value="add to-do todo task remind" onSelect={run(() => setTimeout(() => openTodoAdd(), 0))}><ListPlus size={15} /> Add to-do<kbd className="k" style={{ marginLeft: 'auto' }}>T</kbd></Command.Item>
          <Command.Item value="open to-dos todo list tasks" onSelect={run(() => setTimeout(openTodos, 0))}><ListChecks size={15} /> Open to-dos</Command.Item>
          {TODO_HOME.map((x) => <Command.Item key={x.value} value={'to-dos on home todo ' + x.label} onSelect={run(() => { look.setPrefs({ ...look.prefs, todoHome: x.value }); go('/hub') })}><House size={15} /> To-dos on Home · {x.label}{look.prefs.todoHome === x.value && <Check size={14} style={{ marginLeft: 'auto' }} />}</Command.Item>)}
        </Command.Group>
        <Command.Group heading="Home layout">
          {HOME_LAYOUTS.map((x) => <Command.Item key={x.value} value={'home layout ' + x.label} onSelect={run(() => { look.setPrefs({ ...look.prefs, home: x.value }); go('/hub') })}><HomeGlyph id={x.value} /> {x.label}{look.prefs.home === x.value && <Check size={14} style={{ marginLeft: 'auto' }} />}</Command.Item>)}
        </Command.Group>
        <Command.Group heading="Experience">
          {EXPERIENCES.map((x) => <Command.Item key={x.id} value={'experience ' + x.label} onSelect={run(() => look.setExp(x.id))}><ExpGlyph id={x.id} /> {x.label}{look.exp === x.id && <Check size={14} style={{ marginLeft: 'auto' }} />}</Command.Item>)}
        </Command.Group>
        <Command.Group heading="Style">
          {STYLES.map((x) => <Command.Item key={x.id} value={'style ' + x.label} onSelect={run(() => look.setStyle(x.id))}><Swatch id={x.id} tune={look.tune} prefs={look.prefs} /> {x.label}</Command.Item>)}
          {NOIR_AXES[0].opts.map((o) => <Command.Item key={o.id} value={'noir highlight ' + o.label} onSelect={run(() => { look.setPrefs({ ...look.prefs, noirHl: o.id }); look.setStyle('noir') })}><Orb sw={['#000000', o.c]} size={16} /> Noir · {o.label}{look.style === 'noir' && look.prefs.noirHl === o.id && <Check size={14} style={{ marginLeft: 'auto' }} />}</Command.Item>)}
          {PRESETS.map((p) => <Command.Item key={p.id} value={'pop ' + p.label} onSelect={run(() => look.setTune({ ...look.tune, ...p.v }))}><Swatch id="pop" tune={p.v} /> Pop · {p.label}{look.style === 'pop' && presetOf(look.tune)?.id === p.id && <Check size={14} style={{ marginLeft: 'auto' }} />}</Command.Item>)}
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  )
}
