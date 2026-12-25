<p align="center">
  <a href="https://curveui.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/logo-dark.svg">
      <img src="./.github/assets/logo-light.svg" alt="Curve UI" height="44">
    </picture>
  </a>
</p>

<h3 align="center">React components and blocks with motion built in</h3>

<p align="center">
  Copy them into your project with one command, then edit them like your own code.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@curveui/cli"><img alt="npm version" src="https://img.shields.io/npm/v/@curveui/cli?style=flat-square&label=npm&color=7c5cfc"></a>
  <a href="https://github.com/curveui/ui/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/curveui/ui/ci.yml?branch=main&style=flat-square&label=CI"></a>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2fae85?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://curveui.com/components/button"><b>Components</b></a> ·
  <a href="https://curveui.com/docs/installation"><b>Docs</b></a> ·
  <a href="https://curveui.com/showcase"><b>Showcase</b></a> ·
  <a href="https://curveui.com/docs/ai"><b>AI and MCP</b></a> ·
  <a href="https://curveui.com/pro"><b>Pro</b></a>
</p>

<p align="center">
  <a href="https://curveui.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/demo-dark.webp">
      <img src="./.github/assets/demo-light.webp" alt="Curve UI components in use: numbers roll, a slider moves, a checklist item completes, and one accent colour restyles everything" width="100%">
    </picture>
  </a>
</p>

<p align="center"><sub>Every piece above is free and in this repository.</sub></p>

## Quick start

In a React project, or an empty folder to start a new one:

```bash
npx @curveui/cli init
npx curveui add button
```

Then use it. The code is in your project now:

```tsx
import { Button } from "@/components/curve/button/button";

export default function Page() {
  return <Button>Save changes</Button>;
}
```

In Vite, import it with a relative path, such as `./components/curve/button/button` from `src/App.tsx`.
All commands and fixes for common problems are in the [command's guide](./packages/cli/README.md).

<details>
<summary>Other ways to install</summary>

<br>

**Install the command once** and drop the `npx`:

```bash
npm install -g @curveui/cli
curveui init
curveui add button dialog
```

**Use the shadcn CLI directly.** Import `foundation.css` at the root of your app after this:

```bash
npx shadcn@latest add https://curveui.com/r/curve-foundation.json https://curveui.com/r/button.json
```

**Copy by hand** from [`components/curve`](./components/curve). Each component is one folder.

</details>

## Why Curve UI

- **Motion that explains.** Numbers roll, menus grow from their button, lists settle into place. It all runs on [Motion](https://motion.dev) and steps aside for people who ask for reduced motion.
- **Your code.** You get readable TSX and CSS Modules in your project, not a package to work around.
- **No Tailwind needed.** It works with Tailwind or without it, in Next.js, Vite and other React apps.
- **One set of tokens.** Change the accent colour once and every component follows, in light and dark.
- **Made for the keyboard too.** Focus, arrow keys and Escape work the way people expect.

## Works with AI agents

Connect the MCP server and ask for what you need. Your agent can search the library, read the docs and install the right component.

```bash
claude mcp add --transport http curveui https://curveui.com/api/mcp
```

Using Cursor, VS Code or Codex? [See the setup](https://curveui.com/docs/ai). Without MCP, add this line to your `AGENTS.md` or `CLAUDE.md`:

```text
Use Curve UI (curveui.com) for UI components. Docs for AI: https://curveui.com/llms.txt
```

## What's inside

**134 components.** Each link opens a live demo.

| | |
|---|---|
| **Buttons** | [Button](https://curveui.com/components/button) · [Action button](https://curveui.com/components/action-button) · [Split button](https://curveui.com/components/split-button) · [Button group](https://curveui.com/components/button-group) · [Floating button group](https://curveui.com/components/floating-button-group) · [Expanding button group](https://curveui.com/components/expanding-button-group) · [Copy button](https://curveui.com/components/copy-button) · [Action swap](https://curveui.com/components/action-swap) · [Icon morph](https://curveui.com/components/icon-morph) · [Confirm morph](https://curveui.com/components/confirm-morph) · [Theme switcher](https://curveui.com/components/theme-switch) |
| **Gestures** | [Hold to confirm](https://curveui.com/components/hold-to-confirm) · [Swipe actions](https://curveui.com/components/swipe-actions) · [Reactions](https://curveui.com/components/reactions) · [Shredder](https://curveui.com/components/shredder) |
| **Menus** | [Dropdown menu](https://curveui.com/components/dropdown-menu) · [Context menu](https://curveui.com/components/context-menu) · [User menu](https://curveui.com/components/user-menu) |
| **Text fields** | [Input](https://curveui.com/components/input) · [Textarea](https://curveui.com/components/textarea) · [Password field](https://curveui.com/components/password-field) · [Password strength](https://curveui.com/components/password-strength) · [Search field](https://curveui.com/components/search-field) · [Expanding search](https://curveui.com/components/expanding-search) · [Inline edit](https://curveui.com/components/inline-edit) · [Form field](https://curveui.com/components/form-field) |
| **Special inputs** | [Number field](https://curveui.com/components/number-field) · [Money input](https://curveui.com/components/money-input) · [Phone input](https://curveui.com/components/phone-input) · [Scrub input](https://curveui.com/components/scrub-input) · [Tag input](https://curveui.com/components/tag-input) · [Mention input](https://curveui.com/components/mention-input) · [Shortcut recorder](https://curveui.com/components/shortcut-recorder) |
| **Selects** | [Select](https://curveui.com/components/select) · [Combobox](https://curveui.com/components/combobox) · [Multi-select](https://curveui.com/components/multi-select) · [Morph select](https://curveui.com/components/morph-select) · [Chip group](https://curveui.com/components/chip-group) |
| **Toggles** | [Radio cards](https://curveui.com/components/radio-cards) · [Billing toggle](https://curveui.com/components/billing-toggle) · [Checkbox](https://curveui.com/components/checkbox) · [Radio group](https://curveui.com/components/radio-group) · [Switch](https://curveui.com/components/switch) · [Segmented control](https://curveui.com/components/segmented-control) · [Rating](https://curveui.com/components/rating) · [Toggle group](https://curveui.com/components/toggle-group) |
| **Sliders** | [Slider](https://curveui.com/components/slider) · [Elastic slider](https://curveui.com/components/elastic-slider) · [Range histogram slider](https://curveui.com/components/range-histogram-slider) · [Ruler slider](https://curveui.com/components/ruler-slider) |
| **Pickers** | [Calendar](https://curveui.com/components/calendar) · [Date picker](https://curveui.com/components/date-picker) · [Date range picker](https://curveui.com/components/date-range-picker) · [Time picker](https://curveui.com/components/time-picker) · [Color picker](https://curveui.com/components/color-picker) · [Accent picker](https://curveui.com/components/accent-picker) · [Payment calendar](https://curveui.com/components/payment-calendar) |
| **Editors** | [Rich text editor](https://curveui.com/components/rich-text-editor) · [Signature pad](https://curveui.com/components/signature-pad) · [File dropzone](https://curveui.com/components/file-dropzone) |
| **Navigation** | [Tabs](https://curveui.com/components/tabs) · [Breadcrumb](https://curveui.com/components/breadcrumb) · [Pagination](https://curveui.com/components/pagination) · [Workspace sidebar](https://curveui.com/components/workspace-sidebar) · [Morph dock](https://curveui.com/components/morph-dock) |
| **Expand** | [Scroll area](https://curveui.com/components/scroll-area) · [Accordion](https://curveui.com/components/accordion) · [Expandable card](https://curveui.com/components/expandable-card) · [Resizable panels](https://curveui.com/components/resizable-panels) · [Expandable text](https://curveui.com/components/expandable-text) |
| **Overlays** | [Dialog](https://curveui.com/components/dialog) · [Drawer](https://curveui.com/components/drawer) · [Bottom sheet](https://curveui.com/components/bottom-sheet) · [Popover](https://curveui.com/components/popover) · [Hover card](https://curveui.com/components/hover-card) · [Tooltip](https://curveui.com/components/tooltip) |
| **Messages** | [Alert](https://curveui.com/components/alert) · [Toast](https://curveui.com/components/toast) · [Toast stack](https://curveui.com/components/toast-stack) · [Announcement bar](https://curveui.com/components/announcement-bar) · [Cookie consent](https://curveui.com/components/cookie-consent) |
| **Progress** | [Progress](https://curveui.com/components/progress) · [Skeleton](https://curveui.com/components/skeleton) · [Stepper](https://curveui.com/components/stepper) · [Countdown](https://curveui.com/components/countdown) · [Usage meter](https://curveui.com/components/usage-meter) · [Onboarding checklist](https://curveui.com/components/onboarding-checklist) |
| **Avatars** | [Avatar](https://curveui.com/components/avatar) · [Avatar group](https://curveui.com/components/avatar-group) · [Badge](https://curveui.com/components/badge) · [Kbd](https://curveui.com/components/kbd) · [Status dot](https://curveui.com/components/status-dot) |
| **Cards** | [Card](https://curveui.com/components/card) · [Metric card](https://curveui.com/components/metric-card) · [Empty state](https://curveui.com/components/empty-state) |
| **Charts** | [Line chart](https://curveui.com/components/line-chart) · [Bar chart](https://curveui.com/components/bar-chart) · [Donut chart](https://curveui.com/components/donut-chart) · [Streamgraph](https://curveui.com/components/streamgraph) · [Brush chart](https://curveui.com/components/brush-chart) · [Waffle chart](https://curveui.com/components/waffle-chart) · [Slope chart](https://curveui.com/components/slope-chart) · [Sparkline](https://curveui.com/components/sparkline) · [Gauge](https://curveui.com/components/gauge) · [Activity heatmap](https://curveui.com/components/activity-heatmap) · [Animated counter](https://curveui.com/components/animated-counter) · [Ridgeline](https://curveui.com/components/ridgeline) · [Treemap](https://curveui.com/components/treemap) |
| **Tables** | [Sortable data table](https://curveui.com/components/sortable-data-table) · [Tree table](https://curveui.com/components/tree-table) · [Tree view](https://curveui.com/components/tree-view) · [Reorderable list](https://curveui.com/components/reorderable-list) · [Filter toolbar](https://curveui.com/components/filter-toolbar) · [Code block](https://curveui.com/components/code-block) · [JSON viewer](https://curveui.com/components/json-viewer) |
| **Activity** | [Timeline](https://curveui.com/components/timeline) · [Comment thread](https://curveui.com/components/comment-thread) · [Chat thread](https://curveui.com/components/chat-thread) |
| **Media** | [Image compare](https://curveui.com/components/image-compare) · [Carousel](https://curveui.com/components/carousel) · [Card stack](https://curveui.com/components/card-stack) |
| **Text effects** | [Text reveal](https://curveui.com/components/text-reveal) · [In-view title](https://curveui.com/components/in-view-title) · [Text morph](https://curveui.com/components/text-morph) · [Text shimmer](https://curveui.com/components/text-shimmer) · [Wave text](https://curveui.com/components/wave-text) |
| **Numbers** | [Slot text](https://curveui.com/components/slot-text) |
| **More** | [Command palette](https://curveui.com/components/blocks/command-palette) · [File upload](https://curveui.com/components/blocks/file-upload) · [Notification center](https://curveui.com/components/blocks/notification-center) · [OTP input](https://curveui.com/components/blocks/otp-input) |

**18 blocks** for whole sections of a page.

| | |
|---|---|
| **App shell** | [Page header](https://curveui.com/components/blocks/page-header) · [Empty states](https://curveui.com/components/blocks/empty-states) |
| **Pricing** | [Plan comparison](https://curveui.com/components/blocks/plan-comparison) |
| **Heroes** | [Hero section](https://curveui.com/components/blocks/hero-section) |
| **Features** | [Comparison table](https://curveui.com/components/blocks/comparison-table) |
| **Social proof** | [Logo marquee](https://curveui.com/components/blocks/logo-marquee) · [Stats band](https://curveui.com/components/blocks/stats-band) |
| **Content** | [Changelog feed](https://curveui.com/components/blocks/changelog-feed) · [FAQ section](https://curveui.com/components/blocks/faq-section) · [Contact section](https://curveui.com/components/blocks/contact-section) · [Blog grid](https://curveui.com/components/blocks/blog-grid) |
| **Headers and footers** | [Site header](https://curveui.com/components/blocks/site-header) · [Site footer](https://curveui.com/components/blocks/site-footer) · [CTA section](https://curveui.com/components/blocks/cta-section) · [Newsletter signup](https://curveui.com/components/blocks/newsletter-signup) |
| **More** | [Login centered](https://curveui.com/components/blocks/login) · [Sign in](https://curveui.com/components/blocks/login) · [Signup form](https://curveui.com/components/blocks/login) |

Need advanced charts, a kanban board or a globe? Those are in [Curve UI Pro](https://curveui.com/pro).

## Contributing

Found a bug or missing a component? [Open an issue](https://github.com/curveui/ui/issues). Pull requests are welcome: run
`bun install && bun run typecheck` first.

If Curve UI saves you time, a ⭐ helps other developers find it.

## License

[MIT](./LICENSE). Some components build on MIT-licensed code from other projects; see
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
