import { build } from "esbuild"
import { gzipSync } from "node:zlib"
const r = await build({ entryPoints: ["src/index.tsx"], bundle: true, minify: true, format: "esm", jsx: "automatic", external: ["react", "react/jsx-runtime"], write: false })
const code = r.outputFiles[0].contents
console.log(`minified ${code.length} B, gzip ${gzipSync(code).length} B (React outside)`)
