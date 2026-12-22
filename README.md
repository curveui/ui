<p align="center">
  <a href="https://curveui.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png">
      <img alt="Curve UI: React components and blocks with motion built in" src="./.github/assets/banner-light.png" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-111113?style=flat-square"></a>
  <a href="https://www.npmjs.com/package/@curveui/cli"><img alt="npm: @curveui/cli" src="https://img.shields.io/npm/v/@curveui/cli?style=flat-square&label=npm&color=111113"></a>
  <a href="https://github.com/curveui/ui/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/curveui/ui/ci.yml?branch=main&style=flat-square&label=CI"></a>
  <img alt="130 components" src="https://img.shields.io/badge/components-130-111113?style=flat-square">
  <img alt="18 blocks" src="https://img.shields.io/badge/blocks-18-111113?style=flat-square">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-111113?style=flat-square">
</p>

<p align="center">
  <a href="https://curveui.com/docs/introduction"><b>Docs</b></a> ·
  <a href="https://curveui.com/components/button"><b>Components</b></a> ·
  <a href="#install"><b>Install</b></a> ·
  <a href="https://curveui.com/docs/ai"><b>For AI tools</b></a> ·
  <a href="https://curveui.com/pro"><b>Pro</b></a>
</p>

Curve UI is 130 React components and 18 page blocks that move well out of the box.
You get the source, not a package: TSX and CSS Modules you can read, edit and keep. Animation runs on
[Motion](https://motion.dev), every component works from the keyboard, and every animation steps aside when
the visitor asks for reduced motion. It works in Next.js or Vite, with Tailwind or without it.

See every piece running at **[curveui.com](https://curveui.com)**.

## Install

Set up a React project once, then add any component or block by name:

```bash
npx @curveui/cli init
npx curveui add button
```

`init` works in an existing project, with or without shadcn or Tailwind. To start a new one, use
`npx @curveui/cli init my-app --next` or `--vite`. Its source is in [`packages/cli`](./packages/cli).

It also works with the shadcn CLI alone. Run this, then import `foundation.css` at the root of your app:

```bash
npx shadcn@latest add https://curveui.com/r/curve-foundation.json https://curveui.com/r/button.json
```

Both copy the files into your project and install what they need. You can also copy a folder from
`components/curve/` by hand.

## For AI tools

Point your coding agent at [`https://curveui.com/llms.txt`](https://curveui.com/llms.txt) and it can find, read and install any
component. A line for your `CLAUDE.md`, `AGENTS.md` or `.cursor/rules`:

```text
Use Curve UI (curveui.com) for UI components. Docs for AI: https://curveui.com/llms.txt
```

## Components

[Accent picker](https://curveui.com/components/accent-picker) · [Accordion](https://curveui.com/components/accordion) · [Action button](https://curveui.com/components/action-button) · [Action swap](https://curveui.com/components/action-swap) · [Activity heatmap](https://curveui.com/components/activity-heatmap) · [Alert](https://curveui.com/components/alert) · [Animated counter](https://curveui.com/components/animated-counter) · [Announcement bar](https://curveui.com/components/announcement-bar) · [Avatar](https://curveui.com/components/avatar) · [Avatar group](https://curveui.com/components/avatar-group) · [Badge](https://curveui.com/components/badge) · [Bar chart](https://curveui.com/components/bar-chart) · [Billing toggle](https://curveui.com/components/billing-toggle) · [Bottom sheet](https://curveui.com/components/bottom-sheet) · [Breadcrumb](https://curveui.com/components/breadcrumb) · [Brush chart](https://curveui.com/components/brush-chart) · [Button](https://curveui.com/components/button) · [Button group](https://curveui.com/components/button-group) · [Calendar](https://curveui.com/components/calendar) · [Card](https://curveui.com/components/card) · [Card stack](https://curveui.com/components/card-stack) · [Carousel](https://curveui.com/components/carousel) · [Chat thread](https://curveui.com/components/chat-thread) · [Checkbox](https://curveui.com/components/checkbox) · [Chip group](https://curveui.com/components/chip-group) · [Code block](https://curveui.com/components/code-block) · [Color picker](https://curveui.com/components/color-picker) · [Combobox](https://curveui.com/components/combobox) · [Command palette](https://curveui.com/components/command-palette) · [Comment thread](https://curveui.com/components/comment-thread) · [Confirm morph](https://curveui.com/components/confirm-morph) · [Context menu](https://curveui.com/components/context-menu) · [Cookie consent](https://curveui.com/components/cookie-consent) · [Copy button](https://curveui.com/components/copy-button) · [Countdown](https://curveui.com/components/countdown) · [Date picker](https://curveui.com/components/date-picker) · [Date range picker](https://curveui.com/components/date-range-picker) · [Dialog](https://curveui.com/components/dialog) · [Donut chart](https://curveui.com/components/donut-chart) · [Drawer](https://curveui.com/components/drawer) · [Dropdown menu](https://curveui.com/components/dropdown-menu) · [Elastic slider](https://curveui.com/components/elastic-slider) · [Empty state](https://curveui.com/components/empty-state) · [Expandable card](https://curveui.com/components/expandable-card) · [Expandable text](https://curveui.com/components/expandable-text) · [Expanding button group](https://curveui.com/components/expanding-button-group) · [Expanding search](https://curveui.com/components/expanding-search) · [File dropzone](https://curveui.com/components/file-dropzone) · [File upload](https://curveui.com/components/file-upload) · [Filter toolbar](https://curveui.com/components/filter-toolbar) · [Floating button group](https://curveui.com/components/floating-button-group) · [Form field](https://curveui.com/components/form-field) · [Gauge](https://curveui.com/components/gauge) · [Hold to confirm](https://curveui.com/components/hold-to-confirm) · [Hover card](https://curveui.com/components/hover-card) · [Icon morph](https://curveui.com/components/icon-morph) · [Image compare](https://curveui.com/components/image-compare) · [In view title](https://curveui.com/components/in-view-title) · [Inline edit](https://curveui.com/components/inline-edit) · [Input](https://curveui.com/components/input) · [Json viewer](https://curveui.com/components/json-viewer) · [Kbd](https://curveui.com/components/kbd) · [Line chart](https://curveui.com/components/line-chart) · [Mention input](https://curveui.com/components/mention-input) · [Metric card](https://curveui.com/components/metric-card) · [Money input](https://curveui.com/components/money-input) · [Morph select](https://curveui.com/components/morph-select) · [Multi select](https://curveui.com/components/multi-select) · [Notification center](https://curveui.com/components/notification-center) · [Number field](https://curveui.com/components/number-field) · [Onboarding checklist](https://curveui.com/components/onboarding-checklist) · [Otp input](https://curveui.com/components/otp-input) · [Pagination](https://curveui.com/components/pagination) · [Password field](https://curveui.com/components/password-field) · [Password strength](https://curveui.com/components/password-strength) · [Phone input](https://curveui.com/components/phone-input) · [Popover](https://curveui.com/components/popover) · [Progress](https://curveui.com/components/progress) · [Radio cards](https://curveui.com/components/radio-cards) · [Radio group](https://curveui.com/components/radio-group) · [Range histogram slider](https://curveui.com/components/range-histogram-slider) · [Rating](https://curveui.com/components/rating) · [Reactions](https://curveui.com/components/reactions) · [Reorderable list](https://curveui.com/components/reorderable-list) · [Resizable panels](https://curveui.com/components/resizable-panels) · [Rich text editor](https://curveui.com/components/rich-text-editor) · [Ridgeline](https://curveui.com/components/ridgeline) · [Ruler slider](https://curveui.com/components/ruler-slider) · [Scroll area](https://curveui.com/components/scroll-area) · [Scrub input](https://curveui.com/components/scrub-input) · [Search field](https://curveui.com/components/search-field) · [Segmented control](https://curveui.com/components/segmented-control) · [Select](https://curveui.com/components/select) · [Shortcut recorder](https://curveui.com/components/shortcut-recorder) · [Signature pad](https://curveui.com/components/signature-pad) · [Skeleton](https://curveui.com/components/skeleton) · [Slider](https://curveui.com/components/slider) · [Slope chart](https://curveui.com/components/slope-chart) · [Slot text](https://curveui.com/components/slot-text) · [Sortable data table](https://curveui.com/components/sortable-data-table) · [Sparkline](https://curveui.com/components/sparkline) · [Split button](https://curveui.com/components/split-button) · [Status dot](https://curveui.com/components/status-dot) · [Stepper](https://curveui.com/components/stepper) · [Streamgraph](https://curveui.com/components/streamgraph) · [Swipe actions](https://curveui.com/components/swipe-actions) · [Switch](https://curveui.com/components/switch) · [Tabs](https://curveui.com/components/tabs) · [Tag input](https://curveui.com/components/tag-input) · [Text morph](https://curveui.com/components/text-morph) · [Text reveal](https://curveui.com/components/text-reveal) · [Text shimmer](https://curveui.com/components/text-shimmer) · [Textarea](https://curveui.com/components/textarea) · [Theme switch](https://curveui.com/components/theme-switch) · [Theme switch eclipse](https://curveui.com/components/theme-switch-eclipse) · [Theme switch rise](https://curveui.com/components/theme-switch-rise) · [Theme switch split](https://curveui.com/components/theme-switch-split) · [Time picker](https://curveui.com/components/time-picker) · [Timeline](https://curveui.com/components/timeline) · [Toast](https://curveui.com/components/toast) · [Toast stack](https://curveui.com/components/toast-stack) · [Toggle group](https://curveui.com/components/toggle-group) · [Tooltip](https://curveui.com/components/tooltip) · [Tree table](https://curveui.com/components/tree-table) · [Tree view](https://curveui.com/components/tree-view) · [Treemap](https://curveui.com/components/treemap) · [Usage meter](https://curveui.com/components/usage-meter) · [User menu](https://curveui.com/components/user-menu) · [Waffle chart](https://curveui.com/components/waffle-chart) · [Wave text](https://curveui.com/components/wave-text)

## Blocks

[Blog grid](https://curveui.com/components/blocks/blog-grid) · [Changelog feed](https://curveui.com/components/blocks/changelog-feed) · [Comparison table](https://curveui.com/components/blocks/comparison-table) · [Contact section](https://curveui.com/components/blocks/contact-section) · [Cta section](https://curveui.com/components/blocks/cta-section) · [Empty states](https://curveui.com/components/blocks/empty-states) · [Faq section](https://curveui.com/components/blocks/faq-section) · [Hero section](https://curveui.com/components/blocks/hero-section) · [Login centered](https://curveui.com/components/blocks/login-centered) · [Logo marquee](https://curveui.com/components/blocks/logo-marquee) · [Newsletter signup](https://curveui.com/components/blocks/newsletter-signup) · [Page header](https://curveui.com/components/blocks/page-header) · [Plan comparison](https://curveui.com/components/blocks/plan-comparison) · [Sign in](https://curveui.com/components/blocks/sign-in) · [Signup form](https://curveui.com/components/blocks/signup-form) · [Site footer](https://curveui.com/components/blocks/site-footer) · [Site header](https://curveui.com/components/blocks/site-header) · [Stats band](https://curveui.com/components/blocks/stats-band)

## Contributing

Found a bug or want a component? [Open an issue](https://github.com/curveui/ui/issues). Pull requests are
welcome; `bun install && bun run typecheck` should pass before you send one.

If Curve UI saves you time, a star helps other developers find it.

## License

[MIT](./LICENSE). Some components build on MIT-licensed code from other projects; see
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
