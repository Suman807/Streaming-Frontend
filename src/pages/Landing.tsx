import LandingNav from '../components/landing/LandingNav'
import Hero from '../components/landing/Hero'
import PlayerMockup from '../components/landing/PlayerMockup'
import FeatureStreaming from '../components/landing/FeatureStreaming'
import TechCloud from '../components/landing/TechCloud'
import Testimonials from '../components/landing/Testimonials'
import Pricing from '../components/landing/Pricing'
import FinalCTA from '../components/landing/FinalCTA'
import Footer from '../components/landing/Footer'
import './landing.css'

export default function Landing() {
  return (
    <div className="min-h-screen bg-app-surface text-app-ink selection:bg-brand/30">
      <LandingNav />
      <main>
        <Hero />
        <PlayerMockup />
        <FeatureStreaming />
        <TechCloud />
        <Testimonials />
        <Pricing />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  )
}
