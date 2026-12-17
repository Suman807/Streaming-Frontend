import LogoMark from '../brand/LogoMark'

export default function MenuBar() {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-white/5 px-4 py-3 text-xs">
      <span className="flex items-center gap-2 font-semibold">
        <LogoMark className="size-3.5" />
        Streamly
      </span>
      <h2 id="landing-preview-title" className="font-medium text-slate-300">App preview</h2>
    </div>
  )
}
