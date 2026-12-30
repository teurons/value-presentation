# Contributing

```bash
pnpm install
pnpm type-check
pnpm test
```

Each package has its own folder under `packages/`.

The version and the changelog are made from the commit messages, so write them this way:

- `fix: ...` for a fix. It becomes a patch version.
- `feat: ...` for something new. It becomes a minor version.
- `feat!: ...` for a change that breaks existing code.
- `docs:`, `chore:`, `ci:` and `test:` make no release.
