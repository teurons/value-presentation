import type { ComponentProps, ReactElement, ReactNode } from "react"

type Raw = string | number
type Slots<S extends string> = S extends `${string}{${infer T}}${infer Rest}` ? T | Slots<Rest> : never
type Show<X> = X extends { show: infer S extends string } ? S : X extends string ? X : never
type Keys<X> = Slots<Show<X>>
type Format<X> = X extends { format: infer F } ? F : {}
type Fields<X> = { [K in Keys<X>]: K extends keyof Format<X> ? (Format<X>[K] extends (raw: infer P) => string ? P : Raw) : Raw }
type Merge<U> = (U extends unknown ? (u: U) => void : never) extends (i: infer I) => void ? { [K in keyof I]: I[K] } : never
type Value<Disp> = Merge<{ [N in keyof Disp]: Fields<Disp[N]> }[keyof Disp]>
type Bare<Disp> = { [N in keyof Disp]: Disp[N] extends string ? Disp[N] : Pick<Disp[N], Extract<keyof Disp[N], "show" | "format">> }
type Class<Disp> = string | ((value: Value<Disp>) => string)
type Only<T, K extends string, V> = { [P in keyof T]: P extends K ? V : { error: "this key is not in show" } }
type Checked<D> = {
  [V in keyof D]: {
    [N in keyof D[V]]: D[V][N] extends string
      ? D[V][N]
      : {
          [P in keyof D[V][N]]: P extends "classes"
            ? Only<D[V][N][P], Keys<D[V][N]> | "all", Class<Bare<D[V]>>> & { [K in Keys<D[V][N]> | "all"]?: Class<Bare<D[V]>> }
            : P extends "format"
              ? Only<D[V][N][P], Keys<D[V][N]>, D[V][N][P][keyof D[V][N][P]]>
              : D[V][N][P]
        }
  }
}
type Def = {
  show: string
  format?: Record<string, (raw: never) => string>
  classes?: Record<string, unknown>
}
type Options = { empty?: string; cn?: (...classes: (string | undefined)[]) => string }
type Props<Disp> = { value: Value<Disp> | null | undefined; display: keyof Disp & string } & Omit<ComponentProps<"span">, "children">
type Row = Record<string, Raw | null | undefined>
type Slot = { key: string } | string
type Plan = { slots: Slot[]; format: Record<string, (raw: Raw) => string>; classes: Record<string, string | ((value: Row) => string)> }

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
      const slots = def.show.split(/\{([^}]+)\}/).map((s, i): Slot => (i % 2 ? { key: s } : s))
      p = { slots, format: (def.format ?? {}) as Plan["format"], classes: (def.classes ?? {}) as Plan["classes"] }
      plans.set(id, p)
    }
    return p
  }
  const klass = (p: Plan, key: string, row: Row | null | undefined) => {
    const c = p.classes[key]
    return typeof c === "function" ? (row ? c(row) : undefined) : c
  }
  const text = (p: Plan, key: string, row: Row | null | undefined) => {
    const raw = row?.[key]
    return raw == null ? empty : p.format[key] ? p.format[key](raw) : String(raw)
  }
  const out = {} as Record<string, unknown>
  for (const name of Object.keys(defs)) {
    const component = ({ value, display, className, ...props }: { value: Row | null | undefined; display: string; className?: string } & ComponentProps<"span">) => {
      const p = plan(name, display)
      const children: ReactNode = value == null ? empty : p.slots.map((s, i) => (typeof s === "string" ? s : <span key={i} data-key={s.key} className={cn(klass(p, s.key, value)) || undefined}>{text(p, s.key, value)}</span>))
      return <span {...props} data-value={name} data-display={display} className={cn(klass(p, "all", value), className) || undefined}>{children}</span>
    }
    component.text = (value: Row | null | undefined, display: string) => {
      const p = plan(name, display)
      return value == null ? empty : p.slots.map((s) => (typeof s === "string" ? s : text(p, s.key, value))).join("")
    }
    out[name] = component
  }
  return out as { [V in keyof D]: ((props: Props<D[V]>) => ReactElement) & { text: (value: Value<D[V]> | null | undefined, display: keyof D[V] & string) => string } }
}
