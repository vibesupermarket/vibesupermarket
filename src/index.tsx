import { createSignal, For, onCleanup, onMount, Show } from 'solid-js'
import { render } from 'solid-js/web'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-solid'
import { siGithub, siX } from 'simple-icons'
import { PocketCatalog } from './pocket-catalog'
import { ProductPreview } from './product-preview'
import { products, type Product } from './products'
import { SignalPoster } from './signal-poster'
import './style.css'

const monogram = '/brand/vibe-supermarket-monogram.svg'
const wordmark = '/brand/vibe-supermarket-wordmark.svg'

const panels = ['The collective', ...products.map(({ name }) => name)]

function ProductLinks(props: { product: Product; active: boolean }) {
  const socials = [
    { name: 'GitHub', path: siGithub.path, get url() { return props.product.github } },
    { name: 'X', path: siX.path, get url() { return props.product.x } },
  ]

  return (
    <div class="product-links" role="group" aria-label={`${props.product.name} links`}>
      <For each={socials}>{(social) => {
        const icon = () => <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d={social.path} /></svg>

        return (
          <Show when={social.url} fallback={
            <span class="social-icon unavailable" role="img" aria-label={`${social.name} link unavailable`}
              title={`${social.name} link unavailable`}>{icon()}</span>
          }>{(href) =>
            <a class="social-icon" href={href()} aria-label={`${props.product.name} on ${social.name}`}
              tabindex={props.active ? 0 : -1}>{icon()}</a>
          }</Show>
        )
      }}</For>
      <Show when={props.product.site}>{(site) =>
        <a class="site-button" href={site()} tabindex={props.active ? 0 : -1}>
          Visit {props.product.name} <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      }</Show>
    </div>
  )
}

function App() {
  let track!: HTMLDivElement
  const [current, setCurrent] = createSignal(0)
  const [position, setPosition] = createSignal(0)
  const [announcement, setAnnouncement] = createSignal('')
  let target: number | undefined
  let targetStart = 0

  const go = (index: number) => {
    const next = Math.max(0, Math.min(index, panels.length - 1))
    const slide = track.children[next] as HTMLElement
    if (target === next || (target === undefined && Math.abs(track.scrollLeft - slide.offsetLeft) < 1)) return
    target = next
    targetStart = track.scrollLeft
    track.scrollTo({ left: slide.offsetLeft })
    if (Math.abs(track.scrollLeft - slide.offsetLeft) < 1) {
      target = undefined
      setCurrent(next)
    }
  }

  const move = (direction: number) => go((target ?? current()) + direction)

  function keydown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.target instanceof Element && event.target.closest('a, button, input, textarea, select')) return
    switch (event.key) {
      case 'ArrowLeft':
      case 'PageUp':
        move(-1)
        break
      case 'ArrowRight':
      case 'PageDown':
        move(1)
        break
      case 'Home':
        go(0)
        break
      case 'End':
        go(panels.length - 1)
        break
      default:
        return
    }
    event.preventDefault()
  }

  onMount(() => {
    const slides = Array.from(track.children) as HTMLElement[]
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const hasScrollEnd = 'onscrollend' in track
    let active = 0
    let frame = 0
    let settleTimer: number | undefined
    let wheelTimer: number | undefined
    let wheelDistance = 0
    let wheelStepped = false

    const nearestSlide = () => {
      const index = Math.round(track.scrollLeft / (track.clientWidth || 1))
      return Math.max(0, Math.min(index, slides.length - 1))
    }

    const draw = () => {
      frame = 0
      const travel = track.scrollLeft / (track.clientWidth || 1)
      setPosition(reduced.matches ? Math.round(travel) : travel)
      slides.forEach((slide, index) => {
        const offset = Math.max(-1, Math.min(travel - index, 1))
        slide.style.setProperty('--travel', String(offset))
        slide.style.setProperty('--distance', String(Math.abs(offset)))
      })
    }

    const settle = () => {
      if (target !== undefined && Math.abs(track.scrollLeft - targetStart) < 1 && nearestSlide() !== target) return
      target = undefined
      const index = nearestSlide()
      setCurrent(index)
      setPosition(index)
      if (index !== active) {
        active = index
        setAnnouncement(`${panels[index]}, slide ${index + 1} of ${panels.length}`)
      }
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(draw)
      if (!hasScrollEnd) {
        clearTimeout(settleTimer)
        settleTimer = window.setTimeout(settle, 140)
      }
    }

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return
      if (event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
        target = undefined
        return
      }
      const panel = event.target instanceof Element ? event.target.closest('.panel') : null
      const canScrollVertically = panel && (event.deltaY < 0
        ? panel.scrollTop > 0
        : panel.scrollTop + panel.clientHeight < panel.scrollHeight - 1)
      if (canScrollVertically) return

      event.preventDefault()
      clearTimeout(wheelTimer)
      wheelTimer = window.setTimeout(() => {
        wheelDistance = 0
        wheelStepped = false
      }, 160)
      if (wheelStepped) return
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientHeight : 1
      wheelDistance += event.deltaY * unit
      if (Math.abs(wheelDistance) >= 48) {
        wheelStepped = true
        move(Math.sign(wheelDistance))
      }
    }

    const clearTarget = () => { target = undefined }
    const resize = new ResizeObserver(draw)
    resize.observe(track)
    track.addEventListener('scroll', onScroll, { passive: true })
    if (hasScrollEnd) track.addEventListener('scrollend', settle)
    track.addEventListener('wheel', onWheel, { passive: false })
    track.addEventListener('pointerdown', clearTarget)
    reduced.addEventListener('change', draw)
    active = nearestSlide()
    setCurrent(active)
    draw()

    onCleanup(() => {
      resize.disconnect()
      cancelAnimationFrame(frame)
      clearTimeout(settleTimer)
      clearTimeout(wheelTimer)
      track.removeEventListener('scroll', onScroll)
      track.removeEventListener('scrollend', settle)
      track.removeEventListener('wheel', onWheel)
      track.removeEventListener('pointerdown', clearTarget)
      reduced.removeEventListener('change', draw)
    })
  })

  return (
    <main class="deck" onKeyDown={keydown} aria-label="Vibe Supermarket">
      <SignalPoster position={position()} />
      <a class="skip-link" href="#slides">Skip to slides</a>
      <header class="nav">
        <div class="wrap nav-inner">
          <button class="home-link" type="button" aria-label="Vibe Supermarket, first slide" onClick={() => go(0)}>
            <img class="brand-ink" src={monogram} alt="" width="34" height="24" />
            <img class="brand-ink nav-wordmark" src={wordmark} alt="" width="150" height="17" />
          </button>
          <div class="nav-actions">
            <span class="slide-counter" aria-hidden="true">{String(current() + 1).padStart(2, '0')} / {String(panels.length).padStart(2, '0')}</span>
            <button class="nav-products" type="button" onClick={() => go(1)}>Products <ArrowRight size={14} aria-hidden="true" /></button>
          </div>
        </div>
      </header>

      <nav class="deck-controls" aria-label="Slide navigation">
        <div class="wrap controls-inner">
          <button type="button" class="step" aria-label="Previous slide" aria-controls="slides"
            aria-disabled={current() === 0} onClick={() => move(-1)}><ArrowLeft size={19} aria-hidden="true" /></button>
          <div class="markers">
            <For each={panels}>{(name, index) =>
              <button type="button" class="marker" aria-label={`Go to ${name}`}
                aria-current={current() === index() ? 'true' : undefined}
                aria-controls={`panel-${index()}`} onClick={() => go(index())}><span /></button>
            }</For>
          </div>
          <button type="button" class="step" aria-label="Next slide" aria-controls="slides"
            aria-disabled={current() === panels.length - 1} onClick={() => move(1)}><ArrowRight size={19} aria-hidden="true" /></button>
        </div>
      </nav>

      <div class="track" id="slides" ref={track} tabindex="0" role="region"
        aria-roledescription="slideshow" aria-label="The collective and its products">
        <section class="panel hero" id="panel-0" role="group" aria-roledescription="slide"
          aria-label={`The collective, 1 of ${panels.length}`} data-enter>
          <div class="wrap hero-inner">
            <div class="panel-content intro-content">
              <div class="hero-text">
                <h1>Open source.<br />Three fields.</h1>
                <p>Vibe Supermarket is a collective working across AI, blockchain, and marketing.</p>
                <button class="site-button" type="button" tabindex={current() === 0 ? 0 : -1} onClick={() => {
                    track.focus({ preventScroll: true })
                    go(1)
                  }}>
                  Explore products <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
              <div class="intro-index"><PocketCatalog /></div>
            </div>
          </div>
        </section>

        <For each={products}>{(product, index) =>
          <section class="panel product" id={`panel-${index() + 1}`} role="group" aria-roledescription="slide"
            aria-label={`${product.name}, ${index() + 2} of ${panels.length}`}>
            <div class="wrap hero-inner">
              <div class="panel-content product-layout">
                <div class="product-content">
                  <Show when={product.comingSoon}>
                    <span class="product-status">Coming soon</span>
                  </Show>
                  <div class="product-brand">
                    <img class="product-mark" src={product.logo} alt="" width="64" height="64" decoding="async" />
                    <h2>{product.name}</h2>
                  </div>
                  <p class="product-tagline">{product.tagline}</p>
                  <p class="product-description">{product.description}</p>
                  <ProductLinks product={product} active={current() === index() + 1} />
                </div>
                <ProductPreview product={product} />
              </div>
            </div>
          </section>
        }</For>
      </div>
      <p class="sr-only" role="status">{announcement()}</p>
    </main>
  )
}

render(() => <App />, document.body)
