import { renderToString } from "react-dom/server"
import { createRoot } from "react-dom/client"
import { act } from "react"
import { describe, expect, it } from "vitest"
import { renderToString as vueRender } from "vue/server-renderer"
import { readFileSync } from "node:fs"
import { defineValues } from "../src/index.ts"
import { toReact } from "../src/react.tsx"
import { toVue } from "./vue-adapter.ts"

const values = defineValues({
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
      format: { amount: (n: number) => (n < 0 ? `-₹${-n}` : `+₹${n}`), percent: (n: number) => `${n}%` },
      classes: { all: (v) => (v.amount < 0 ? "red" : "green") },
    },
  },
})
const V = toReact(values)
const phone = { countryCode: "+91", number: "9876543210" }

describe("render", () => {
  it("shows a full display with classes and keys", () => {
    expect(renderToString(<V.phone value={phone} display="full" />)).toBe(
      '<span data-value="phone" data-display="full" class="font-mono"><span data-key="countryCode" class="text-gray-500">+91</span> <span data-key="number">98765 43210</span></span>',
    )
  })
  it("shows a short line and merges className", () => {
    const html = renderToString(<V.phone value={phone} display="short" className="text-lg" id="p" />)
    expect(html).toContain('class="text-lg"')
    expect(html).toContain('id="p"')
    expect(html).toContain("9876543210")
  })
  it("classes are a function of the value", () => {
    expect(renderToString(<V.change value={{ amount: -5, percent: 2 }} display="full" />)).toContain('class="red"')
    expect(renderToString(<V.change value={{ amount: 5, percent: 2 }} display="full" />)).toContain('class="green"')
  })
  it("empty mark for a missing value and a missing key", () => {
    expect(renderToString(<V.phone value={null} display="short" />)).toContain(">—<")
    const html = renderToString(<V.phone value={{ countryCode: null, number: "1" }} display="full" />)
    expect(html).toContain('data-key="countryCode" class="text-gray-500">—<')
  })
  it("options: empty and cn", () => {
    const v = defineValues({ a: { s: { show: "{x}", classes: { all: "a", x: "b" } } } }, { empty: "n/a", cn: (...c) => c.filter(Boolean).join("+") })
    const W = toReact(v)
    expect(renderToString(<W.a value={null} display="s" className="c" />)).toContain('class="a+c">n/a<')
    expect(renderToString(<W.a value={{ x: 1 }} display="s" className="c" />)).toContain('data-key="x" class="b">1<')
  })
})

describe("text", () => {
  it("gives plain text", () => {
    expect(values.phone.text(phone, "full")).toBe("+91 98765 43210")
    expect(values.change.text({ amount: -5, percent: 2 }, "full")).toBe("-₹5 (2%)")
    expect(values.phone.text(null, "short")).toBe("—")
    expect(values.phone.text({ countryCode: null, number: undefined }, "short")).toBe("—")
  })
})

describe("icons", () => {
  const v = defineValues({
    change: { full: { show: "{arrow} {amount}", format: { arrow: (n: number) => <svg aria-hidden="true" data-up={n >= 0} />, amount: (n: number) => `₹${n}` } } },
  })
  const I = toReact(v)
  it("a format may return an icon, and plain text leaves it out", () => {
    expect(renderToString(<I.change value={{ arrow: 5, amount: 5 }} display="full" />)).toContain('<span data-key="arrow"><svg aria-hidden="true" data-up="true"></svg></span> <span data-key="amount">₹5</span>')
    expect(v.change.text({ arrow: 5, amount: 5 }, "full")).toBe("₹5")
  })
})

describe("core", () => {
  it("gives parts", () => {
    expect(values.phone.parts(phone, "full", "x")).toEqual({
      className: "font-mono x",
      parts: [{ key: "countryCode", content: "+91", className: "text-gray-500" }, " ", { key: "number", content: "98765 43210", className: undefined }],
    })
    expect(values.phone.parts(null, "short")).toEqual({ className: undefined, parts: ["—"] })
  })
  it("src/index.ts has no import", () => {
    expect(readFileSync("src/index.ts", "utf8")).not.toMatch(/^\s*import\b|\bimport\(|\brequire\(/m)
  })
  it("Vue draws the same HTML as React", async () => {
    const U = toVue(values)
    const same = async (react: string, vue: Parameters<typeof vueRender>[0]) => expect(await vueRender(vue)).toBe(react)
    await same(renderToString(<V.phone value={phone} display="full" className="x" />), U.phone!({ value: phone, display: "full", class: "x" } as never))
    await same(renderToString(<V.phone value={null} display="short" />), U.phone!({ value: null, display: "short" } as never))
    await same(renderToString(<V.phone value={{ countryCode: null, number: "1" }} display="full" />), U.phone!({ value: { countryCode: null, number: "1" }, display: "full" } as never))
    await same(renderToString(<V.change value={{ amount: -5, percent: 2 }} display="full" />), U.change!({ value: { amount: -5, percent: 2 }, display: "full" } as never))
  })
})

describe("speed and parity", () => {
  it("renders 1,000 rows", () => {
    const t = performance.now()
    const html = renderToString(<>{Array.from({ length: 1000 }, (_, i) => <V.phone key={i} value={{ countryCode: "+91", number: String(9000000000 + i) }} display="full" />)}</>)
    const ms = performance.now() - t
    console.log(`1,000 rows: ${ms.toFixed(1)} ms`)
    expect(html.split('data-value="phone"').length - 1).toBe(1000)
    expect(ms).toBeLessThan(1000)
  })
  it("server render equals browser render", () => {
    const el = <V.change value={{ amount: -5, percent: 2 }} display="full" />
    const server = renderToString(el)
    const box = document.createElement("div")
    act(() => createRoot(box).render(el))
    expect(box.innerHTML).toBe(server)
  })
})

describe("types", () => {
  it("rejects wrong use at compile time", () => {
    const bad = () => [
      // @ts-expect-error no such display
      <V.phone value={phone} display="big" />,
      // @ts-expect-error key missing
      <V.phone value={{ number: "1" }} display="full" />,
      // @ts-expect-error format says number
      <V.change value={{ amount: "x", percent: 1 }} display="full" />,
      // @ts-expect-error a class for a key that is not shown
      defineValues({ a: { s: { show: "{x}", classes: { y: "c" } } } }),
      // @ts-expect-error a format for a key that is not shown
      defineValues({ a: { s: { show: "{x}", format: { y: (n: string) => n } } } }),
      // a typed class function is fine too
      defineValues({ a: { s: { show: "{x}", classes: { all: (v: { x: number }) => (v.x < 0 ? "r" : "g") } } } }),
    ]
    expect(bad).toBeTypeOf("function")
  })
})
