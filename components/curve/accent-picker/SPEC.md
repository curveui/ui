# Accent picker

A row of accent swatches with a custom swatch that opens a compact OKLCH picker, so a theme can take any colour.

**Family:** Inputs
**Shelf:** Component

## When to use
- Letting people choose the accent of an app, a workspace or a profile: a few tuned presets first, any colour after.
- Settings and appearance menus, where the choice re-themes the page right away.
- Anywhere the colour will be used as an accent (buttons, links, selection), so it should stay readable and on screen.

## When not to use
- Use **color picker** for a general colour field: opacity, several formats, an eyedropper and saved swatches.
- Use **segmented control** or **radio group** when the options are names, not colours.
- Use plain swatches without `custom` when the brand only allows its own colours.

## Usage
```tsx
import { useState } from "react";
import { AccentPicker } from "@/components/curve/accent-picker/accent-picker";

export function AppearanceSettings() {
  const [accent, setAccent] = useState("blue");
  return <AccentPicker value={accent} onValueChange={setAccent} />;
}
```

`onValueChange` receives a preset's `value` ("blue") or, for a custom pick, a hex colour ("#2f6bff"). To theme the whole page from it,
set the accent on `<html>`. The foundation (`foundation.css`) derives every accent shade, for light and dark, from the one colour:

```tsx
function applyAccent(value: string) {
  const root = document.documentElement;
  if (value.startsWith("#")) {
    root.style.setProperty("--accent-custom", value);
    root.dataset.accent = "custom";
  } else {
    root.style.removeProperty("--accent-custom");
    root.dataset.accent = value;
  }
}
```

Keep the choice (in `localStorage` or the user's settings) and apply it again on load. Text on the accent flips from white to
near-black above lightness 0.62, where the preset accents flip too.

## Anatomy
| Part | Spec (tokens) |
|---|---|
| Root | Grid, gap `--space-3`, full width |
| Swatches | One row that shares the width evenly; swatches shrink a little rather than wrap when it is tight; gap `--space-2` (`--space-1` at `sm`) |
| Swatch | 28px circle (24px at `sm`) with a hairline edge; selected adds a `--surface` gap and a `--foreground` ring, so nothing resizes |
| Check | Half the swatch; white, or near-black on light colours |
| Custom swatch | Every hue as a ring around the colour picked so far |
| Tone area | 5:3, `--radius-control`, at the current hue: lightness down; across, how vivid, as a share of the most that lightness can be on screen. So the whole area is usable: the left edge is grey, the right edge the most vivid colour there is |
| Hue slider | 12px track of every hue at one lightness; 16px thumb in the current hue |
| Hex field | `--control-height-sm`, tabular figures; applies on Enter or blur |

## Props
| Prop | Type | Default | Notes |
|---|---|---|---|
| `value` / `defaultValue` | `string` | `"neutral"` | A preset's `value`, or a hex colour for a custom pick |
| `onValueChange` | `(value: string) => void` | | Preset `value` or `#rrggbb` |
| `options` | `AccentOption[]` | Curve UI's eight accents | `{ value, label, color }`; `color` is hex or `oklch()` |
| `custom` | `boolean` | `true` | Show the custom swatch and picker |
| `label` | `string` | `"Accent"` | Accessible name of the swatch group |
| `size` | `"sm" \| "md"` | `"md"` | |
| `className`, `...rest` | | | Reach the root |

Also exported: `defaultAccents`, `parseColor`, `oklchToHex`, `maxChroma`, `vividness`.

## States
| State | Look |
|---|---|
| Rest | Swatches with a hairline edge |
| Hover (mouse) | A `--border-strong` ring |
| Selected | `--foreground` ring and a check |
| Custom selected | The picker grows open below the row |
| Focus | 2px accent outline, offset from the ring |
| Invalid hex | `--danger` border until fixed or Escape |

## Keyboard interactions
| Key | Does |
|---|---|
| Tab | Into the swatch row (one stop), then the tone area, hue slider and hex field when the picker is open |
| Arrow keys (swatches) | Move to the next or previous swatch and select it; wraps |
| Home / End (swatches) | First or last swatch |
| Arrow left / right (tone area) | Less or more vivid; Shift takes bigger steps |
| Arrow up / down (tone area) | Lighter or darker; Shift takes bigger steps |
| Arrows (hue slider) | Turn the hue by one degree; the colour keeps how vivid it is |
| Enter (hex field) | Apply the typed colour; Escape puts the current one back |

## Accessibility
- The swatches are a `radiogroup` of `radio` buttons with names ("Blue", "Custom color, #2f6bff").
- The tone area is a `slider` whose value text reads lightness and vividness; the hue is a native range input.
- The custom swatch points at the picker with `aria-controls`.
- Off-screen colours are never offered: picks are pulled back into sRGB, so the hex always matches what is shown.
- With forced colours the selected swatch gets a system outline.

## Motion
- Swatches press to 0.9 on the snappy spring; the check scales in and fades out.
- The picker opens and closes on the smooth spring (height and opacity), and reverses cleanly when interrupted.
- The tone thumb eases to a clicked point and follows a drag with no lag.
- Reduced motion: no scaling, the picker appears and disappears at once, the thumb jumps.

## Responsive behavior
- The swatch row shares any width evenly and stays one row; nine swatches fit at full size from about 320px.
- The tone area keeps its 5:3 shape at any width; drags on touch pick a colour instead of scrolling.

## Performance
- The tone area is a 240 × 144 canvas, redrawn only when the hue changes.
- Colour maths is plain OKLCH and sRGB arithmetic, with no dependencies.

## Notes for AI
- Keep presets as named values and store custom picks as hex; switch the page between `data-accent="<name>"` and `data-accent="custom"` with `--accent-custom`.
- Derive the rest of the accent set in CSS from the one colour (see Usage) instead of computing it in JavaScript.
