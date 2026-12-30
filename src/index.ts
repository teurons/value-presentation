type Raw = string | number
type Slots<S extends string> = S extends `${string}{${infer T}}${infer Rest}` ? T | Slots<Rest> : never
type Show<X> = X extends { show: infer S extends string } ? S : X extends string ? X : never
type Keys<X> = Slots<Show<X>>
type Format<X> = X extends { format: infer F } ? F : {}
type Fields<X> = { [K in Keys<X>]: K extends keyof Format<X> ? (Format<X>[K] extends (raw: infer P) => unknown ? P : Raw) | null | undefined : Raw | null | undefined }
type Merge<U> = (U extends unknown ? (u: U) => void : never) extends (i: infer I) => void ? { [K in keyof I]: I[K] } : never
type Value<Disp> = Merge<{ [N in keyof Disp]: Fields<Disp[N]> }[keyof Disp]>
type Only<T, K> = { [P in keyof T]: P extends K ? T[P] : { error: "this key is not in show" } }
type Checked<D> = {
  [V in keyof D]: {
    [N in keyof D[V]]: D[V][N] extends string
      ? D[V][N]
      : { [P in keyof D[V][N]]: P extends "classes" ? Only<D[V][N][P], Keys<D[V][N]> | "all"> : P extends "format" ? Only<D[V][N][P], Keys<D[V][N]>> : D[V][N][P] }
  }
}
type Def = {
  show: string
  format?: Record<string, (raw: never) => unknown>
  classes?: Record<string, string | ((value: any) => string)>
}
type Options = { empty?: string; cn?: (...classes: (string | undefined)[]) => string }
type Row = Record<string, Raw | null | undefined>
export type Parts = { className: string | undefined; parts: (string | { key: string; content: unknown; className: string | undefined })[] }
type Slot = { key: string } | string
type Plan = { slots: Slot[]; format: Record<string, (raw: Raw) => unknown>; classes: Record<string, string | ((value: Row) => string)> }

const join = (...classes: (string | undefined)[]) => classes.filter(Boolean).join(" ")

export function defineValues<const D extends Record<string, Record<string, string | Def>>>(defs: D & Checked<D>, options: Options = {}) {
  const { empty = "—", cn = join } = options
  const plans = new Map<string, Plan>()
  const plan = (name: string, display: string): Plan => {
    const id = `${name}\0${display}`
    let p = plans.get(id)
    if (!p) {
      const d = (defs as Record<string, Record<string, string | Def>>)[name]?.[display]
      if (d === undefined) throw new Error(`domain-values: no display "${display}" for "${name}"`)
      const def = typeof d === "string" ? { show: d } : d
      const slots = def.show.split(/\{([^}]+)\}/).map((s, i): Slot => (i % 2 ? { key: s } : s)).filter((s) => s !== "")
      p = { slots, format: (def.format ?? {}) as Plan["format"], classes: (def.classes ?? {}) as Plan["classes"] }
      plans.set(id, p)
    }
    return p
  }
  const klass = (p: Plan, key: string, row: Row | null | undefined) => {
    const c = p.classes[key]
    return typeof c === "function" ? (row ? c(row) : undefined) : c
  }
  const show = (p: Plan, key: string, row: Row): unknown => {
    const raw = row[key]
    return raw == null ? empty : p.format[key] ? p.format[key](raw) : raw
  }
  // An icon has no text, so plain text leaves it out.
  const plain = (node: unknown) => (typeof node === "string" || typeof node === "number" ? String(node) : "")
  const out = {} as Record<string, unknown>
  for (const name of Object.keys(defs)) {
    out[name] = {
      text: (value: Row | null | undefined, display: string) => {
        const p = plan(name, display)
        return value == null ? empty : p.slots.map((s) => (typeof s === "string" ? s : plain(show(p, s.key, value)))).join("").trim()
      },
      parts: (value: Row | null | undefined, display: string, className?: string): Parts => {
        const p = plan(name, display)
        return {
          className: cn(klass(p, "all", value), className) || undefined,
          parts: value == null ? [empty] : p.slots.map((s) => (typeof s === "string" ? s : { key: s.key, content: show(p, s.key, value), className: cn(klass(p, s.key, value)) || undefined })),
        }
      },
    }
  }
  return out as { [V in keyof D]: { text: (value: Value<D[V]> | null | undefined, display: keyof D[V] & string) => string; parts: (value: Value<D[V]> | null | undefined, display: keyof D[V] & string, className?: string) => Parts } }
}
