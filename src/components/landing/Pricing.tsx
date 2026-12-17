import { useState } from 'react'
import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { pillPrimary } from '../../theme/styles'

interface Plan {
  tier: string
  monthly: string
  yearly: string
  desc: string
  features: string[]
  pro?: boolean
}

// Display-only plans — the backend has no billing yet.
const PLANS: Plan[] = [
  {
    tier: 'Free',
    monthly: 'Free',
    yearly: 'Free',
    desc: 'For viewers and creators pressing play for the first time.',
    features: [
      'Stream in up to 720p',
      'Upload videos up to 100 MB',
      '3 uploads per month',
      'Watch on web and mobile',
      'Personal watchlist',
    ],
  },
  {
    tier: 'Standard',
    monthly: '$9,99/m',
    yearly: '$99,99/y',
    desc: 'For creators and small teams sharing their work with an audience.',
    features: [
      'Stream in Full HD 1080p',
      'Unlimited uploads',
      'Smart chapters on every video',
      'Share with up to 5 members',
      'Ad-free playback',
    ],
  },
  {
    tier: 'Pro',
    monthly: '$19,99/m',
    yearly: '$199,99/y',
    desc: 'For studios, educators, and brands streaming at scale.',
    features: [
      'Stream in 4K HDR',
      'Priority processing',
      'Advanced view analytics',
      'Unlimited team members',
      'Custom branded player',
    ],
    pro: true,
  },
]

export default function Pricing() {
  const [yearly, setYearly] = useState(false)

  return (
    <section id="pricing" className="landing-container landing-section scroll-mt-8" aria-labelledby="pricing-title">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h2 id="pricing-title" className="text-3xl font-semibold tracking-tight md:text-5xl">Pricing</h2>
        <div className="flex items-center gap-3 text-sm">
          <span className={yearly ? 'text-slate-400' : 'font-medium text-white'} aria-hidden="true">Monthly</span>
          <button
            type="button"
            role="switch"
            aria-checked={yearly}
            aria-label="Yearly billing"
            className={`relative h-8 w-14 rounded-full border transition-colors motion-reduce:transition-none ${
              yearly ? 'border-cyan-400 bg-cyan-400' : 'border-slate-500 bg-slate-700'
            }`}
            onClick={() => setYearly((value) => !value)}
          >
            <span
              aria-hidden="true"
              className={`absolute start-1 top-1/2 size-5 -translate-y-1/2 rounded-full transition-transform motion-reduce:transition-none ${
                yearly ? 'translate-x-6 bg-slate-950' : 'bg-white'
              }`}
            />
          </button>
          <span className={yearly ? 'font-medium text-white' : 'text-slate-400'} aria-hidden="true">Yearly</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        {PLANS.map((plan) => (
          <article
            key={plan.tier}
            className={`flex min-w-0 flex-col rounded-2xl border p-5 sm:p-6 xl:p-8 ${
              plan.pro ? 'border-cyan-300/40 bg-slate-900' : 'border-white/15 bg-app-panel'
            }`}
          >
            <h3 className="text-base font-semibold text-slate-200">{plan.tier}</h3>
            <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{yearly ? plan.yearly : plan.monthly}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">{plan.desc}</p>
            <ul className="mt-5 mb-6 space-y-3">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm leading-5 text-slate-200">
                  <Check className="mt-0.5 size-4 shrink-0 text-cyan-300" aria-hidden="true" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Link to="/signin" aria-label={`Choose plan: ${plan.tier}`} className={`${pillPrimary} mt-auto self-start`}>
              Choose Plan
            </Link>
          </article>
        ))}
      </div>

    </section>
  )
}
