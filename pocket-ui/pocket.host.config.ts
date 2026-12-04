import { defineHostConfig } from '@pocketjs/framework/host-config'

export default defineHostConfig({
  hosts: ['web-app'],
  app: {
    id: 'dev.vibesupermarket.catalog',
    title: 'Vibe Supermarket Catalog',
    version: '0.1.0',
    entry: 'main.tsx',
    output: 'vibe-catalog',
    framework: 'solid',
    viewport: {
      dynamic: { default: [320, 240], min: [240, 220], max: [1000, 600] },
    },
    features: ['text.glyphs.baked', 'display.viewport.live'],
  },
})
