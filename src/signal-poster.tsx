import { createEffect, createSignal, onCleanup, onMount } from 'solid-js'
import { mountSignal } from './signal-renderer'

export function SignalPoster(props: { position: number }) {
  let canvas!: HTMLCanvasElement
  const [signal, setSignal] = createSignal<ReturnType<typeof mountSignal>>()

  onMount(() => {
    const renderer = mountSignal(canvas)
    setSignal(renderer)
    onCleanup(() => renderer?.dispose())
  })

  createEffect(() => signal()?.setPosition(props.position))

  return <canvas class="signal" ref={canvas} data-visual data-ready={signal() ? '' : undefined} aria-hidden="true" />
}
