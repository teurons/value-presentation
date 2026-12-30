import type { ComponentProps, ReactElement, ReactNode } from "react"
import type { Parts } from "./index.ts"

type Api = { parts: (value: never, display: never, className?: string) => Parts }
type Props<A extends Api> = { value: Parameters<A["parts"]>[0]; display: Parameters<A["parts"]>[1] } & Omit<ComponentProps<"span">, "children">

export function toReact<const V extends Record<string, Api>>(values: V) {
  const out: Record<string, unknown> = Object.create(null)
  for (const [name, api] of Object.entries(values)) {
    Object.defineProperty(out, name, { enumerable: true, value: ({ value, display, className, ...props }: { value: never; display: never; className?: string }) => {
      const { className: all, parts } = api.parts(value, display, className)
      return <span {...props} data-value={name} data-display={display} className={all}>{parts.map((p, i) => (typeof p === "string" ? p : <span key={i} data-key={p.key} className={p.className}>{p.content as ReactNode}</span>))}</span>
    } })
  }
  return out as { [N in keyof V]: (props: Props<V[N]>) => ReactElement }
}
