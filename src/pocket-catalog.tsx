import { onCleanup, onMount } from 'solid-js'

type PocketInstance = {
  resize(width: number, height: number): void
  step(): void
  render(scale: number): Uint8Array
  dispose(): void
}

type PocketWindow = Window & {
  PocketAppInstance?: { create(options: object): Promise<PocketInstance> }
  setCatalogTheme?(dark: boolean): void
}

const directory = import.meta.env.BASE_URL + 'pocket/'

export function PocketCatalog() {
  let surface!: HTMLDivElement
  let canvas!: HTMLCanvasElement

  onMount(() => {
    const context = canvas.getContext('2d')
    if (!context) return

    const frame = document.createElement('iframe')
    frame.hidden = true
    frame.title = 'PocketUI runtime'
    frame.src = directory + 'programs/web/app-instance.html'
    const theme = window.matchMedia('(prefers-color-scheme: dark)')
    let instance: PocketInstance | undefined
    let disposed = false

    const dimensions = (): [number, number] => [
      Math.min(320, Math.round(surface.clientWidth)),
      220,
    ]

    let previousSize = [0, 0]
    const refresh = () => {
      if (!instance) return
      const [width, height] = dimensions()
      if (width < 1 || height < 1) return
      if (width !== previousSize[0] || height !== previousSize[1]) {
        instance.resize(width, height)
        previousSize = [width, height]
      }
      instance.step()
      const pixels = Uint8ClampedArray.from(instance.render(1))
      canvas.width = width
      canvas.height = height
      context.putImageData(new ImageData(pixels, width, height), 0, 0)
      canvas.hidden = false
    }

    const syncTheme = () => {
      const realm = frame.contentWindow as PocketWindow | null
      realm?.setCatalogTheme?.(theme.matches)
      refresh()
    }

    const observer = new ResizeObserver(refresh)
    frame.addEventListener('load', async () => {
      try {
        const realm = frame.contentWindow as PocketWindow | null
        const host = realm?.PocketAppInstance
        if (!host) return
        const url = (path: string) => new URL(directory + path, document.baseURI).href
        const opened = await host.create({
          viewport: dimensions(),
          wasmUrl: url('platforms/web/pocketjs.wasm'),
          bundleUrl: url('vibe-catalog.js'),
          pakUrl: url('vibe-catalog.pak'),
          packageId: 'dev.vibesupermarket.catalog',
          text: false,
          runtimeGlyphs: false,
        })
        if (disposed) {
          opened.dispose()
          return
        }
        instance = opened
        syncTheme()
        observer.observe(surface)
        theme.addEventListener('change', syncTheme)
      } catch {
        frame.remove()
      }
    }, { once: true })

    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      visibility.disconnect()
      document.body.append(frame)
    }, { rootMargin: '180px' })
    visibility.observe(surface)

    onCleanup(() => {
      disposed = true
      observer.disconnect()
      visibility.disconnect()
      theme.removeEventListener('change', syncTheme)
      instance?.dispose()
      frame.remove()
    })
  })

  return (
    <div class="catalog" ref={surface} data-visual aria-hidden="true">
      <div class="catalog-fallback">
        <span>Vibe Supermarket</span>
        <span>AI<br />Blockchain<br />Marketing</span>
      </div>
      <canvas ref={canvas} hidden />
    </div>
  )
}
