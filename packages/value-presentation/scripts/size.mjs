import { build } from "esbuild"
import { gzipSync } from "node:zlib"
for (const [name, entry] of [["core", "src/index.ts"], ["react", "src/react.tsx"]]) {
  const r = await build({ entryPoints: [entry], bundle: true, minify: true, format: "esm", jsx: "automatic", external: ["react", "react/jsx-runtime"], write: false })
  const code = r.outputFiles[0].contents
  console.log(`${name}: minified ${code.length} B, gzip ${gzipSync(code).length} B`)
}
