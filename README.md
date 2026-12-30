# Value Presentation

[![npm](https://img.shields.io/npm/v/@teurons/value-presentation)](https://www.npmjs.com/package/@teurons/value-presentation) [![CI](https://github.com/teurons/value-presentation/actions/workflows/ci.yml/badge.svg)](https://github.com/teurons/value-presentation/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/teurons/value-presentation/blob/main/LICENSE)

![One price in code, and its three presentations: store $1,299, short $1.3K and invoice 1,299.00 USD](https://raw.githubusercontent.com/teurons/value-presentation/main/.github/card.png)

Show every value the right way, everywhere. Declare once, in one file, how your app shows a price, a date or a name. Then every screen shows it the same way.

- Zero dependencies.
- The core has no framework: it gives text and parts that any UI can draw.
- `@teurons/value-presentation/react` is a thin React adapter. No hooks and no context, so it works in server components.

[Website](https://domain-ui.dev/value-presentation) · [Docs](https://domain-ui.dev/docs/value-presentation)

## Install

```bash
npm install @teurons/value-presentation
```

## The file

```tsx
import { defineValues } from "@teurons/value-presentation"
import { toReact } from "@teurons/value-presentation/react"

export const values = defineValues({
  phone: {
    full: {
      show: "{countryCode} {number}",
      format: { number: (n: string) => `${n.slice(0, 5)} ${n.slice(5)}` },
      classes: { all: "font-mono", countryCode: "text-gray-500" },
    },
    short: "{number}",
  },
  change: {
    full: {
      show: "{amount} ({percent})",
      format: { amount: signedRupees, percent },
      classes: { all: (v) => (v.amount < 0 ? "text-red-600" : "text-green-600") },
    },
  },
})

export const V = toReact(values) // once, for React
```

A display is a line, or `{ show, format, classes }`. `format` and `classes` are keyed by the keys in `show`; `classes` also has `all`. A class is a text, or a function of the value.
The type of a key comes from its `format` function, else `string | number`. A key may be null or undefined, but it can't be left out.
A format gets its own key first and the whole value second: `amount: (n: number, v) => money(n, v.currency)`. It runs only when its own key is there; another key in `v` can still be null.

## Use

```tsx
<V.phone value={p} display="full" className="text-lg" />
values.phone.text(p, "full") // plain text: a title, a file, an email
values.phone.parts(p, "full") // { className, parts: (string | { key, content, className })[] }
```

A format can return text or an icon: `arrow: (n: number) => (n < 0 ? <Down /> : <Up />)`. Plain text leaves the icon out, so give it a key of its own.

Another framework needs about 15 lines: call `parts` and draw each part.

Each key is a `<span data-key>`; the whole is a `<span data-value data-display>`. Other span props pass through.

A missing value or key shows the empty mark, `—`. Change it, and plug in your class merger:

```ts
defineValues(defs, { empty: "n/a", cn: twMerge })
```

Without `cn`, classes are joined with a space.

## What it does not do

- It ships no formatters, looks or values. You write `format` and `classes`.
- Plugins need no code: a plugin is a package of plain functions that you use in `format`.
- No `as` prop, no JSON file, no CLI.

## Good to know

- A class function gets the whole value of its name (every key of every display), with its nulls: a key can be null here. Write `(v) => ...`, or type it `{ amount: number | null | undefined }`; `(v: { amount: number }) => ...` is a type error.
- A format or class used twice is an ordinary constant: `const arrow = (n: number) => ...`. Keep a whole display outside `defineValues` with `as const`, or its keys widen to `string`.
- A part that may be absent is a second display; the page chooses: `change == null ? <V.nav display="price" /> : <V.nav display="tile" />`.
- `{}` in a line is plain text. Only own entries are read, so a key named `toString` is fine.

Wrong displays, missing keys, and a `format` or `classes` entry for a key that `show` does not have are type errors.

## License

[MIT](https://github.com/teurons/value-presentation/blob/main/LICENSE)
