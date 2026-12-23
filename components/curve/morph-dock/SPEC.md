# Morph dock

A floating row of icons that turns into what you tap: a search box, a player, a menu or your notifications. It is one shape that grows and shrinks, so people never lose their place.

**Family:** Navigation
**Shelf:** Component

## When to use
- For three to seven things people reach for all the time, in an app, an editor, a dashboard or a portfolio.
- When an action is short: find something, add something, pause the music, read the latest news.
- As the bottom menu on phones.

## When not to use
- For many pages: use **workspace sidebar**.
- For long forms or reading: open a page, a **drawer** or a **dialog**.
- For one main button with a few actions: use **floating button group**.

## Usage
```tsx
import { MorphDock } from "@/components/curve/morph-dock/morph-dock";
import { Bell, Home, Plus, Search } from "lucide-react";

export function AppDock() {
  return (
    <MorphDock
      fixed
      current="home"
      items={[
        { id: "home", label: "Home", icon: <Home />, href: "/" },
        { id: "search", label: "Search", icon: <Search />, panel: <input data-autofocus placeholder="Search" aria-label="Search" /> },
        { id: "add", label: "Create", icon: <Plus />, panel: (close) => <button onClick={close}>New note</button> },
        { id: "news", label: "Notifications", icon: <Bell />, badge: 3, divider: true, panel: <p>Three new messages</p> },
      ]}
    />
  );
}
```

## Anatomy
| Part | What it is |
|---|---|
| Row | The icons. It stays in one place, whatever is open |
| Mark | One soft square behind the open item, or the current page |
| Panel | Your content, above the row |
| Badge | A number or a dot |

## Props
| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `MorphDockItem[]` | required | See below |
| `open`, `defaultOpen`, `onOpenChange` | `string \| null` | `null` | The id of the open panel |
| `current` | `string` | | The id of the page people are on |
| `fixed` | `boolean` | `false` | Stays at the bottom of the window |
| `aria-label` | `string` | `"Dock"` | Names the row |

Each item:

| Field | Type | Notes |
|---|---|---|
| `id`, `label`, `icon` | `string`, `string`, `ReactNode` | Required. The label shows beside the pointer |
| `panel` | `ReactNode` or `(close) => ReactNode` | What the dock turns into |
| `width` | `number` | Panel width in pixels, 340 if left out |
| `href`, `onSelect` | `string`, `() => void` | For a plain link or button |
| `badge` | `number \| boolean` | A number, or `true` for a dot |
| `divider` | `boolean` | A thin line before it |

## States
| State | Look |
|---|---|
| Closed | The row, with the current page marked |
| Open | Grows upwards to fit the panel; the mark moves to its icon |
| Another icon pressed | The same shape changes size, and the content slides that way |
| Something new | A badge on the icon |

## Keyboard interactions
| Key | Does |
|---|---|
| Tab | Into the row, then on to the panel's controls |
| Left, Right, Home, End | Move between icons |
| Enter or Space | Open or close the panel, or follow the link |
| Escape | Close, and go back to the icon |

## Accessibility
- The row is a toolbar with one tab stop. Icons say whether their panel is open.
- Opening moves focus into the panel: to the element marked `data-autofocus`, or the panel itself.
- Badges are read as part of the name, such as "Notifications, 3 new".

## Motion
- Size changes on one spring without a bounce. It can be interrupted at any point.
- Icons never move sideways, so the next one is where people left it.
- **Reduced motion:** the size changes at once.

## Responsive behavior
- A panel is never wider than the space around it, and scrolls inside when it is taller than two thirds of the screen.
- Icons are 44 pixels for fingers. With `fixed`, it stays clear of the home bar.

## Notes for AI
- Give it room above: without `fixed` it opens upwards over what is there.
- Six icons need about 310 pixels. Keep to seven at most.
- Links use the element from `CurveProvider`, so wrap the app with your router's Link.
- Call `close` after a choice, so the dock folds itself away.
