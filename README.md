# domain-values

Show each value in your domain the same way everywhere. Zero dependencies. React is the only peer. No hooks and no context, so it works in server components.

## Install

Not published yet. `pnpm pack` makes the package file; install that file in your app.

## The file

```tsx
import { defineValues } from "domain-values"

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
```

A display is a line, or `{ show, format, classes }`. `format` and `classes` are keyed by the keys in `show`; `classes` also has `all`. A class is a text, or a function of the value.
The type of a key comes from its `format` function, else `string | number`. A key may be null or undefined, but it can't be left out.

## Use

```tsx
<values.phone value={p} display="full" className="text-lg" />
values.phone.text(p, "full") // plain text: a title, a file, an email
```

A format can return text or an icon: `arrow: (n: number) => (n < 0 ? <Down /> : <Up />)`. Plain text leaves the icon out, so give it a key of its own.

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
- The value in a class function is not typed: `(v) => ...` accepts any key. Write `(v: { amount: number }) => ...` to have it checked.

Wrong displays, missing keys, and a `format` or `classes` entry for a key that `show` does not have are type errors.
