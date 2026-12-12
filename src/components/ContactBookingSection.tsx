import React, { useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, Image as ImageIcon, Loader2, Mail, MapPin, Phone, Upload, X } from 'lucide-react';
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
  const { siteConfig, uploadPaymentScreenshot, submitPublicLead } = usePortfolio();

  const enabledServices = siteConfig.serviceOptions.filter((s) => s.enabled);

  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [serviceType, setServiceType] = useState(enabledServices[0]?.label || 'Website Development');
  const [budget, setBudget] = useState('');
  const [description, setDescription] = useState('');

  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [screenshotName, setScreenshotName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successRef, setSuccessRef] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.upiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 2200);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleFileSelected = async (file: File) => {
    setErrorMsg('');
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload a PNG, JPG, or WEBP screenshot image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Screenshot file must be smaller than 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadPaymentScreenshot(file);
      setScreenshotUrl(uploaded.url);
      setScreenshotName(uploaded.filename);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Screenshot upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFileSelected(file);
  };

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
    if (siteConfig.screenshotRequired && !screenshotUrl) {
      setErrorMsg('Please upload your advance payment screenshot before submitting.');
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
      paymentScreenshotUrl: screenshotUrl,
      advanceAmount: selectedProduct ? selectedProduct.price : 0,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error || 'Could not submit project inquiry.');
      return;
    }

    setSuccessRef(result.leadId || 'BOOKED');
    setFullName('');
    setWhatsapp('');
    setEmail('');
    setBudget('');
    setDescription('');
    setScreenshotUrl('');
    setScreenshotName('');
    onClearSelectedProduct();
  };

  const qrSrc = siteConfig.qrCodeUrl
    ? siteConfig.qrCodeUrl.includes('?')
      ? siteConfig.qrCodeUrl
      : `${siteConfig.qrCodeUrl}?v=${encodeURIComponent(siteConfig.updatedAt || '1')}`
    : '/api/qr/default';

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
            Fill in the details below to hire me, scan the QR code to make an advance booking payment,
            and upload your payment screenshot to confirm your priority slot.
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

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Left Column: Client & Project Form */}
            <div className="lg:col-span-7 space-y-5">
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

            {/* Right Column: Advance Payment QR + Screenshot Upload */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6 lg:border-l lg:border-[#E5DDD2] lg:pl-8">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[#1F1916] mb-1.5">
                  Advance Booking Payment
                </h3>
                <p className="text-xs sm:text-sm text-[#6E625B] leading-relaxed mb-5">
                  {siteConfig.advanceAmountText}
                </p>

                {/* QR Scanner Frame — Styled to match the sleek dark PhonePe UPI QR */}
                <div className="flex flex-col items-center p-5 rounded-2xl bg-[#FFFFFF] border border-[#E5DDD2] shadow-xs">
                  <div className="w-52 sm:w-56 rounded-2xl bg-[#0A0A0A] border border-[#5C1D24]/30 p-3 shadow-[0_18px_38px_-14px_rgba(31,25,22,0.45)] flex flex-col items-center">
                    <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#E5DDD2]/90">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" />
                      <span>PhonePe &bull; Verified UPI</span>
                    </div>
                    <div className="w-44 h-44 sm:w-48 sm:h-48 rounded-xl bg-[#000000] overflow-hidden flex items-center justify-center">
                      <img
                        src={qrSrc}
                        alt={`UPI Payment QR Code for ${siteConfig.upiId}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="mt-2 text-[11px] font-medium text-[#FAF8F5]/85 tracking-wide">
                      {siteConfig.heroName}
                    </div>
                  </div>

                  {siteConfig.showUpiApps && (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold tracking-wide text-[#6E625B]">
                      <span className="text-[#1F1916]">SCAN TO PAY</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#5F259F]">PhonePe</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#4285F4]">GPay</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#00BAF2]">Paytm</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#00897B]">BHIM</span>
                    </div>
                  )}

                  {/* Clickable / Copyable UPI ID */}
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#F5F1EB] hover:bg-[#EFE9E0] border border-[#E5DDD2] text-xs font-mono text-[#1F1916] transition-colors cursor-pointer"
                    title="Click to copy UPI ID"
                  >
                    <span>UPI ID: {siteConfig.upiId}</span>
                    {copiedUpi ? (
                      <span className="inline-flex items-center gap-1 text-[#166534] font-sans font-semibold">
                        <Check className="w-3.5 h-3.5" />
                        Copied
                      </span>
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#5C1D24]" />
                    )}
                  </button>
                </div>
              </div>

              {/* Payment Screenshot Upload Box */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-[#1F1916]">
                    Upload Payment Screenshot
                  </label>
                  <span className="text-[11px] text-[#6E625B]">
                    {siteConfig.screenshotRequired ? 'Required (PNG, JPG)' : 'Optional (PNG, JPG)'}
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFileSelected(file);
                    e.target.value = '';
                  }}
                />

                {screenshotUrl ? (
                  <div className="rounded-xl bg-[#FFFFFF] border border-[#166534]/30 p-3.5 flex items-center gap-3.5">
                    <img
                      src={screenshotUrl}
                      alt="Uploaded payment receipt preview"
                      className="w-14 h-14 rounded-lg object-cover border border-[#E5DDD2] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span className="truncate">{screenshotName || 'screenshot_uploaded.png'}</span>
                      </div>
                      <p className="text-[11px] text-[#6E625B] mt-0.5">
                        Screenshot attached for admin verification
                      </p>
                      <div className="mt-1.5 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-[11px] font-medium text-[#5C1D24] hover:underline cursor-pointer"
                        >
                          Replace image
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setScreenshotUrl('');
                            setScreenshotName('');
                          }}
                          className="text-[11px] font-medium text-[#6E625B] hover:text-[#1F1916] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
                      dragActive
                        ? 'border-[#5C1D24] bg-[#5C1D24]/5'
                        : 'border-[#D5C9BC] bg-[#F5F1EB]/60 hover:border-[#5C1D24]/60'
                    }`}
                  >
                    {uploading ? (
                      <div className="flex flex-col items-center gap-2 py-2">
                        <Loader2 className="w-6 h-6 text-[#5C1D24] animate-spin" />
                        <span className="text-xs font-medium text-[#6E625B]">
                          Uploading payment screenshot...
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5">
                        <div className="w-9 h-9 rounded-full bg-[#FAF8F5] border border-[#E5DDD2] flex items-center justify-center text-[#5C1D24]">
                          <Upload className="w-4 h-4" />
                        </div>
                        <p className="text-xs font-medium text-[#1F1916]">
                          Drag &amp; drop or Click to upload payment screenshot
                        </p>
                        <p className="text-[11px] text-[#6E625B] inline-flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" />
                          <span>PNG, JPG or WEBP up to 5 MB</span>
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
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
                  Project inquiry &amp; advance booking submitted! Mandeep will review your screenshot and reach out on WhatsApp shortly.
                </span>
              </div>
              <span className="font-mono text-xs font-semibold">Ref: {successRef}</span>
            </div>
          )}

          <div className="mt-7">
            <button
              type="submit"
              disabled={submitting || uploading}
              className="w-full py-3.5 px-6 rounded-xl bg-[#5C1D24] hover:bg-[#451319] disabled:opacity-60 text-[#FAF8F5] text-sm font-semibold tracking-wide transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Project &amp; Payment...</span>
                </>
              ) : (
                <span>Submit Project &amp; Advance Payment</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
