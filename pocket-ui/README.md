# PocketUI catalog

The work section uses a PocketUI canvas from a Solid guest. The site's HTML supplies the accessible project descriptions. The canvas and its equivalent visual fallback are decorative.

The vendored browser host and WebAssembly in `public/pocket` come from [PocketJS commit 9666584](https://github.com/pocket-nexus/pocketjs/tree/966658420c8977eb6457d992ae844af45ddea84f). To rebuild the catalog, copy this directory's two TypeScript files into `apps/vibe` in a checkout of that commit. From the checkout, run `bun install --frozen-lockfile` and then:

```sh
bun tools/pocket.ts compile --config apps/vibe/pocket.host.config.ts --target web-app --output apps/vibe/dist/vibe-catalog.pkb
```

Copy the generated `apps/vibe/dist/vibe-catalog.js` and `vibe-catalog.pak` into this site's `public/pocket` directory. The normal Vite build copies those files as static assets.
