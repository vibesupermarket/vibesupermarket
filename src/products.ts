export const products = [
  {
    id: 'psychiatrist',
    name: 'psychiatrist',
    logo: '/products/logos/psychiatrist.svg',
    tagline: 'Agent orchestration platform',
    description: 'Turn assigned GitHub issues into plans, agent runs, and pull requests. Follow the work in one place and approve what goes back to GitHub.',
  },
  {
    id: 'actress',
    name: 'actress',
    logo: '/products/logos/actress.svg',
    tagline: 'Coding agent',
    description: 'Work with coding agents in one workspace. Follow their edits, review diffs, and approve commands from the same session.',
  },
  {
    id: 'carnal',
    name: 'carnal',
    logo: '/products/logos/carnal.svg',
    tagline: 'Go-to-market agent',
    description: 'Automate marketing and go-to-market work, from planning a launch to preparing the campaigns that support it.',
  },
  {
    id: 'vibedropper',
    name: 'vibedropper',
    logo: '/products/logos/vibedropper.png',
    tagline: 'Brand OS',
    description: 'Run email, SMS, drops, landing pages, and automated sequences from one workspace for your brand.',
    site: 'https://vibedropper.com/',
    x: 'https://x.com/vibedropper',
  },
  {
    id: 'faceswap',
    name: 'faceswap',
    logo: '/products/logos/faceswap.svg',
    tagline: 'Faceless video creation',
    description: 'Make videos without appearing on camera.',
    comingSoon: true,
  },
  {
    id: 'racks',
    name: 'racks',
    logo: '/products/logos/racks.svg',
    tagline: 'Memecoin community growth',
    description: 'Bring memecoin communities together through circles, quests, and competitions.',
    x: 'https://x.com/racksdotcash',
    comingSoon: true,
  },
] satisfies Product[]

export type Product = {
  id: 'psychiatrist' | 'actress' | 'carnal' | 'vibedropper' | 'faceswap' | 'racks'
  name: string
  logo: string
  tagline: string
  description: string
  site?: string
  github?: string
  x?: string
  comingSoon?: boolean
}
