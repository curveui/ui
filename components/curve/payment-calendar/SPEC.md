# Payment calendar

Subscriptions and bills on a paper desk pad. Pull the corner and the page bends, tears off and shows the next month.

**Family:** App UI
**Shelf:** Showcase

## When to use
- To show someone what they pay each month and what is still to come: a finance app, a billing page, a subscription tracker.

## When not to use
- For meetings and anything with a time of day: use the event calendar.
- To pick a date in a form: use the date picker.
- For more than about ten payments a day. A day shows two icons.

## Usage
```tsx
import { PaymentCalendar } from "@/components/curve/payment-calendar/payment-calendar";

const payments = [
  { id: "rent", name: "Rent", amount: 1450, date: "2026-01-01", repeat: "monthly" as const },
  { id: "studio", name: "Design tool", amount: 16, date: "2026-01-21", repeat: "monthly" as const },
];

export function Subscriptions() {
  return <PaymentCalendar payments={payments} />;
}
```

## Anatomy
| Part | Spec (tokens) |
|---|---|
| Total | `--font-display`, `--text-4xl`; rolls to the new amount |
| Pad | Up to 27rem wide, page 24.5rem tall, a glued white edge on top and a line of perforations |
| Day | A number, or the payment's icon as a sticker with the date on its corner |
| List | What is still to pay, or what falls on the chosen days |

## Props
| Prop | Type | Default | Notes |
|---|---|---|---|
| `payments` | `Payment[]` | required | `id`, `name`, `amount`, `date`, and optional `repeat`, `failed`, `icon` |
| `month`, `defaultMonth`, `onMonthChange` | `"2026-12"` | this month | |
| `today` | `"2026-12-17"` | the reader's day | Days before it count as paid |
| `currency`, `locale` | `string` | `"USD"`, `"en-US"` | Used for amounts, months and weekdays |
| `weekStartsOn` | `0 \| 1 \| 6` | `1` | 0 is Sunday |
| `onSelectionChange` | `(selection) => void` | | First day, last day and total, or null |
| `className`, `...rest` | | | Reach the root |

## States
| State | Look |
|---|---|
| Paid | A tick beside the date |
| Due | The date alone |
| Failed | A red date with a warning sign, and a line in the list |
| Today | The date in a filled circle |
| Chosen days | Marked with a highlighter; the total and the list follow |
| Nothing due | "Nothing is due." |

## Keyboard interactions
| Key | Does |
|---|---|
| Arrow keys | Move between days, and on to the next page at the edge |
| Page Up, Page Down | Previous or next month |
| Enter or Space | Choose a day, or let it go |
| Shift with the arrow keys | Choose several days |
| Escape | Clear the choice |

## Accessibility
- Every day says its date, payments, amounts and status. Status never depends on colour alone.
- The new total is announced when the month or the choice changes.
- Peeling is a second way to turn the page. The arrow buttons do the same.

## Motion
- The corner follows the finger. After a tenth of the page's height it tears off by itself; let go before that and it falls back.
- **Reduced motion:** the page changes at once and cannot be peeled.

## Responsive behavior
- Fills a phone screen and stops at 27rem. Swiping up and down over the days still scrolls the page.

## Performance
- The page is ordinary text and buttons. It is copied into strips when it is touched, each with only the rows it can show, and the copies are removed after.

## Notes for AI
- Pass `icon` as something that fills a square, such as an SVG with its own background.
- `failed` lists the exact days that did not go through. A payment due today is not paid until tomorrow.
- Give it room above: a torn page flies over what is there.
