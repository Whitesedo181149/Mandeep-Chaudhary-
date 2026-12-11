import React, { useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  Github,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  PenTool,
  Phone,
  Rocket,
  SearchCheck,
  ShieldCheck,
  Star,
  X,
  Youtube,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AllSkillsModal } from '../components/AllSkillsModal.tsx';
import { ContactBookingSection } from '../components/ContactBookingSection.tsx';
import { HexBackground3D } from '../components/HexBackground3D.tsx';
import { MarketplaceCheckoutModal } from '../components/MarketplaceCheckoutModal.tsx';
import { SkillIconBadge } from '../components/SkillIcons.tsx';
import { usePortfolio } from '../context/PortfolioContext.tsx';
import type { MarketplaceProduct, ProcessStep } from '../types.ts';

interface PortfolioHomeProps {
  onNavigate: (path: string) => void;
}

function ProcessIcon({ icon }: { icon: ProcessStep['icon'] }) {
  switch (icon) {
    case 'discuss':
      return <MessageSquare className="w-5 h-5 text-[#5C1D24]" />;
    case 'plan':
      return <ClipboardList className="w-5 h-5 text-[#5C1D24]" />;
    case 'design':
      return <PenTool className="w-5 h-5 text-[#5C1D24]" />;
    case 'test':
      return <SearchCheck className="w-5 h-5 text-[#5C1D24]" />;
    case 'deliver':
      return <Rocket className="w-5 h-5 text-[#5C1D24]" />;
    default:
      return <MessageSquare className="w-5 h-5 text-[#5C1D24]" />;
  }
}

export function PortfolioHome({ onNavigate }: PortfolioHomeProps) {
  const { siteConfig, products, reviews, submitPublicReview } = usePortfolio();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkoutProduct, setCheckoutProduct] = useState<MarketplaceProduct | null>(null);
  const [bookingProduct, setBookingProduct] = useState<MarketplaceProduct | null>(null);
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);

  // Interactive Review Form State
  const [reviewName, setReviewName] = useState('');
  const [reviewRole, setReviewRole] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const vis = siteConfig.sectionVisibility;

  const navItems = [
    vis.about && { label: 'About', href: '#about' },
    vis.education && { label: 'Education', href: '#education' },
    vis.process && { label: 'Process', href: '#process' },
    vis.marketplace && { label: 'Marketplace', href: '#marketplace' },
    vis.feedback && { label: 'Feedback', href: '#feedback' },
    vis.contact && { label: 'Contact', href: '#contact' },
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  const handleProceedToBooking = (product: MarketplaceProduct) => {
    setCheckoutProduct(null);
    setBookingProduct(product);
    const el = document.getElementById('contact');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewFeedback(null);
    if (reviewName.trim().length < 2 || reviewMessage.trim().length < 4) {
      setReviewFeedback({
        type: 'err',
        text: 'Please enter your name and review message.',
      });
      return;
    }
    setReviewSubmitting(true);
    const res = await submitPublicReview({
      clientName: reviewName.trim(),
      clientRole: reviewRole.trim() || 'Client',
      rating: reviewRating,
      message: reviewMessage.trim(),
    });
    setReviewSubmitting(false);
    if (res.ok) {
      setReviewName('');
      setReviewRole('');
      setReviewRating(5);
      setReviewMessage('');
      setReviewFeedback({
        type: 'ok',
        text: 'Thank you! Your review has been sent to Mandeep for verification and will appear once approved.',
      });
    } else {
      setReviewFeedback({
        type: 'err',
        text: res.error || 'Unable to submit review right now.',
      });
    }
  };

  const heroNameParts = siteConfig.heroName.trim().split(/\s+/);
  const firstName = heroNameParts[0] || 'Mandeep';
  const restName = heroNameParts.slice(1).join(' ');

  return (
    <div className="relative min-h-screen bg-[#F5F1EB] text-[#1F1916] overflow-x-clip">
      {/* Full-Site Interactive 3D Embossed Hexagonal Background */}
      <HexBackground3D />

      {/* 1. Sticky Top Navbar (Strict 3-Zone Top Bar Contract) */}
      <header className="sticky top-0 z-40 bg-[#F5F1EB]/90 backdrop-blur-md border-b border-[#E5DDD2]/80">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="text-sm sm:text-base font-editorial font-bold tracking-[0.12em] uppercase text-[#1F1916] whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <span>{siteConfig.heroName.toUpperCase()}</span>
            <span className="text-[#5C1D24] text-lg leading-none" aria-hidden="true">
              &bull;
            </span>
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#6E625B]"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#5C1D24] transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#contact"
              className="hidden sm:inline-flex items-center justify-center px-5 py-2 rounded-full bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0"
            >
              Get in Touch
            </a>
            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="lg:hidden w-10 h-10 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] flex items-center justify-center text-[#1F1916] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#FAF8F5] border-b border-[#E5DDD2] px-5 py-4 space-y-2">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-[#1F1916] hover:text-[#5C1D24]"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 inline-flex w-full items-center justify-center px-5 py-2.5 rounded-full bg-[#5C1D24] text-[#FAF8F5] text-xs font-semibold"
            >
              Get in Touch
            </a>
          </div>
        )}
      </header>

      <main id="top" className="relative z-10">
        {/* 2. Hero Section */}
        <section className="pt-12 pb-16 sm:pt-16 sm:pb-24">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7"
              >
                <h1 className="font-editorial text-5xl sm:text-6xl lg:text-[4.25rem] font-bold leading-[1.04] tracking-tight text-[#5C1D24] [text-wrap:balance]">
                  {firstName}
                  {restName ? (
                    <>
                      <br />
                      {restName}
                    </>
                  ) : null}
                </h1>

                <p className="mt-5 text-base sm:text-lg font-medium text-[#1F1916] tracking-tight">
                  {siteConfig.heroSubtitle}
                </p>

                <p className="mt-4 text-sm sm:text-base text-[#6E625B] leading-relaxed max-w-xl">
                  {siteConfig.heroBio}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <a
                    href={vis.marketplace ? '#marketplace' : '#contact'}
                    className="inline-flex items-center justify-center px-7 py-3 rounded-full bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-sm font-semibold transition-colors whitespace-nowrap shadow-sm"
                  >
                    View My Work
                  </a>
                  <a
                    href="/api/cv/download"
                    download="Mandeep_Chaudhary_CV.pdf"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#FAF8F5]/90 hover:bg-[#FFFFFF] border border-[#C9BDB0] text-[#1F1916] text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 text-[#5C1D24]" />
                    <span>Download CV</span>
                  </a>
                </div>
              </motion.div>

              {/* Arched-Top Framed Portrait */}
              <motion.div
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5 flex justify-center lg:justify-end"
              >
                <div className="relative w-full max-w-[360px]">
                  <div className="relative rounded-t-[180px] rounded-b-[28px] p-3 bg-[#FAF8F5] border border-[#E5DDD2] shadow-[0_28px_60px_-20px_rgba(31,25,22,0.18)]">
                    <div className="rounded-t-[168px] rounded-b-[20px] overflow-hidden bg-gradient-to-b from-[#EDE6DC] via-[#E8DFD3] to-[#DED3C4] aspect-[4/5] flex items-end justify-center">
                      <img
                        src={siteConfig.heroImageUrl}
                        alt={`${siteConfig.heroName} studio portrait`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 3. About Me Section */}
        {vis.about && (
          <section id="about" className="py-16 sm:py-20">
            <div className="max-w-6xl mx-auto px-5 sm:px-8">
              <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-5">
                  <div className="editorial-card rounded-2xl p-3">
                    <div className="rounded-xl overflow-hidden bg-gradient-to-br from-[#F1EBE2] to-[#E3D9CA] aspect-[16/10] pt-2 flex items-end justify-center">
                      <img
                        src={siteConfig.aboutImageUrl}
                        alt={`About ${siteConfig.heroName}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain object-bottom"
                      />
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <p className="text-xs font-semibold tracking-[0.14em] text-[#5C1D24] mb-2">
                    {siteConfig.aboutTag}
                  </p>
                  <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F1916] tracking-tight">
                    {siteConfig.aboutHeading}
                  </h2>
                  <p className="mt-4 text-sm sm:text-base text-[#6E625B] leading-relaxed">
                    {siteConfig.aboutBio}
                  </p>

                  {/* 3 Stat Cards */}
                  <div className="mt-7 grid grid-cols-3 gap-3 sm:gap-4">
                    <div className="editorial-card rounded-xl px-4 py-4 text-center">
                      <div className="font-editorial text-2xl sm:text-3xl font-bold text-[#5C1D24] tabular-nums">
                        {siteConfig.statProjectsValue}
                      </div>
                      <div className="mt-1 text-xs text-[#6E625B] font-medium">
                        {siteConfig.statProjectsLabel}
                      </div>
                    </div>
                    <div className="editorial-card rounded-xl px-4 py-4 text-center">
                      <div className="font-editorial text-2xl sm:text-3xl font-bold text-[#5C1D24] tabular-nums">
                        {siteConfig.statYearsValue}
                      </div>
                      <div className="mt-1 text-xs text-[#6E625B] font-medium">
                        {siteConfig.statYearsLabel}
                      </div>
                    </div>
                    <div className="editorial-card rounded-xl px-4 py-4 text-center">
                      <div className="font-editorial text-2xl sm:text-3xl font-bold text-[#5C1D24] tabular-nums">
                        {siteConfig.statSatisfactionValue}
                      </div>
                      <div className="mt-1 text-xs text-[#6E625B] font-medium">
                        {siteConfig.statSatisfactionLabel}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 4. Education & My Journey */}
        {vis.education && (
          <section id="education" className="py-16 sm:py-20">
            <div className="max-w-6xl mx-auto px-5 sm:px-8">
              <div className="mb-10">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#5C1D24] mb-2">
                  EDUCATION &amp; MY JOURNEY
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F1916] tracking-tight">
                  Education &amp; My Journey
                </h2>
              </div>

              {/* Horizontal Timeline Bar with Maroon Nodes */}
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="hidden md:block absolute top-2.5 left-0 right-0 h-[1.5px] bg-[#D9CEC0]"
                />
                <div className="grid md:grid-cols-3 gap-6">
                  {siteConfig.educationItems.map((edu) => (
                    <div key={edu.id} className="relative pt-0 md:pt-8">
                      <div
                        aria-hidden="true"
                        className="hidden md:flex absolute top-0 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#FAF8F5] border-2 border-[#5C1D24] items-center justify-center"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#5C1D24]" />
                      </div>
                      <div className="editorial-card editorial-card-hover rounded-2xl p-6 h-full flex flex-col">
                        <p className="text-xs font-semibold text-[#5C1D24] tabular-nums mb-1.5">
                          {edu.period}
                        </p>
                        <h3 className="font-editorial text-lg font-semibold text-[#1F1916] leading-snug">
                          {edu.title}
                        </h3>
                        <p className="text-xs font-medium text-[#6E625B] mt-1">{edu.subtitle}</p>
                        {edu.bullets && edu.bullets.length > 0 && (
                          <ul className="mt-4 space-y-1.5 border-t border-[#EFE9E0] pt-3.5 text-xs sm:text-sm text-[#6E625B]">
                            {edu.bullets.map((b, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="text-[#5C1D24] font-bold leading-5">&middot;</span>
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 5. My Work Process — How I Deliver Success */}
        {vis.process && (
          <section id="process" className="py-16 sm:py-20">
            <div className="max-w-6xl mx-auto px-5 sm:px-8">
              <div className="mb-10">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#5C1D24] mb-2">
                  MY WORK PROCESS
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F1916] tracking-tight">
                  My Work Process — How I Deliver Success
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {siteConfig.processSteps.map((step, idx) => (
                  <div key={step.id} className="relative flex items-stretch">
                    <div className="editorial-card editorial-card-hover rounded-2xl p-5 w-full flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-10 h-10 rounded-xl bg-[#F5F1EB] border border-[#E5DDD2] flex items-center justify-center">
                          <ProcessIcon icon={step.icon} />
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#9D9188] tabular-nums">
                          0{step.number}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-editorial text-lg font-semibold text-[#1F1916]">
                          {step.number}. {step.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#6E625B]">{step.subtitle}</p>
                      </div>
                    </div>

                    {idx < siteConfig.processSteps.length - 1 && (
                      <div
                        aria-hidden="true"
                        className="hidden lg:flex items-center justify-center -mr-4 z-10 pl-1 text-[#A99C90]"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 6. My Skills — Technologies & Tools I Master (Strictly Centered Images & Details) */}
        {vis.skills && (
          <section id="skills" className="py-16 sm:py-20">
            <div className="max-w-6xl mx-auto px-5 sm:px-8">
              <div className="mb-10">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#5C1D24] mb-2">
                  MY SKILLS &amp; TECH STACK
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F1916] tracking-tight">
                  My Skills — Technologies &amp; Tools I Master
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {siteConfig.skills.map((skill) => (
                  <div
                    key={skill.id}
                    className="editorial-card editorial-card-hover rounded-2xl p-5 flex flex-col items-center justify-center text-center"
                  >
                    <div className="flex items-center justify-center mx-auto">
                      <SkillIconBadge iconKey={skill.iconKey} name={skill.name} />
                    </div>
                    <h3 className="mt-3.5 font-sans text-sm font-semibold text-[#1F1916] text-center w-full">
                      {skill.name}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#6E625B] text-center w-full">
                      {skill.category || 'Core Mastery'}
                    </p>
                    <div className="mt-3 w-full h-1.5 rounded-full bg-[#EFE9E0] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#5C1D24] transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, skill.percentage))}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs font-semibold text-[#5C1D24] tabular-nums text-center w-full">
                      {skill.percentage}% Proficiency
                    </p>
                  </div>
                ))}

                {/* Interactive Clickable Card: 80+ More Tools & Skills */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSkillsModalOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSkillsModalOpen(true);
                    }
                  }}
                  className="rounded-2xl p-5 bg-[#FAF8F5] hover:bg-[#FFFDF9] border-2 border-[#5C1D24] shadow-[0_12px_28px_-14px_rgba(92,29,36,0.25)] hover:shadow-[0_18px_36px_-14px_rgba(92,29,36,0.35)] transition-all flex flex-col items-center justify-center text-center cursor-pointer group"
                >
                  <div className="flex items-center justify-center mx-auto group-hover:scale-105 transition-transform">
                    <SkillIconBadge iconKey="more" name="More" />
                  </div>
                  <h3 className="mt-3 font-editorial text-base font-bold text-[#5C1D24] leading-tight text-center w-full">
                    {siteConfig.moreSkillsTitle}
                  </h3>
                  <p className="mt-1.5 text-[11px] text-[#6E625B] leading-relaxed text-center w-full">
                    {siteConfig.moreSkillsSubtitle}
                  </p>
                  <span className="mt-2.5 inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#5C1D24] underline underline-offset-2">
                    <span>View All Tools</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 7. Ready-to-Sell Websites & Apps (Digital Asset Marketplace) */}
        {vis.marketplace && (
          <section id="marketplace" className="py-16 sm:py-20">
            <div className="max-w-6xl mx-auto px-5 sm:px-8">
              <div className="mb-10">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#5C1D24] mb-2">
                  READY-TO-SELL WEBSITES &amp; APPS
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F1916] tracking-tight">
                  Ready-to-Sell Websites &amp; Apps — Buy Premium Digital Assets
                </h2>
              </div>

              {products.length === 0 ? (
                <div className="editorial-card rounded-2xl p-10 text-center text-sm text-[#6E625B]">
                  New digital assets are being curated. Contact Mandeep below for custom builds.
                </div>
              ) : (
                <div className="grid md:grid-cols-3 gap-6">
                  {products.map((product) => {
                    const hasExternalDemo =
                      product.demoUrl &&
                      (product.demoUrl.startsWith('https://') || product.demoUrl.startsWith('http://'));

                    return (
                      <article
                        key={product.id}
                        className="editorial-card editorial-card-hover rounded-2xl overflow-hidden flex flex-col"
                      >
                        <div className="aspect-[4/3] bg-[#EFE9E0] overflow-hidden border-b border-[#E5DDD2]">
                          <img
                            src={product.imageUrl}
                            alt={product.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                          />
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="text-xs text-[#6E625B] mb-1">{product.category}</div>
                            <h3 className="font-editorial text-lg font-semibold text-[#1F1916] leading-snug">
                              {product.title}
                            </h3>
                            <p className="mt-1.5 text-xs text-[#6E625B] line-clamp-2 leading-relaxed">
                              {product.subtitle || product.description}
                            </p>
                            <div className="mt-3 font-editorial text-xl font-bold text-[#5C1D24] tabular-nums">
                              {product.priceDisplay}
                            </div>
                          </div>

                          {/* Side-by-Side Buy Now + Open Link Buttons */}
                          <div className="mt-4 grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => setCheckoutProduct(product)}
                              className="w-full py-2.5 px-3 rounded-lg bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Buy Now
                            </button>

                            {hasExternalDemo ? (
                              <a
                                href={product.demoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="w-full py-2.5 px-3 rounded-lg bg-[#FAF8F5] hover:bg-[#EFE9E0] border border-[#5C1D24]/40 text-[#5C1D24] text-xs font-semibold tracking-wide transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                              >
                                <span>Open Link</span>
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setCheckoutProduct(product)}
                                className="w-full py-2.5 px-3 rounded-lg bg-[#FAF8F5] hover:bg-[#EFE9E0] border border-[#5C1D24]/40 text-[#5C1D24] text-xs font-semibold tracking-wide transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <span>Open Link</span>
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* 8. Live Client Feedback — Reviews From Real Clients */}
        {vis.feedback && (
          <section id="feedback" className="py-16 sm:py-20">
            <div className="max-w-6xl mx-auto px-5 sm:px-8">
              <div className="mb-10">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#5C1D24] mb-2">
                  LIVE CLIENT FEEDBACK
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F1916] tracking-tight">
                  Live Client Feedback — Reviews From Real Clients
                </h2>
              </div>

              <div className="grid lg:grid-cols-12 gap-6 items-start">
                {/* Verified Review Cards */}
                <div className="lg:col-span-8 grid sm:grid-cols-2 gap-5">
                  {reviews.length === 0 ? (
                    <div className="sm:col-span-2 editorial-card rounded-2xl p-8 text-center text-sm text-[#6E625B]">
                      Be the first client to share your experience on the right.
                    </div>
                  ) : (
                    reviews.map((rev) => (
                      <article
                        key={rev.id}
                        className="editorial-card rounded-2xl p-6 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-3.5 mb-4">
                            {rev.avatarUrl ? (
                              <img
                                src={rev.avatarUrl}
                                alt={rev.clientName}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-full object-cover border border-[#E5DDD2]"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-full bg-[#5C1D24] text-[#FAF8F5] font-editorial font-bold text-sm flex items-center justify-center shrink-0">
                                {rev.clientName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <h3 className="font-sans text-sm font-semibold text-[#1F1916] truncate">
                                {rev.clientName}
                              </h3>
                              <p className="text-xs text-[#6E625B] truncate">{rev.clientRole}</p>
                            </div>
                          </div>

                          <p className="text-sm text-[#493F3A] leading-relaxed">
                            &ldquo;{rev.message}&rdquo;
                          </p>
                        </div>

                        <div className="mt-5 pt-3.5 border-t border-[#EFE9E0] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3.5 h-3.5 ${
                                  star <= rev.rating
                                    ? 'fill-[#C88A2B] text-[#C88A2B]'
                                    : 'text-[#D8CEC0]'
                                }`}
                              />
                            ))}
                          </div>
                          {rev.verified && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#166534]">
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>
                      </article>
                    ))
                  )}
                </div>

                {/* Leave a Comment Box */}
                <form
                  onSubmit={handleReviewSubmit}
                  className="lg:col-span-4 editorial-card rounded-2xl p-6 space-y-3.5"
                >
                  <h3 className="font-editorial text-lg font-semibold text-[#1F1916]">
                    Leave a comment...
                  </h3>

                  <div>
                    <label htmlFor="rev-name" className="sr-only">
                      Your Name
                    </label>
                    <input
                      id="rev-name"
                      type="text"
                      required
                      maxLength={100}
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24]"
                    />
                  </div>

                  <div>
                    <label htmlFor="rev-role" className="sr-only">
                      Role or Company (optional)
                    </label>
                    <input
                      id="rev-role"
                      type="text"
                      maxLength={120}
                      value={reviewRole}
                      onChange={(e) => setReviewRole(e.target.value)}
                      placeholder="Role / Company (optional)"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24]"
                    />
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <span className="text-xs font-medium text-[#6E625B]">Your Rating</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          aria-label={`Rate ${star} stars`}
                          className="p-0.5 cursor-pointer"
                        >
                          <Star
                            className={`w-4 h-4 transition-colors ${
                              star <= reviewRating
                                ? 'fill-[#C88A2B] text-[#C88A2B]'
                                : 'text-[#D8CEC0] hover:text-[#C88A2B]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="rev-message" className="sr-only">
                      Review Message
                    </label>
                    <textarea
                      id="rev-message"
                      rows={3}
                      required
                      maxLength={1000}
                      value={reviewMessage}
                      onChange={(e) => setReviewMessage(e.target.value)}
                      placeholder="Share your experience working with Mandeep..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24] resize-none"
                    />
                  </div>

                  {reviewFeedback && (
                    <div
                      className={`text-xs px-3 py-2 rounded-lg flex items-start gap-2 ${
                        reviewFeedback.type === 'ok'
                          ? 'bg-[#166534]/10 text-[#14532D]'
                          : 'bg-[#991B1B]/10 text-[#7F1D1D]'
                      }`}
                    >
                      {reviewFeedback.type === 'ok' && (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{reviewFeedback.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#5C1D24] hover:bg-[#451319] disabled:opacity-60 text-[#FAF8F5] text-xs font-semibold tracking-wide transition-colors cursor-pointer"
                  >
                    {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* 9. Hire Me & Start a Project (Contact & Advance Payment Section) */}
        {vis.contact && (
          <ContactBookingSection
            selectedProduct={bookingProduct}
            onClearSelectedProduct={() => setBookingProduct(null)}
          />
        )}
      </main>

      {/* 10. Footer */}
      <footer className="relative z-10 border-t border-[#E5DDD2] bg-[#FAF8F5]/90 backdrop-blur-xs mt-8">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-7 border-b border-[#E5DDD2]">
            <div>
              <div className="font-editorial text-lg font-bold tracking-[0.1em] uppercase text-[#1F1916]">
                {siteConfig.heroName.toUpperCase()}{' '}
                <span className="text-[#5C1D24]">&bull;</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-[#6E625B]">
                {siteConfig.contactEmail && (
                  <a
                    href={`mailto:${siteConfig.contactEmail}`}
                    className="inline-flex items-center gap-1.5 hover:text-[#5C1D24] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#5C1D24]" />
                    <span>{siteConfig.contactEmail}</span>
                  </a>
                )}
                {siteConfig.contactWhatsapp && (
                  <a
                    href={`https://wa.me/${siteConfig.contactWhatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[#5C1D24] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#5C1D24]" />
                    <span>{siteConfig.contactWhatsapp}</span>
                  </a>
                )}
                {siteConfig.locationText && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#5C1D24]" />
                    <span>{siteConfig.locationText}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {siteConfig.socialGithub && (
                <a
                  href={siteConfig.socialGithub}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  className="w-9 h-9 rounded-full border border-[#E5DDD2] bg-[#F5F1EB] hover:bg-[#5C1D24] hover:text-[#FAF8F5] text-[#1F1916] flex items-center justify-center transition-colors"
                >
                  <Github className="w-4 h-4" />
                </a>
              )}
              {siteConfig.socialLinkedin && (
                <a
                  href={siteConfig.socialLinkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="w-9 h-9 rounded-full border border-[#E5DDD2] bg-[#F5F1EB] hover:bg-[#5C1D24] hover:text-[#FAF8F5] text-[#1F1916] flex items-center justify-center transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
              {siteConfig.socialInstagram && (
                <a
                  href={siteConfig.socialInstagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 rounded-full border border-[#E5DDD2] bg-[#F5F1EB] hover:bg-[#5C1D24] hover:text-[#FAF8F5] text-[#1F1916] flex items-center justify-center transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {siteConfig.socialYoutube && (
                <a
                  href={siteConfig.socialYoutube}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="YouTube"
                  className="w-9 h-9 rounded-full border border-[#E5DDD2] bg-[#F5F1EB] hover:bg-[#5C1D24] hover:text-[#FAF8F5] text-[#1F1916] flex items-center justify-center transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          <div className="pt-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6E625B]">
            <p>{siteConfig.copyrightText}</p>
            <button
              type="button"
              onClick={() => onNavigate('/admin/login')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E625B] hover:text-[#5C1D24] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Control Panel</span>
            </button>
          </div>
        </div>
      </footer>

      {/* 80+ Mastered Tools & Skills Modal */}
      <AllSkillsModal
        isOpen={skillsModalOpen}
        onClose={() => setSkillsModalOpen(false)}
        customSkills={siteConfig.skills}
        title={siteConfig.moreSkillsTitle}
      />

      {/* Marketplace Quick Checkout Modal */}
      <MarketplaceCheckoutModal
        product={checkoutProduct}
        onClose={() => setCheckoutProduct(null)}
        onProceedToBooking={handleProceedToBooking}
      />
    </div>
  );
}
