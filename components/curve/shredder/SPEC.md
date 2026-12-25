# Shredder

Delete by dropping a page into a paper shredder. It comes out as strips, and undo runs the machine backwards until the page is whole again.

**Family:** Actions
**Shelf:** Showcase

## When to use
- To delete things that look like pages or pictures: files, drafts, notes, invoices, photos.
- When deleting should feel final but still be easy to take back.

## When not to use
- For rows in a table or long lists: use **swipe actions** or a button with an undo **toast**.
- For something that cannot be undone, such as closing an account: use **hold to confirm** or a **dialog**.

## Usage
```tsx
import { useState } from "react";
import { Shredder } from "@/components/curve/shredder/shredder";

const files = [
  { id: "a", name: "Old contract.pdf", page: <img src="/thumbs/contract.png" alt="" /> },
  { id: "b", name: "Draft 3.doc", page: <img src="/thumbs/draft.png" alt="" /> },
];

export function Files() {
  const [items, setItems] = useState(files);
  return (
    <Shredder
      items={items}
      onShred={(item) => setItems((list) => list.filter((i) => i.id !== item.id))}
      onRestore={(item) => setItems((list) => files.filter((f) => f.id === item.id || list.some((i) => i.id === f.id)))}
    />
  );
}
```

## Anatomy
| Part | What it is |
|---|---|
| Pages | Three to a row, each a 3 by 4 sheet with its name below |
| Slot | Where a page goes in |
| Front | What just happened, and one button: Shred or Undo |
| Bin | Clear, so the strips stay in view |

## Props
| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `ShredderItem[]` | required | `id`, `name` and `page`, which is any markup that fills the sheet |
| `onShred` | `(item) => void` | | The whole page is through. Delete it here |
| `onRestore` | `(item) => void` | | Undo brought back a page that `onShred` was called for |
| `undoLimit` | `number` | `3` | How many of the last pages can still come back |
| `emptyText` | `string` | `"Nothing left to shred"` | Shown when every page is gone |
| `className`, `...rest` | | | Reach the root |

## States
| State | Look |
|---|---|
| Picked | An outline round the page; the button says Shred |
| In the hand | The page grows and leans a little as it moves |
| Shredding | A green light, and the machine hums |
| Undo | The strips climb back in and the page flies home |
| Empty | One line of text |

## Keyboard interactions
| Key | Does |
|---|---|
| Tab | Moves between pages, then to the button |
| Enter or Space | Picks a page, or lets it go |
| Delete or Backspace | Shreds the picked pages, or the one in focus |
| Cmd or Ctrl with Z | Undo |
| Escape | Lets go of every picked page |

## Accessibility
- Every page is a button with its name. Dragging is a second way in: picking and pressing Shred does the same.
- What was shredded or brought back is announced.
- After a delete, focus moves to the next page.

## Motion
- The page follows the hand exactly. Once a tenth of it is in the slot, the machine takes the rest.
- Every strip's place depends only on time, so undo is the same movement backwards, from any moment.
- **Reduced motion:** the page is simply gone or back, with no dragging.

## Responsive behavior
- Fills a phone and stops at 22rem. On touch, hold a page for a moment to pick it up; a quick swipe scrolls.

## Performance
- Strips are copies of the page, made when it is picked up and removed when it can no longer come back. Keep `page` light: a picture or a few elements.
- Nothing runs while nothing moves.

## Notes for AI
- `onShred` runs when the page is all the way through. If someone presses Undo before that, neither callback runs.
- `onRestore` must put the item back in `items`, in its old place.
- For a permanent delete on the server, wait until undo is no longer wanted, or keep the item in a trash.
