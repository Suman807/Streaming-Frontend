import { useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { BackdropVideo } from '../ui/Backdrop'
import PlayButton from '../ui/PlayButton'

export default function Hero() {
  const reducedMotion = useReducedMotion()
  const [videoPlaying, setVideoPlaying] = useState(false)

  return (
    <section className="landing-hero relative isolate text-center" aria-labelledby="landing-title">
      <div className="landing-hero-backdrop absolute inset-0 -z-10 pointer-events-none" aria-hidden="true">
        {!reducedMotion && (
          <div className={`landing-hero-video absolute inset-0 motion-reduce:hidden ${videoPlaying ? '' : 'invisible'}`}>
            <BackdropVideo
              className="h-full w-full object-cover"
              onPlaying={() => setVideoPlaying(true)}
              onError={() => setVideoPlaying(false)}
            />
          </div>
        )}
      </div>
      <div className="landing-container flex flex-col items-center">
        <h1 id="landing-title" className="landing-hero-title font-semibold tracking-tight">
          <span className="block">Your cinema.</span>
          <span className="landing-hero-accent block animate-shiny motion-reduce:animate-none">Reimagined</span>
        </h1>
        <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-200">
          Streamly is the home for every video you make and love. Upload once, then stream anywhere in
          smooth, chunked playback — seek instantly, no waiting for downloads.
        </p>
        <div className="mt-6 flex flex-col items-center gap-2">
          <PlayButton variant="orbit" />
          <span className="text-xs text-slate-300">Streams in any modern browser · No downloads</span>
        </div>
      </div>
    </section>
  )
}
