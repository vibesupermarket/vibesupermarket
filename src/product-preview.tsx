import { For, Match, Switch, type ParentProps } from 'solid-js'
import { AudioLines, Check, ChevronRight, CircleDot, Clapperboard, FileCode2, Mail, Megaphone, Play } from 'lucide-solid'
import type { Product } from './products'

export function Window(props: ParentProps<{ title: string; screen: string; concept?: boolean; class?: string }>) {
  return (
    <div class={`app-frame ${props.class ?? ''}`}>
      <div class="app-bar">
        <span class="app-dots" aria-hidden="true"><i /><i /><i /></span>
        <span>{props.title} / {props.screen}</span>
        {props.concept && <span class="concept-label">Concept</span>}
      </div>
      {props.children}
    </div>
  )
}

const workSteps = [
  { title: 'Plan', text: 'Break the issue into work', state: 'Done' },
  { title: 'Build', text: 'Run the implementation agent', state: 'Running' },
  { title: 'Review', text: 'Check the diff and tests', state: 'Queued' },
  { title: 'Approval', text: 'Review the proposed pull request', state: 'Waiting' },
]

function Psychiatrist() {
  return (
    <Window title="psychiatrist" screen="Work" class="preview-terminal">
      <div class="app-tabs">Work <span>Activity</span><span>Approvals</span></div>
      <div class="preview-body">
        <div class="preview-kicker">Issue #24</div>
        <strong class="preview-heading">Add export to the activity view</strong>
        <div class="preview-steps">
          <For each={workSteps}>{(step) => (
            <div class="preview-step">
              {step.state === 'Done' ? <Check size={14} /> : <CircleDot size={14} />}
              <div><strong>{step.title}</strong><small>{step.text}</small></div>
              <span>{step.state}</span>
            </div>
          )}</For>
        </div>
      </div>
    </Window>
  )
}

function Actress() {
  return (
    <>
      <img class="actress-screenshot" src="/products/actress-workspace.png" loading="lazy" decoding="async"
        alt="Actress development workspace with a coding session, changed files, and a command approval." />
      <Window title="actress" screen="Session" class="actress-mobile preview-terminal">
        <div class="preview-body">
          <div class="preview-kicker">demo-app / main</div>
          <strong class="preview-heading">Add remove(id) to TodoList</strong>
          <div class="code-task"><FileCode2 size={14} /> <span>Edit src/todo.ts</span></div>
          <div class="diff-preview"><span>+ remove(id: string)</span><span>+   items.delete(id)</span></div>
          <div class="approval-preview"><strong>Run a command?</strong><code>bun test src/todo.test.ts</code><span>Awaiting approval</span></div>
        </div>
      </Window>
    </>
  )
}

function Carnal() {
  return (
    <Window title="carnal" screen="Campaign plan" concept class="preview-campaign">
      <div class="preview-body">
        <div class="preview-kicker">Go-to-market workspace</div>
        <strong class="preview-heading">Product launch</strong>
        <div class="campaign-grid">
          <div><span>Brief</span><strong>Audience and positioning</strong><small>Ready for review</small></div>
          <div><span>Campaign</span><strong>Launch sequence</strong><small>Drafting</small></div>
        </div>
        <div class="preview-note"><Megaphone size={16} /> Launch announcement <span>Draft</span></div>
      </div>
    </Window>
  )
}

function Vibedropper() {
  return (
    <Window title="vibedropper" screen="Dashboard" class="preview-broadcast">
      <div class="app-tabs">Overview <span>Campaigns</span><span>Sequences</span></div>
      <div class="preview-body">
        <div class="preview-kicker">Demo workspace</div>
        <strong class="preview-heading">Audience overview</strong>
        <div class="metric-grid"><div><small>Subscribers</small><strong>1,248</strong></div><div><small>Open rate</small><strong>42%</strong></div><div><small>Campaigns</small><strong>08</strong></div></div>
        <div class="chart-preview" aria-hidden="true">
          <For each={[24, 32, 28, 45, 40, 54, 48, 61, 68, 63, 80, 92]}>{(height) => <i style={{ height: `${height}%` }} />}</For>
        </div>
        <div class="preview-note"><Mail size={15} /> Welcome sequence <span>Draft</span></div>
      </div>
    </Window>
  )
}

function Faceswap() {
  return (
    <Window title="faceswap" screen="Video editor" concept class="preview-video">
      <div class="preview-body video-body">
        <div class="video-stage">
          <div class="video-screen"><Clapperboard size={22} /><strong>Scene 02</strong><span>9:16</span></div>
          <div class="video-settings"><strong>Scenes</strong><span>01 / Opening</span><span>02 / Story</span><span>03 / Outro</span></div>
        </div>
        <div class="video-transport"><Play size={14} fill="currentColor" /> <span>00:08 / 00:24</span></div>
        <div class="video-track"><i /><i /><i /></div>
        <div class="audio-track"><AudioLines size={14} /><span>Voiceover</span></div>
      </div>
    </Window>
  )
}

function Racks() {
  return (
    <Window title="racks" screen="Circle dashboard" class="preview-circle">
      <div class="app-tabs">Overview <span>Quests</span><span>Leaderboard</span></div>
      <div class="preview-body">
        <div class="circle-banner">
          <div><div class="preview-kicker">Arena</div><strong class="preview-heading">Circle quests</strong></div>
          <img src="/products/racks-rewards.png" alt="" loading="lazy" decoding="async" />
        </div>
        <div class="preview-note"><CircleDot size={15} /> Weekly challenge <ChevronRight size={14} /></div>
        <div class="preview-note"><Check size={15} /> Community leaderboard <ChevronRight size={14} /></div>
      </div>
    </Window>
  )
}

export function ProductPreview(props: { product: Product }) {
  return (
    <div class="product-preview" data-visual data-preview={props.product.id}
      role="group" aria-label={`${props.product.name} interface preview`}>
      <Switch>
        <Match when={props.product.id === 'psychiatrist'}><Psychiatrist /></Match>
        <Match when={props.product.id === 'actress'}><Actress /></Match>
        <Match when={props.product.id === 'carnal'}><Carnal /></Match>
        <Match when={props.product.id === 'vibedropper'}><Vibedropper /></Match>
        <Match when={props.product.id === 'faceswap'}><Faceswap /></Match>
        <Match when={props.product.id === 'racks'}><Racks /></Match>
      </Switch>
    </div>
  )
}
