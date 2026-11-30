// Hero visual: "dictate with Wispr Flow (or type), Munshi finds the form". A small slanted panel
// that loops through three sample complaints (about 12 s). Pure markup, no state: the timing is
// all CSS (flow.css) and only <FlowPause /> is client code. Decorative, so aria-hidden, with one
// visually hidden sentence for screen readers. The result rows come from flowExamples.ts.
import './flow.css'
import { ArrowDown, ListChecks } from '@phosphor-icons/react'
import { FlowPause } from './FlowPause'
import type { FlowExample } from './flowExamples'

export interface FlowLabels {
  caption: string
  orType: string
  sample: string
  matched: string
  checklist: string
  alt: string
}

const BARS = [0.35, 0.7, 1, 0.55, 0.85, 0.4, 0.95, 0.6, 0.3, 0.8, 0.5, 0.75]

export function FlowToForm({ examples, labels }: { examples: FlowExample[]; labels: FlowLabels }) {
  return (
    <div className="flow" data-paused="false">
      <p className="sr-only">{labels.alt}</p>
      <div className="flow-tilt" aria-hidden="true">
        <div className="flow-panel">
          <div className="flow-head">
            <span className="caption-3 flow-chip">{labels.sample}</span>
          </div>
          <div className="flow-stage">
            {examples.map((example, k) => {
              const words = example.text.split(' ')
              const step = Math.min(0.2, 1.2 / words.length)
              return (
                <div key={example.routeId} className="flow-ex" style={{ '--k': k } as React.CSSProperties}>
                  <div className="flow-dict">
                    <span className="flow-bars">
                      {BARS.map((s, i) => (
                        <span key={i} className="flow-bar" style={{ '--b': i, '--s': s } as React.CSSProperties} />
                      ))}
                    </span>
                    <span className="caption-1 flow-caption">{labels.caption}</span>
                    <span className="caption-3 flow-chip flow-chip-quiet">{labels.orType}</span>
                  </div>
                  <p className="body-6 flow-box">
                    {words.map((word, i) => (
                      <span key={i} className="flow-w" style={{ '--t': `${(0.4 + i * step).toFixed(2)}s` } as React.CSSProperties}>
                        {word}{' '}
                      </span>
                    ))}
                  </p>
                  <span className="flow-link">
                    <ArrowDown size={20} weight="regular" aria-hidden="true" />
                  </span>
                  <div className="flow-result">
                    <p className="title-4 flow-clamp">{example.title}</p>
                    <p className="caption-2 flow-clamp flow-muted">{example.authority}</p>
                    <p className="caption-1 flow-matched">
                      {labels.matched}: {example.matched.join(', ')}
                    </p>
                    <span className="caption-3 flow-done">
                      <ListChecks size={16} weight="regular" aria-hidden="true" />
                      {labels.checklist}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <FlowPause />
    </div>
  )
}
