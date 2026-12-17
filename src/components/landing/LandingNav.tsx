import { useRef, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import LogoMark from '../brand/LogoMark'
import PlayButton from '../ui/PlayButton'

const LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Stories', href: '#stories' },
  { label: 'Browse', to: '/browse' },
  { label: 'Upload', to: '/upload' },
]

const linkClass = 'text-white/70 text-sm font-medium hover:text-white transition-colors'

function NavItem({ item, onClick }: { item: (typeof LINKS)[number]; onClick?: () => void }) {
  return item.to ? (
    <Link to={item.to} className={linkClass} onClick={onClick}>
      {item.label}
    </Link>
  ) : (
    <a href={item.href} className={linkClass} onClick={onClick}>
      {item.label}
    </a>
  )
}

export default function LandingNav() {
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  return (
    <nav
      className="landing-container relative z-20 flex items-center justify-between gap-4 py-3"
      aria-label="Main"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        setOpen(false)
        menuButton.current?.focus()
      }}
    >
      <Link to="/" aria-label="Streamly home">
        <LogoMark />
      </Link>

      <div className="hidden md:flex gap-5 lg:gap-8">
        {LINKS.map((item) => <NavItem key={item.label} item={item} />)}
      </div>

      <div className="hidden md:block">
        <PlayButton />
      </div>

      <button
        ref={menuButton}
        type="button"
        className="md:hidden w-10 h-10 rounded-full border border-white/10 bg-white/5 grid place-items-center"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls={open ? 'landing-mobile-menu' : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
      </button>

      {open && (
        <div
          id="landing-mobile-menu"
          className="md:hidden absolute top-full inset-x-0 z-30 rounded-2xl border border-white/15 bg-app-panel shadow-xl p-4 flex flex-col gap-4"
        >
          {LINKS.map((item) => (
            <NavItem key={item.label} item={item} onClick={() => setOpen(false)} />
          ))}
          <PlayButton full />
        </div>
      )}
    </nav>
  )
}
