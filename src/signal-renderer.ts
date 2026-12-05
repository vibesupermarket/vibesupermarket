// Colors sampled from the supplied reference, ordered from cool tips to hot base.
const flame = [
  [52, 29, 42], [93, 24, 57], [156, 32, 103], [211, 36, 82], [235, 45, 66],
  [247, 75, 53], [255, 108, 43], [255, 147, 53], [255, 188, 61], [255, 222, 127],
]
const loopSeconds = 9.6
const turn = Math.PI * 2

function hash(x: number, y: number) {
  let value = Math.imul(x ^ 12345, 374761393) + Math.imul(y, 668265263)
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296
}

function noise(x: number, y: number, period = 36) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const px = x - ix
  const py = y - iy
  const tx = px * px * (3 - 2 * px)
  const ty = py * py * (3 - 2 * py)
  const row = iy % period
  const nextRow = (iy + 1) % period
  const top = hash(ix, row) * (1 - tx) + hash(ix + 1, row) * tx
  const bottom = hash(ix, nextRow) * (1 - tx) + hash(ix + 1, nextRow) * tx
  return top * (1 - ty) + bottom * ty
}

function paintFlame(context: CanvasRenderingContext2D, image: ImageData, compact: boolean, phase: number) {
  const { data, width: columns, height: rows } = image
  const rise = compact ? 0.59 : 0.82
  const angle = phase * turn
  data.fill(0)

  for (let col = Math.floor(columns * 0.32); col < columns; col++) {
    const x = col / Math.max(columns - 1, 1)
    const gust = noise(x * 26 + Math.cos(angle) * .65, 3 + Math.sin(angle) * 1.55)
    const wave = Math.sin(x * 17 - angle * 2) * 0.026
               + Math.sin(x * 33 + angle * 3) * 0.013
    const crest = (1.19 - rise * Math.pow(x, 2.2) + wave - gust * 0.12) * rows
    const base = (0.28 + 0.09 * x) * rows
    const firstRow = Math.max(0, Math.floor(crest - rows * 0.085))

    for (let row = firstRow; row < rows; row++) {
      const flow = noise(x * 58, row / rows * 34 + phase * 36)
      const grain = hash(col, row + Math.floor(phase * 96))
      const depth = (row - crest) / base
      const heat = Math.min(depth, 1) + (flow - 0.48) * 0.34 + (grain - 0.5) * 0.24
      if (heat < 0 || (depth < 0.08 && grain > 0.78)) continue

      const shade = Math.min(flame.length - 1, Math.floor(heat * flame.length))
      const [red, green, blue] = flame[shade]
      const index = (row * columns + col) * 4
      data[index] = red
      data[index + 1] = green
      data[index + 2] = blue
      data[index + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
}

type Scene = (x: number, y: number, phase: number) => number

const scenes: Scene[] = [
  // Orchestration: a staggered lattice of connected nodes.
  (x, y, time) => {
    const column = (x * 13 + Math.sin(y * 7) * .9) % 1
    const shift = y * 12 - time * 4
    const row = shift - Math.floor(shift)
    const node = Math.max(0, 1 - Math.hypot(column - .5, row - .5) * 3.1)
    const connection = Math.abs(column - .5) < .047 || Math.abs(row - .5) < .043 ? .22 : 0
    return node + connection
  },
  // Coding: packets travel along rows resembling terminal output.
  (x, y, time) => {
    const line = Math.floor(y * 37)
    const lane = y * 37 - line
    const speed = 6 + Math.floor(hash(line, 9) * 5)
    const packet = x * 50 + time * speed
    return lane > .16 && lane < .59 && packet % 1 < .52 && hash(Math.floor(packet) % speed, line) > .42
      ? .26 + hash(line, 4) * .54 : 0
  },
  // Launch planning: pulses fan out from a single point.
  (x, y, time) => {
    const radius = Math.hypot((x - .84) * 1.4, y - .78)
    return Math.pow(.5 + .5 * Math.cos(radius * 60 - time * turn * 5), 12) * .85
  },
  // Broadcast: crossing wave fronts above the lower edge.
  (x, y, time) => {
    const wave = .55 + .18 * Math.sin(x * 9 + time * turn * 2) + .09 * Math.sin(x * 18 - time * turn)
    const distance = Math.abs(y - wave)
    return distance < .24 ? Math.pow(.5 + .5 * Math.cos(distance * 130), 4) * (1 - distance * 3.8) : 0
  },
  // Video: scan bars pass through a loose rectangular viewfinder.
  (x, y, time) => {
    const frame = Math.max(Math.abs(x - .79) * 1.6, Math.abs(y - .68))
    const scan = (y * 24 + time * 3) % 1
    return Math.abs(frame - .28) < .009 ? .8 : frame < .28 && scan < .12 ? .3 : 0
  },
  // Community growth: a rising dotted trend over an animated grid.
  (x, y, time) => {
    const trend = .98 - x * .62 + .054 * Math.sin(x * 22 - time * turn * 2) + .024 * Math.sin(x * 49)
    const gridX = (x * 17) % 1
    const gridY = (y * 18) % 1
    return Math.abs(y - trend) < .018 ? .95 : gridX < .055 || gridY < .045 ? .23 : 0
  },
]

type RGB = readonly [number, number, number]

const palettes: ReadonlyArray<readonly RGB[]> = [
  [[116, 156, 186], [166, 193, 214], [218, 232, 242]], // Soft blue-gray
  [[8, 113, 117], [32, 221, 147], [196, 255, 115]],    // Teal / lime
  [[189, 27, 91], [255, 82, 96], [255, 184, 111]],     // Rose / coral
  [[0, 119, 135], [15, 219, 202], [155, 214, 255]],    // Aqua / sky
  [[182, 34, 128], [246, 69, 147], [255, 171, 82]],    // Magenta / amber
  [[199, 56, 12], [255, 157, 35], [255, 238, 131]],    // Copper / gold
]

function paintScene(context: CanvasRenderingContext2D, image: ImageData, sceneIndex: number, time: number, dark: boolean) {
  const { width, height, data } = image
  const scene = scenes[sceneIndex]
  const palette = palettes[sceneIndex]
  const lattice = sceneIndex === 0
  const opacity = lattice ? (dark ? 166 : 138) : (dark ? 235 : 178)
  data.fill(0)

  for (let row = 0; row < height; row++) {
    const y = row / height
    for (let col = 0; col < width; col++) {
      const x = col / width
      // Skip by the fade mask itself; fixed row/col bounds cut the patterns off with hard edges.
      const edge = Math.min(1, Math.max(0, (x * .74 + y * .5 - .56) * 2.6))
      if (edge === 0) continue
      const grain = hash(col, row)
      const brightness = Math.min(1, Math.max(0, scene(x, y, time) + (grain - .75) * .16))
      const coverage = lattice ? edge * edge * (brightness * .85 + .1) : brightness * edge
      const alpha = Math.min(255, Math.round(coverage * opacity))
      if (alpha === 0) continue
      const index = (row * width + col) * 4
      const tone = Math.min(.9999, Math.max(0, x * .66 + y * .37 + (grain - .5) * .28))
      const color = tone * (palette.length - 1)
      const stop = Math.floor(color)
      const from = palette[stop]
      const to = palette[stop + 1]
      const mix = color - stop
      data[index] = from[0] + (to[0] - from[0]) * mix
      data[index + 1] = from[1] + (to[1] - from[1]) * mix
      data[index + 2] = from[2] + (to[2] - from[2]) * mix
      data[index + 3] = alpha
    }
  }
  context.putImageData(image, 0, 0)
}

export function mountSignal(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  const layer = document.createElement('canvas')
  const layerContext = layer.getContext('2d')
  if (!context || !layerContext) return

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const theme = matchMedia('(prefers-color-scheme: dark)')
  let image: ImageData | undefined
  let compact = false
  let frame = 0
  let phase = 0
  let position = 0
  let previous = 0
  let paintedPosition = -1

  function paint() {
    if (!image || !context || !layerContext) return
    context.clearRect(0, 0, canvas.width, canvas.height)
    const progress = reduced.matches ? Math.round(position) : position
    const first = Math.floor(progress)
    const fraction = progress - first
    const mix = fraction * fraction * (3 - 2 * fraction)

    function composite(index: number, opacity: number) {
      if (!image || !context || !layerContext || opacity <= 0) return
      if (index === 0) paintFlame(layerContext, image, compact, phase)
      else paintScene(layerContext, image, index - 1, phase, theme.matches)
      context.globalAlpha = opacity
      context.drawImage(layer, 0, 0)
    }

    composite(first, 1 - mix)
    composite(first + 1, mix)
    context.globalAlpha = 1
    paintedPosition = position
  }

  function tick(now: number) {
    frame = 0
    // Follow an active swipe on every frame; spend less time on idle motion.
    if (!previous || now - previous >= 32 || position !== paintedPosition) {
      if (previous && !reduced.matches) phase = (phase + Math.min(now - previous, 60) / (loopSeconds * 1000)) % 1
      previous = now
      paint()
    }
    if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(tick)
  }

  function wake() {
    if (document.hidden || frame) return
    previous = 0
    frame = requestAnimationFrame(tick)
  }

  function resize() {
    if (!layerContext || !canvas.clientWidth || !canvas.clientHeight) return
    compact = canvas.clientWidth < 650
    const pixel = compact ? 2 : 3
    canvas.width = layer.width = Math.ceil(canvas.clientWidth / pixel)
    canvas.height = layer.height = Math.ceil(canvas.clientHeight / pixel)
    image = layerContext.createImageData(canvas.width, canvas.height)
    paint()
  }

  const syncPreferences = () => {
    paint()
    wake()
  }

  function syncVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame)
      frame = 0
    } else {
      wake()
    }
  }

  const dimensions = new ResizeObserver(resize)
  dimensions.observe(canvas)
  theme.addEventListener('change', syncPreferences)
  reduced.addEventListener('change', syncPreferences)
  document.addEventListener('visibilitychange', syncVisibility)
  resize()
  wake()

  return {
    setPosition(next: number) {
      const clamped = Math.min(scenes.length, Math.max(0, next))
      if (Math.abs(clamped - position) < .0001) return
      position = clamped
      wake()
    },
    dispose() {
      cancelAnimationFrame(frame)
      dimensions.disconnect()
      theme.removeEventListener('change', syncPreferences)
      reduced.removeEventListener('change', syncPreferences)
      document.removeEventListener('visibilitychange', syncVisibility)
    },
  }
}
