---
name: wldd-taste
description: Design and motion rules for the WLDD DMS. Use whenever building or changing any screen, component, copy or animation in this repo (src/app). Covers text discipline, layout, tokens, motion and the shared primitives to reuse.
---

# WLDD DMS — taste rules

The product is WLDD's campaign platform (see `DMS-app-context/*.md`): Sales/BD → POD → Inventory/Procurement → Creator Portal → Finance, with HR roles underneath.
Design for **this product's workflows**. Take restraint, density and motion quality from Linear, Vercel, Attio, Notion, Plain, Family and Emil Kowalski. **Never copy another product's layout, chrome or naming.**

## 1. Words: say less
- No subtitles under page titles. No "Here's what's happening" lines. No helper paragraphs explaining the UI.
- Labels are 1–2 words ("Approve", "Pay", "Move to Activation"). Never "Click here to…".
- Explanations, definitions and shortcuts go in a **tooltip** (`<Tip label kbd>`), not on the page.
- Counts sit next to the label as a muted number, never as a sentence ("Invoices 11", not "11 invoices awaiting review").
- Empty states are one bold word plus an icon ("Clear", "Locked"), with at most one short line.
- Don't decorate with emoji, sparkles or "✨ You're all caught up!".
- Don't show fake chrome: no fake URLs, branch names or logs that don't exist in DMS.
- **Never say the same thing twice on one screen.**
  - The top bar owns the page title, with its icon and a live count. Pages don't repeat it as an h1; `.d-head` keeps only the controls.
  - A detail page's crumb shows the record code, not the name the header already shows.
  - Don't repeat a name inside its own row ("Lenskart · Brief received from Lenskart").
  - Use the freed space for information: counts, breakdowns, totals.

## 2. Layout
- One sidebar: logo, **role switcher** (Pod / Finance / Sales, ⌥1–3), the role's pages, and pinned items. Content is on `--surface`; the sidebar sits on `--bg`.
- Page = `.d-page` → `.d-head` (h1 + right-aligned controls) → content. Max width 1120 (1360 for tables).
- Prefer **lists** (`.list > .li`) and **tables** (`.tbl`) with hairline separators over cards. Cards only for metrics and boards.
- One primary (ink) action per view at most.
- Colour is meaning only. WLDD logo colours mark modules (Pod = green, Finance = violet, Sales = yellow, Creators = pink), statuses and charts. Chrome stays neutral.

- **To-do** (`src/app/todo/`, slice `s.todo`, key `wldd-todo-v1`) is for every role. One `Composer` everywhere: `@` links what we hold (companies, people, deals, campaigns, invoices), an Indian phone number becomes a chip matched to a person, "tomorrow 5pm" sets the due date (demo clock). Four variations in `prefs.todo` (Settings › Preferences › To-do style): List and Canvas own `#/todo`; Panel opens on the right of any page; In context has no page (record blocks, Home, Stream cards, an All to-dos sheet). `openTodoAdd(links)` / `openTodos()` ask the shell; the variation decides what opens. `TodoBlock` goes on any record page. Home shows a strip or a card (`prefs.todoHome`) in every layout; due items reach the bell. T adds one.
- **Agent** (`src/app/sales/ask.jsx`, called Ask in code; it checks, drafts and runs tasks, so the UI says Agent, never Ask): on every page but Home (Home has its own chat), as a labelled pill at the end of the top bar. It answers across the workspaces the persona can open; brand cards and filter answers only where BD applies. One thread in a small store, six placements in `prefs.ask` (Settings › Preferences › Agent placement, ALT+A cycles, MOD+J toggles, `?ask=`): Make room (the default: docks right; folds the sidebar to icons and the filter panel to chips while open, restores on close), Sheet (the old overlay), Shared (second tab of the filter panel), Side tabs (always-on right rail: Ask · To-dos), Ask bar (on the page above results), Bottom (prompt at the foot, answers in a lower pane). On Home the panel never closes: it grows to fill Home with the same thread, and "Show Home beside" docks it with Home's own chat box hidden (one chat on screen, always). Answers keep the page they were asked on. The composer is a growing textarea: Enter sends, Shift+Enter breaks the line, Up recalls the last question, Esc stops a pending answer (the question returns to the box); questions can be edited, answers copied or retried. Anything the engine can't place answers Not sure, never a made-up brand record. A question that reads as filters ("Series B beauty this week") answers with counts and Apply filters. Never more than two columns beside the content.
- **Home** (`#/hub`, `pages/Hub.jsx`, ⌥0) sits beside the workspaces in every sidebar shape, for everyone. It shows KPI tiles only for the workspaces the persona can open, plus a chat that answers from the same store data. A tile *shows*: clicking previews its answer where the chat lives (tile stays filled, Esc closes, nothing saved); ↗ on hover opens the page. Typing *talks*: a follow-up over a preview commits it as the chat's first answer, and unmatched follow-ups ("only Netflix") narrow the last answer's list. Questions about a workspace the persona can't open answer "Locked". New KPIs go in `KPIS` there, with their answer in `answerFor`. Four layouts (`prefs.home`, Settings › Preferences › Home, ⌥H): Stack, Split, Focus, Dock. Chat history is per persona in localStorage; saved answers are pointers re-resolved from live data, never stored values.

## 3. Motion (Emil Kowalski / Family)
- **Never animate on page load.** No staggered fade-ups, no count-up numbers, no charts drawing in.
- Animate **state changes** only: approve, move, switch, open, close.
- Ease-out `cubic-bezier(.23,1,.32,1)`, 150–300ms. Sheets and trays use the drawer curve `[.32,.72,0,1]` at ~360ms.
- Never scale from 0; start at ≥0.93. Popovers scale from their trigger's corner (`transformOrigin`).
- Buttons press to `scale(.97)`.
- Keyboard actions are instant. Mouse actions get the morph.
  - Exception: collapsing/expanding the sidebar morphs on MOD+B too, like Linear (the page panel slides, 260ms).
- **Sidebar navigation never animates.** The active item is an instant filled background, like Linear: no sliding pill and no layoutId. A sliding indicator is fine inside a page (segments, tabs), never for app-level navigation.
  - Exception (Satish asked for it): the **Tree** sidebar (`prefs.sidebar = 'tree'`) glides one pill + bar between pages inside a workspace and folds/unfolds workspaces, on Apple-style springs sampled into linear() (glide 0.32s bounce .25, fold 0.28s bounce 0). Every other shape stays instant.
- Blur at 2px bridges crossfades (`<Swap>`).
- Use delight for rare, high-stakes moments (paying vendors, converting a deal). Use subtle touches for frequent actions.

## 4. Primitives — reuse, don't reinvent
`src/shared/motion.jsx`:
- `Tip`: tooltip with a delay on the first one, instant after that.
- `Ticker`: digits roll when the value changes and stay static on mount.
- `TextMorph`: shared letters persist between labels.
- `ConfirmButton`: the label morphs to the done state, then the action fires.
- `AutoHeight` / `AutoWidth`.
- `SlidePanel`: directional content swap for tabs and segments.
- `Swap`: blur crossfade.
- `NewCampaignTray` / `openNewCampaign()`.

`src/app/ui.jsx`:
- `Seg`, `Tabs` (shared-layout pill or underline)
- `Track`: 6-stage campaign track
- `Chain`: invoice approval chain
- `Popover`, `Switch`, `ClientLogo`, `Svc`

`src/app/pages/Finance.jsx`: `Sheet`, the right drawer.

`src/app/media.jsx`: `MediaGrid` handles every reel, post, story and proof-of-work preview, and includes the viewer. Build items with `postItem()` / `invoiceMedia()`. Don't use the old `Thumb`; it's for the archive only.

`src/shared/brands.jsx`: `BrandLogo`. **Always show the real logo for real companies** (clients, prospects, agencies). When you add a new brand, add its domain to `BRAND_DOMAINS`. Letter marks are only for fictional entities, or as the automatic fallback when a logo fails to load.

## 5. Experiences × styles
There are two independent axes. Both are switched from the Appearance menu (the palette in the sidebar footer, or the avatar in Vercel), from ⌘K, or from the URL (`?exp=attio&style=ink`).
- **Experience** (`html[data-exp]`, `src/app/exp.css`) changes *structure*. Switch it with ⌥E.
  - **linear**: inset panel, view tabs plus a Display button, full-bleed dense grouped rows, j/k/Enter.
  - **velin**: Linear with the main panel flush (no inset card, one hairline to the sidebar). Structurally it *is* linear: `html[data-exp='linear']` plus `html[data-shell='velin']`, and `useExp()` returns `'linear'`. Only `data-shell` rules differ.
  - **vercel**: no sidebar; top scope switcher and tabs, a full-bleed title band, a search toolbar, cards.
  - **attio**: object header, a view bar (view ▾ · Sort · Filter · View settings), a spreadsheet grid with inline-editable cells, footer aggregates, bulk bar, and records that open in a peek panel.
- **Style** (`html[data-style]`, `src/app/styles.css`) changes *paint*: paper (base), ink, or pop (warm sand/slate, 1px hairlines, a 2px pressable lip under controls; yellow only on the primary action, never on whole rows or the nav). Switch it with ⌥S.
  - **Pop is tunable** (`src/app/popTune.jsx`, `html[data-pop-tone|btn|font|corner]`): tone (sand/sage/haze/clay, each owns one logo colour as its CTA), buttons (lip/flat/soft/pill), type (plex/geist/manrope/bricolage), corners (4/6/10/14). Presets Sand/Sage/Haze/Clay = named combos; ⌥P cycles them; URL `?style=pop&tone=…&btn=…&font=…&corner=…`. In Pop CSS use `var(--pr|--pr-s|--pr-l)` for radii and `var(--hl)` for accents, never hard values.
- **Noir desk** (`src/app/noir.jsx`, `noir.css`, paint in `styles.css`): an experiment, every piece its own preference. Style **noir** (dark-only, dials in prefs: `noirHl` periwinkle/violet/mint/amber, `noirCanvas` black/graphite, `noirGrid` on/off → `html[data-noir-*]`), sidebar **sections**, Home **brief**, `prefs.peek` overlay|docked (records open in `RecordDock` beside the list; the page shrinks), `prefs.assistant` off|docked (Ask WLDD pill in the top bar, MOD+J, same answer engine as Home's chat). The dock slot is `DockCtx` in `ui.jsx`. The Noir desk preset turns all on; Back to default restores Velin · Khadi · Stacked · Stack. Defaults stay off.
- **View engine** (`src/app/views.jsx`):
  - Five layouts: list, board (drag to change stage, pod or lead), table, timeline and grid.
  - Display popover: grouping, ordering, show completed, timeline zoom, property chips. ⇧⌘B flips list ⇄ board (⌘B collapses the sidebar; Settings › Preferences › Sidebar picks Panel · Rail · Icons · Stacked; Settings › Preferences › View as previews each role).
  - Each experience has its own defaults, persisted per experience.
  - Use this engine for any new record collection rather than writing bespoke lists.
- A new component must look right in every experience × style combination.
- Use tokens and existing classes (`.b`, `.card`, `.seg`, `.chip`, `.li`, `.tbl`) so the styles can restyle it. Don't add one-off inline colours or radii.

## 5a. Settings
- `src/app/pages/Settings.jsx` at `#/settings/:section` (gear in the sidebar footer, MOD+, , ⌘K). Sections: You (profile, preferences, notifications, shortcuts, security) and Workspace (members, pods, roles & access, approvals, finance, integrations, audit log).
- Build with `Group` → `Row` (label + optional info tip → control on the right). Use `Field` (saves on blur), `Ck` for matrices and `useStored` for persistence. Don't write per-section layouts.
- Preferences are real. `look.prefs` drives `html[data-density]`, `html[data-motion]` (plus `MotionConfig`), `fmt.intl` for amounts, and the start workspace.
- Any new shortcut goes in the Shortcuts section too. Label it with `ALT`/`MOD` from `shared/motion`, never hard-coded ⌥/⌘.

## 5a+. Themes
- Settings › Preferences has Font (overrides any style through `html[data-font]`), Mode (Light/Dark/System), a **Themes** gallery and a **Custom** tab (accent swatches or any colour, plus the Pop mixer).
- Themes come from `THEMES` in `popTune.jsx`. Each one sets a style, plus a tone for Pop. Choosing a theme clears any custom accent.
- **Theme names are Indian words** (Satish asked for this): Khadi, Kajal, Haldi, Tulsi, Baingani, Gulabi, Neel, Kesar, Mor, Koyla, Jamun, Ujala (high contrast), Drishti (colour-blind safe). Ids stay English (`sand`, `jam`, …) because they're saved in localStorage. Name new themes in the same spirit.
- Jamun is the "Slack × PostHog" theme. A plum sidebar frames warm paper, with lip controls and a yellow primary. It re-scopes tokens on `.d-side`/`.vx-side` through `--side`. A coloured sidebar needs exactly that pattern: re-scope the tokens, don't write one-off colours.
- A custom accent is written as inline custom properties on `<html>` (`--ink`, `--cta`, `--hl`, …), so it outranks every tone.

## 5b. Details
- **One layer per element.** A chip is either a soft fill (`color-mix(fg 6%)`) or a ring, never both, and never a ringed thing inside a ringed thing. The segmented track is a fill; its pill is a raised surface in light mode and a lighter fill in dark mode.
- `Tip` wraps its child in `span.tipw`. Never style with descendant selectors like `.x span`; give the inner element a class (e.g. `.svc-c`).
- Prefer a dot plus text (`.pod-tag`) over a filled pill for categorical values in dense rows.

## 5c. Mobile
- All phone/tablet rules live in `src/app/mobile.css`, behind `max-width` queries. **Desktop (>960px) must stay pixel-identical**, so never add an unscoped rule there.
- ≤960: the sidebar (`.d-side` / `.vx-side`) becomes a left drawer. `.m-menu` in the top bar opens it, `.m-scrim` closes it, and it also closes on route change or Esc. It's the same component, not a second nav.
- ≤760:
  - Tables scroll sideways inside themselves.
  - `.vli` rows keep only stage, logo, name and budget.
  - Segments, tabs and view bars become scroll strips.
  - Boards swipe column by column.
  - `.split` stacks the list over the detail, and tapping a row scrolls to the detail.
  - Sheets go near full-screen.
  - Create buttons go icon-only via `.m-hide`.
- **Don't shrink desktop visualisations onto phones; give them a phone-native form.** The timeline is the example: ≤760 renders `TimelineStack`, with two-line rows (who + dates, then a full-width bar), one sticky shared scale and a Today line through every row. 761–960 keeps the Gantt with a narrow name column and a Fit toggle.
- New components: give flex text columns `.grow` (shrinks via `min-width:0`), and add a mobile.css rule if a row has more than about 3 trailing columns.

## 6. Tokens
`src/app/app.css` holds everything as CSS variables on `html[data-variant='app']`, with a dark mode. Never hard-code colours in components; use `var(--fg|--muted|--line|--green|…)`.
