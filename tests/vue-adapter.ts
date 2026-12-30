import { h, type VNode } from "vue"
import type { Parts } from "../src/index.ts"

type Api = { parts: (value: never, display: never, className?: string) => Parts }

// A Vue 3 adapter: tests only, shows the core works with any UI.
export function toVue(values: Record<string, Api>) {
  const out: Record<string, unknown> = {}
  for (const [name, api] of Object.entries(values)) {
    out[name] = (props: { value: never; display: never; class?: string }) => {
      const { className, parts } = api.parts(props.value, props.display, props.class)
      const kids = parts.map((p): VNode | string => (typeof p === "string" ? p : h("span", { "data-key": p.key, ...(p.className && { class: p.className }) }, p.content as string)))
      return h("span", { "data-value": name, "data-display": props.display, ...(className && { class: className }) }, kids)
    }
  }
  return out as Record<string, (props: { value: never; display: never; class?: string }) => VNode>
}
