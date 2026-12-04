import { createSignal, For } from 'solid-js'
import { DARK, Divider, Glyph, HStack, mountPocketUI, POCKET_THEME, Text, useUI, VStack } from '@pocketjs/framework/ui'

const fields = [
  { title: 'AI', glyph: 'plus' },
  { title: 'Blockchain', glyph: 'disclosure' },
  { title: 'Marketing', glyph: 'dot' },
] as const

function Catalog() {
  const ui = useUI()
  const [background, setBackground] = createSignal('#fff')
  const [ink, setInk] = createSignal('#000')
  const [muted, setMuted] = createSignal('#505050')
  const [accent, setAccent] = createSignal('#202020')

  Object.assign(globalThis, {
    setCatalogTheme(dark: boolean) {
      const text = dark ? '#fff' : '#000'
      const secondary = dark ? '#bdbdbd' : '#505050'
      const highlight = dark ? '#e9e9e9' : '#202020'
      setBackground(dark ? '#000' : '#fff')
      setInk(text)
      setMuted(secondary)
      setAccent(highlight)
      ui.setTheme({
        ...POCKET_THEME,
        color: { ...DARK, text, muted: secondary, accent: highlight },
      })
    },
  })

  return (
    <VStack width="fill" height="fill" background={background()} padding={22} spacing={14} justify="center">
      <Text role="mono" color={muted()}>VIBE SUPERMARKET</Text>
      <Divider />
      <For each={fields}>{(field) => (
        <HStack spacing={12} align="center">
          <Glyph glyph={field.glyph} color={accent()} size={18} />
          <Text role="title" color={ink()}>{field.title}</Text>
        </HStack>
      )}</For>
    </VStack>
  )
}

mountPocketUI({ children: () => <Catalog /> })
