# Workspace sidebar

The main navigation of an app, with a workspace switcher, sections, pages inside pages and an account menu. Drag its edge to resize it, or push it in to fold it down to icons.

**Family:** Navigation
**Shelf:** Component

## When to use
- For an app with more than about five places to go, where people move between them all day.
- When people belong to more than one workspace, team or client.

## When not to use
- For a marketing site: use **site header**.
- For a handful of views of the same thing: use **tabs**.
- For files and deep folders: use **tree view**. This goes one level deep.

## Usage
```tsx
import { WorkspaceSidebar } from "@/components/curve/workspace-sidebar/workspace-sidebar";
import { FolderKanban, Home, Inbox } from "lucide-react";

const sections = [
  { id: "main", items: [
    { id: "home", label: "Home", icon: <Home size={16} />, href: "/" },
    { id: "inbox", label: "Inbox", icon: <Inbox size={16} />, href: "/inbox", count: 4 },
    { id: "projects", label: "Projects", icon: <FolderKanban size={16} />, items: [
      { id: "website", label: "Website", href: "/projects/website" },
      { id: "launch", label: "Spring launch", href: "/projects/launch" },
    ] },
  ] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", height: "100dvh" }}>
      <WorkspaceSidebar
        sections={sections}
        workspaces={[{ id: "acme", name: "Acme", detail: "12 members" }]}
        user={{ name: "Ines Okafor", detail: "ines@acme.dev" }}
        userActions={[{ label: "Sign out" }]}
      />
      <main style={{ flex: 1, minWidth: 0 }}>{children}</main>
    </div>
  );
}
```

## Anatomy
| Part | What it is |
|---|---|
| Workspace | The current workspace, and a menu to change it |
| Search | Shown when you pass `onSearch` |
| Sections | Optional headings; each row has an icon, a label and a count |
| Pages inside | One level, hanging from a line under the icon |
| Account | The person signed in, with your actions |
| Edge | Drag to resize, click to fold |

## Props
| Prop | Type | Default | Notes |
|---|---|---|---|
| `sections` | `SidebarSection[]` | required | `id`, optional `label`, and `items` with `id`, `label`, `icon`, `href`, `count` and their own `items` |
| `value`, `defaultValue`, `onValueChange` | `string` | first item | The id of the current page |
| `workspaces` | `SidebarWorkspace[]` | required | `id`, `name`, `detail`, `logo` |
| `workspace`, `defaultWorkspace`, `onWorkspaceChange` | `string` | first workspace | |
| `user`, `userActions` | `{ name, detail, avatar }`, `SidebarAction[]` | | The account row and its menu |
| `onSearch` | `() => void` | | Shows the search row |
| `folded`, `defaultFolded`, `onFoldedChange` | `boolean` | `false` | |
| `defaultWidth`, `onWidthChange` | `number` | `256` | From 208 to 360 pixels |
| `fill` | `boolean` | `false` | Fills its parent, without the edge. For a drawer on phones |
| `shortcut` | `boolean` | `true` | Ctrl or Command with B |
| `children` | `ReactNode` | | Between the pages and the account, such as a usage meter |

## States
| State | Look |
|---|---|
| Current page | A raised sheet that glides to the new row |
| Current page inside a closed group | The group is marked instead |
| Something new | A number; a dot on the icon when folded |
| Folded | Icons only, with the name beside them on hover or focus |

## Keyboard interactions
| Key | Does |
|---|---|
| Tab | Moves through the rows and out |
| Up, Down | Move between rows |
| Enter or Space | Open the page, or open and close a group |
| Ctrl or Command with B | Fold or unfold, except while writing |
| Left, Right on the edge | Narrower or wider; it folds past the narrowest |
| Enter on the edge | Fold or unfold |

## Accessibility
- A `nav` landmark. The current page has `aria-current`, groups say whether they are open.
- The edge is a separator with a value, so it works without dragging.
- Folded rows keep their full names for screen readers.

## Motion
- The edge follows the pointer. Pull it 20 pixels past its narrowest and it folds by itself; pull back and it opens again.
- Icons never move while it folds: only the space beside them closes.
- **Reduced motion:** it changes size at once.

## Responsive behavior
- On phones, put it in a **drawer** with `fill`. Rows grow to 44 pixels on touch screens.

## Notes for AI
- Give the parent a height and `display: flex`; the sidebar fills the height.
- Links use the element from `CurveProvider`, so wrap the app with your router's Link.
- With a router, pass `value` from the current path.
- To remember the width and folded state, save them from `onWidthChange` and `onFoldedChange`.
