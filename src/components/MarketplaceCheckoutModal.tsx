import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Loader2, Send, ShoppingBag, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext.tsx';
import type { MarketplaceProduct } from '../types.ts';

interface MarketplaceCheckoutModalProps {
  product: MarketplaceProduct | null;
  onClose: () => void;
  onProceedToBooking?: (product: MarketplaceProduct) => void;
}

export function MarketplaceCheckoutModal({
  product,
  onClose,
}: MarketplaceCheckoutModalProps) {
  const { submitPublicLead } = usePortfolio();

  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  useEffect(() => {
    if (!product) return;
    setErrorMsg('');
    setSubmittedId('');
    setMessage(
      `Hello Mandeep, mujhe "${product.title}" (${product.priceDisplay}) purchase karni hai. Please mujhe payment aur delivery details share karein.`
    );

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (fullName.trim().length < 2) {
      setErrorMsg('Please apna naam enter karein.');
      return;
    }
    if (whatsapp.trim().length < 6) {
      setErrorMsg('Please apna mobile / WhatsApp number enter karein.');
      return;
    }
    if (!email.includes('@')) {
      setErrorMsg('Please apna valid email address enter karein.');
      return;
    }
    if (message.trim().length < 4) {
      setErrorMsg('Please apna message enter karein.');
      return;
    }

    setSubmitting(true);
    const result = await submitPublicLead({
      fullName: fullName.trim(),
      whatsapp: whatsapp.trim(),
      email: email.trim(),
      serviceType: `Buy Asset: ${product.title}`,
      budget: product.priceDisplay,
      description: message.trim(),
      selectedProduct: `${product.title} (${product.priceDisplay})`,
      paymentScreenshotUrl: '',
      advanceAmount: product.price,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error || 'Message send nahi ho paya, please dobara try karein.');
      return;
    }

    setSubmittedId(result.leadId || 'SENT');
    setFullName('');
    setWhatsapp('');
    setEmail('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1916]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-[#FAF8F5] border border-[#E5DDD2] rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Product Summary Banner */}
        <div className="p-5 sm:p-6 bg-[#F5F1EB] border-b border-[#E5DDD2] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={product.imageUrl}
              alt={product.title}
              referrerPolicy="no-referrer"
              className="w-16 h-12 rounded-lg object-cover border border-[#DED5C8] shrink-0"
            />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#5C1D24] uppercase">
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Purchase Website / App Asset</span>
              </div>
              <h3
                id="checkout-modal-title"
                className="font-editorial text-lg sm:text-xl font-bold text-[#1F1916] truncate"
              >
                {product.title}
              </h3>
              <p className="text-xs font-semibold text-[#5C1D24] tabular-nums">
                Price: {product.priceDisplay}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close purchase message box"
            className="w-9 h-9 rounded-full bg-[#FAF8F5] border border-[#DED5C8] text-[#1F1916] hover:bg-[#5C1D24] hover:text-[#FAF8F5] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message Box Form */}
        <div className="p-5 sm:p-6">
          {product.features && product.features.length > 0 && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#F5F1EB]/70 border border-[#E5DDD2]">
              <p className="text-[11px] font-semibold text-[#1F1916] uppercase tracking-wider mb-2">
                Included With This Purchase
              </p>
              <ul className="grid sm:grid-cols-2 gap-1.5">
                {product.features.map((feat, idx) => (
                  <li key={idx} className="flex items-center gap-1.5 text-xs text-[#6E625B]">
                    <Check className="w-3.5 h-3.5 text-[#5C1D24] shrink-0" />
                    <span className="truncate">{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {submittedId ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#166534]/15 text-[#166534] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-editorial text-2xl font-bold text-[#1F1916]">
                  Purchase Request Sent to Admin!
                </h4>
                <p className="mt-1.5 text-xs sm:text-sm text-[#6E625B] max-w-md mx-auto leading-relaxed">
                  Aapka purchase message Mandeep Chaudhary ke Admin Panel me pahunch gaya hai. Aapko jald hi WhatsApp aur Email par response milega.
                </p>
                <p className="mt-2 font-mono text-xs font-semibold text-[#5C1D24]">
                  Order Ref: {submittedId}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-[#5C1D24] hover:bg-[#451319] text-[#FAF8F5] text-xs font-semibold transition-colors cursor-pointer"
              >
                Close Window
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="buy-fullname"
                  className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                >
                  Your Full Name *
                </label>
                <input
                  id="buy-fullname"
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="buy-whatsapp"
                    className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                  >
                    Mobile Number (WhatsApp) *
                  </label>
                  <input
                    id="buy-whatsapp"
                    type="tel"
                    required
                    maxLength={40}
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15 tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="buy-email"
                    className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="buy-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="buy-message"
                  className="block text-xs font-semibold text-[#1F1916] mb-1.5"
                >
                  Message to Admin (Purchase Details) *
                </label>
                <textarea
                  id="buy-message"
                  rows={4}
                  required
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message to purchase this website/app..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DED5C8] text-sm text-[#1F1916] placeholder:text-[#9D9188] focus:outline-none focus:border-[#5C1D24] focus:ring-2 focus:ring-[#5C1D24]/15 resize-y"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-lg bg-[#991B1B]/10 border border-[#991B1B]/25 text-xs font-medium text-[#7F1D1D]"
                >
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-lg border border-[#D8CEC0] text-xs font-semibold text-[#1F1916] hover:bg-[#EFE9E0] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#5C1D24] hover:bg-[#451319] disabled:opacity-60 text-[#FAF8F5] text-xs font-semibold transition-colors cursor-pointer shadow-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending to Admin...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Purchase Request to Admin</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
