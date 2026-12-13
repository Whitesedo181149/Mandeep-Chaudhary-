import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Mail, MapPin, Phone, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext.tsx';
import type { MarketplaceProduct } from '../types.ts';

interface ContactBookingSectionProps {
  selectedProduct: MarketplaceProduct | null;
  onClearSelectedProduct: () => void;
}

export function ContactBookingSection({
  selectedProduct,
  onClearSelectedProduct,
}: ContactBookingSectionProps) {
  const { siteConfig, submitPublicLead } = usePortfolio();

  const enabledServices = siteConfig.serviceOptions.filter((s) => s.enabled);

  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [serviceType, setServiceType] = useState(enabledServices[0]?.label || 'Website Development');
  const [budget, setBudget] = useState('');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successRef, setSuccessRef] = useState('');

  // Keep service dropdown synced when admin toggles services
  useEffect(() => {
    if (enabledServices.length > 0 && !enabledServices.some((s) => s.label === serviceType)) {
      setServiceType(enabledServices[0].label);
    }
  }, [enabledServices, serviceType]);

  // Auto-fill when user clicks "Buy Now" on a Marketplace asset
  useEffect(() => {
    if (!selectedProduct) return;
    if (enabledServices.some((s) => s.label === selectedProduct.category)) {
      setServiceType(selectedProduct.category);
    }
    setBudget(selectedProduct.priceDisplay);
    setDescription(
      `I would like to purchase and customize "${selectedProduct.title}" (${selectedProduct.priceDisplay}). Please share setup timeline and handover details.`
    );
  }, [selectedProduct, enabledServices]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessRef('');

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (whatsapp.trim().length < 6) {
      setErrorMsg('Please enter a valid WhatsApp mobile number.');
      return;
    }
    if (!email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (description.trim().length < 4) {
      setErrorMsg('Please describe your project details.');
      return;
    }

    setSubmitting(true);
    const result = await submitPublicLead({
      fullName: fullName.trim(),
      whatsapp: whatsapp.trim(),
      email: email.trim(),
      serviceType,
      budget: budget.trim() || 'To be discussed',
      description: description.trim(),
      selectedProduct: selectedProduct
        ? `${selectedProduct.title} (${selectedProduct.priceDisplay})`
        : '',
      paymentScreenshotUrl: '',
      advanceAmount: selectedProduct ? selectedProduct.price : 0,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error || 'Could not submit project inquiry.');
      return;
    }

    setSuccessRef(result.leadId || 'SENT');
    setFullName('');
    setWhatsapp('');
    setEmail('');
    setBudget('');
    setDescription('');
    onClearSelectedProduct();
  };

  return (
    <section id="contact" className="relative z-10 py-16 sm:py-20">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#5C1D24] mb-2">
            HIRE ME &amp; START A PROJECT
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F1916] tracking-tight">
            Let&apos;s Work Together — Hire Me
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#6E625B] max-w-2xl">
            Fill in the details below to hire me or discuss your project requirements.
            I&apos;ll review your inquiry and reach out on WhatsApp &amp; Email shortly.
          </p>

          {(siteConfig.contactEmail || siteConfig.contactWhatsapp || siteConfig.locationText) && (
            <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {siteConfig.contactEmail && (
                <a
                  href={`mailto:${siteConfig.contactEmail}`}
                  className="editorial-card rounded-xl px-4 py-3.5 flex items-center gap-3 hover:border-[#5C1D24]/40 transition-colors"
                >
                  <span className="w-9 h-9 rounded-lg bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E625B]">
                      Email
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-[#1F1916] truncate">
                      {siteConfig.contactEmail}
                    </div>
                  </div>
                </a>
              )}

              {siteConfig.contactWhatsapp && (
                <a
                  href={`https://wa.me/${siteConfig.contactWhatsapp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="editorial-card rounded-xl px-4 py-3.5 flex items-center gap-3 hover:border-[#5C1D24]/40 transition-colors"
                >
                  <span className="w-9 h-9 rounded-lg bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E625B]">
                      WhatsApp / Phone
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-[#1F1916] truncate">
                      {siteConfig.contactWhatsapp}
                    </div>
                  </div>
                </a>
              )}

              {siteConfig.locationText && (
                <div className="editorial-card rounded-xl px-4 py-3.5 flex items-center gap-3 sm:col-span-2 lg:col-span-1">
                  <span className="w-9 h-9 rounded-lg bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E625B]">
                      Location
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-[#1F1916] truncate">
                      {siteConfig.locationText}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="editorial-card rounded-2xl p-6 sm:p-8 lg:p-10">
          {selectedProduct && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#5C1D24]/8 border border-[#5C1D24]/20">
              <div className="text-sm text-[#1F1916]">
                <span className="font-semibold text-[#5C1D24]">Selected Asset:</span>{' '}
                <span>{selectedProduct.title}</span>{' '}
                <span className="font-semibold tabular-nums">({selectedProduct.priceDisplay})</span>
              </div>
              <button
                type="button"
                onClick={onClearSelectedProduct}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#5C1D24] hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear selection</span>
              </button>
            </div>
          )}

          <div className="space-y-5">
            <div>
              <label
                htmlFor="lead-fullname"
                className="block text-xs font-semibold text-[#1F1916] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="lead-fullname"
                type="text"
                required
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your name"
                className="w-full px-4 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15 transition-colors"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="lead-whatsapp"
                  className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                >
                  Mobile Number (WhatsApp)
                </label>
                <input
                  id="lead-whatsapp"
                  type="tel"
                  required
                  maxLength={40}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15 transition-colors tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="lead-email"
                  className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="lead-email"
                  type="email"
                  required
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@example.com"
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15 transition-colors"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="lead-service"
                  className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                >
                  What do you want to build?
                </label>
                <select
                  id="lead-service"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15 transition-colors"
                >
                  {enabledServices.length > 0 ? (
                    enabledServices.map((srv) => (
                      <option key={srv.id} value={srv.label}>
                        {srv.label}
                      </option>
                    ))
                  ) : (
                    <option value="Custom Project">Custom Project</option>
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="lead-budget"
                  className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                >
                  Estimated Project Budget
                </label>
                <input
                  id="lead-budget"
                  type="text"
                  required
                  maxLength={100}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="e.g., ₹25,000 – ₹50,000 / $500 – $1,000"
                  className="w-full px-4 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="lead-description"
                className="block text-xs font-semibold text-[#1F1916] mb-1.5"
              >
                Project Description &amp; Details
              </label>
              <textarea
                id="lead-description"
                required
                rows={5}
                maxLength={3000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your project features, target audience, timeline, and specific requirements in detail..."
                className="w-full px-4 py-3 rounded-lg bg-[#FFFFFF] border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15 transition-colors resize-y"
              />
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-6 px-4 py-3 rounded-lg bg-[#991B1B]/10 border border-[#991B1B]/25 text-xs sm:text-sm text-[#7F1D1D] font-medium"
            >
              {errorMsg}
            </div>
          )}

          {successRef && (
            <div
              role="status"
              className="mt-6 px-4 py-3.5 rounded-lg bg-[#166534]/10 border border-[#166534]/25 text-xs sm:text-sm text-[#14532D] flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Project inquiry submitted! Mandeep will review your requirements and reach out on WhatsApp &amp; Email shortly.
                </span>
              </div>
              <span className="font-mono text-xs font-semibold">Ref: {successRef}</span>
            </div>
          )}

          <div className="mt-7">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 rounded-xl bg-[#5C1D24] hover:bg-[#451319] disabled:opacity-60 text-[#FAF8F5] text-sm font-semibold tracking-wide transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Inquiry...</span>
                </>
              ) : (
                <span>Submit Project Inquiry</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

