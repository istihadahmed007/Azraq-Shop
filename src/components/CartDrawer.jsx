import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X, Trash2, ArrowRight, ShoppingBag, Tag, CheckCircle2,
  Truck, Minus, Plus, Sparkles, ShieldCheck
} from 'lucide-react';
import { useShop } from '../context/ShopContext';
import ProductImage from './common/ProductImage';
import { AzraqBrandSymbol } from './AzraqLogo';
import { PaymentTrustStrip } from './common/PaymentBrandLogos';
import { generateProductSlug } from '../utils/productUtils';
import { formatBdtAmount } from '../services/paymentService';

/**
 * AZRAQ Shop — Editorial Studio Shopping Bag Drawer
 * Balanced 3-zone layout with crisp alignment, full-bleed product cards,
 * free-delivery progress, collapsible promo code, and direct checkout dock.
 */
export default function CartDrawer() {
  const navigate = useNavigate();
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartSubtotal,
    isFreeDelivery,
    deliveryArea,
    setDeliveryArea,
    deliveryFee,
    appliedPromo,
    applyPromoCode,
    removePromoCode,
    cartTotal,
    totalCartItems,
    setIsCheckoutOpen,
    t
  } = useShop();

  const [promoInput, setPromoInput] = useState('');
  const [showPromoBox, setShowPromoBox] = useState(false);

  // Dismiss on Escape key
  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const freeDeliveryThreshold = 3000;
  const remainingForFreeDelivery = Math.max(0, freeDeliveryThreshold - cartSubtotal);
  const freeDeliveryProgress = Math.min(100, (cartSubtotal / freeDeliveryThreshold) * 100);

  const handleApplyPromo = (e) => {
    e.preventDefault();
    if (promoInput.trim()) {
      const ok = applyPromoCode(promoInput);
      if (ok) {
        setPromoInput('');
        setShowPromoBox(false);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end azraq-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shopping-bag-title"
    >
      {/* Dimmed Backdrop (Light Dismiss) */}
      <div
        className="fixed inset-0 bg-[#111114]/45 backdrop-blur-[3px] animate-in fade-in duration-200"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />

      {/* Drawer Sheet — Full width on mobile, crisp 440px panel on tablet/desktop */}
      <aside
        className="relative z-10 w-full sm:w-[440px] max-w-full h-[100dvh] bg-white border-l border-[#ECE9F6] shadow-2xl flex flex-col azraq-overlay-surface animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. HEADER */}
        <header className="shrink-0 px-5 py-4 bg-white border-b border-[#F1EEF9] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AzraqBrandSymbol size="xs" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="shopping-bag-title"
                  className="text-[15px] sm:text-base font-extrabold text-[#111114] tracking-[-0.02em] truncate"
                >
                  {t("Shopping Bag", "শপিং ব্যাগ")}
                </h2>
                <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full bg-[#7C3AED] text-white text-[11px] font-bold tabular-nums">
                  {totalCartItems}
                </span>
              </div>
              <p className="text-[11px] text-[#71717A] leading-tight mt-0.5">
                {cart.length === 0
                  ? t("Ready for your picks", "আপনার পছন্দের পণ্য যোগ করুন")
                  : t("Verified stock · Fast Bangladesh delivery", "ভেরিফাইড স্টক · দ্রুত ডেলিভারি")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {cart.length > 1 && (
              <button
                type="button"
                onClick={clearCart}
                className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold text-[#71717A] hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                {t("Clear", "মুছুন")}
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              aria-label={t("Close shopping bag", "শপিং ব্যাগ বন্ধ করুন")}
              className="w-9 h-9 rounded-full bg-[#F6F4FE] hover:bg-[#EAE5FC] text-[#52525B] hover:text-[#111114] flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 2. FREE DELIVERY METER */}
        {cart.length > 0 && (
          <div className="shrink-0 px-5 py-3 bg-[#F6F4FE]/80 border-b border-[#ECE9F6]">
            <div className="flex items-center justify-between gap-2 text-xs mb-2">
              <div className="flex items-center gap-1.5 font-semibold text-[#111114] min-w-0">
                {isFreeDelivery ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700 truncate">
                      {t("FREE Nationwide Delivery unlocked!", "ফ্রি ডেলিভারি আনলক হয়েছে!")}
                    </span>
                  </>
                ) : (
                  <>
                    <Truck className="w-4 h-4 text-[#7C3AED] shrink-0" />
                    <span className="truncate">
                      {t("Add", "আরও")}{' '}
                      <strong className="text-[#7C3AED] tabular-nums">
                        ৳{remainingForFreeDelivery.toLocaleString()}
                      </strong>{' '}
                      {t("for FREE delivery", "যোগ করলে ফ্রি ডেলিভারি")}
                    </span>
                  </>
                )}
              </div>
              <span className="text-[11px] font-bold text-[#6D28D9] tabular-nums shrink-0">
                {Math.round(freeDeliveryProgress)}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#E5DFF9] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isFreeDelivery ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA]'
                }`}
                style={{ width: `${freeDeliveryProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* 3. SCROLLABLE ITEMS + DELIVERY & PROMO OPTIONS */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-16 h-16 rounded-[22px] bg-[#F6F4FE] border border-[#E7E2FA] flex items-center justify-center text-[#7C3AED] mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="text-base font-extrabold text-[#111114] tracking-tight">
                {t("Your shopping bag is empty", "আপনার শপিং ব্যাগটি খালি")}
              </h3>
              <p className="text-xs text-[#71717A] max-w-[260px] mt-1.5 leading-relaxed">
                {t(
                  "Add curated gadgets, fashion, or everyday essentials to unlock express checkout & free delivery over ৳3,000.",
                  "পছন্দের গ্যাজেট, ফ্যাশন বা নিত্যপ্রয়োজনীয় পণ্য যোগ করুন — ৳৩,০০০+ অর্ডারে ফ্রি ডেলিভারি!"
                )}
              </p>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="mt-5 px-6 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-[#7C3AED]/20 transition-all inline-flex items-center gap-2"
              >
                <span>{t("Explore Products", "প্রোডাক্ট দেখুন")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <>
              {/* Product Cards List */}
              <ul className="space-y-3" aria-label={t("Items in shopping bag", "ব্যাগের পণ্যসমূহ")}>
                {cart.map((item, idx) => {
                  const unitPrice = Number(item.product?.price || 0);
                  const lineTotal = unitPrice * (item.quantity || 1);
                  const displayName = item.product?.name || 'AZRAQ Item';

                  return (
                    <li
                      key={`${item.product.id}-${item.variant}-${idx}`}
                      className="group flex items-stretch gap-3.5 p-3 rounded-2xl bg-white border border-[#ECE9F6] hover:border-[#D6CDF5] shadow-[0_2px_10px_rgba(17,17,20,0.03)] transition-all"
                    >
                      {/* Full-bleed 1:1 Studio Thumbnail */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsCartOpen(false);
                          if (item.product) {
                            navigate(`/product/${generateProductSlug(item.product)}`);
                          }
                        }}
                        className="w-[84px] h-[84px] rounded-xl bg-[#F6F4FE] overflow-hidden shrink-0 border border-[#F1EEF9] focus:outline-none"
                        aria-label={displayName}
                      >
                        <ProductImage
                          src={item.product.main_image}
                          alt={displayName}
                          fit="cover"
                          aspectRatio="square"
                        />
                      </button>

                      {/* Perfectly Aligned Details Column */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                        {/* Top: Title + Remove Button */}
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCartOpen(false);
                              if (item.product) {
                                navigate(`/product/${generateProductSlug(item.product)}`);
                              }
                            }}
                            className="text-left text-[13px] font-bold text-[#111114] leading-snug line-clamp-2 hover:text-[#7C3AED] transition-colors"
                          >
                            {displayName}
                          </button>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product.id, item.variant)}
                            className="w-7 h-7 rounded-full text-[#A1A1AA] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors shrink-0 -mt-0.5 -mr-1"
                            title={t("Remove item", "পণ্যটি সরান")}
                            aria-label={`${t("Remove", "সরান")} ${displayName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Middle: Variant Pill + Unit Price */}
                        <div className="flex items-center flex-wrap gap-1.5 mt-1">
                          {item.variant && item.variant !== 'Default' && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#F6F4FE] border border-[#EAE5FC] text-[10px] font-semibold text-[#6D28D9]">
                              {item.variant}
                            </span>
                          )}
                          <span className="text-[11px] text-[#71717A] tabular-nums">
                            ৳{unitPrice.toLocaleString()} {item.quantity > 1 ? `× ${item.quantity}` : ''}
                          </span>
                        </div>

                        {/* Bottom: Tactile Pill Stepper + Bold Line Total */}
                        <div className="flex items-center justify-between gap-2 pt-2 mt-auto">
                          <div className="inline-flex items-center rounded-full bg-[#F6F4FE] border border-[#E7E2FA] p-0.5">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.product.id, item.variant, item.quantity - 1)}
                              className="w-7 h-7 rounded-full bg-white hover:bg-[#111114] hover:text-white text-[#111114] flex items-center justify-center transition-colors shadow-2xs"
                              aria-label={t("Decrease quantity", "পরিমাণ কমান")}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="min-w-[28px] text-center text-xs font-extrabold text-[#111114] tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.product.id, item.variant, item.quantity + 1)}
                              className="w-7 h-7 rounded-full bg-white hover:bg-[#7C3AED] hover:text-white text-[#111114] flex items-center justify-center transition-colors shadow-2xs"
                              aria-label={t("Increase quantity", "পরিমাণ বাড়ান")}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-[15px] font-extrabold text-[#111114] tabular-nums tracking-tight">
                            ৳{lineTotal.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Delivery Zone Selector (Clean Aligned Cards) */}
              <div className="p-3.5 rounded-2xl bg-[#FAFAFD] border border-[#ECE9F6] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#52525B]">
                    {t("Delivery Zone", "ডেলিভারি এলাকা")}
                  </span>
                  <span className="text-[11px] font-semibold text-[#71717A]">
                    {deliveryArea === 'inside'
                      ? t("24–48 hrs", "২৪–৪৮ ঘণ্টা")
                      : t("2–4 days", "২–৪ দিন")}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("Delivery Area", "ডেলিভারি এলাকা")}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={deliveryArea === 'inside'}
                    onClick={() => setDeliveryArea('inside')}
                    className={`py-2.5 px-3 rounded-xl border text-left transition-all flex items-center justify-between gap-1 ${
                      deliveryArea === 'inside'
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED] shadow-xs'
                        : 'bg-white text-[#27272A] border-[#E7E5F0] hover:border-[#C4B5FD]'
                    }`}
                  >
                    <span className="text-xs font-bold leading-none">{t("Inside Dhaka", "ঢাকার ভেতরে")}</span>
                    <span className={`text-[11px] font-extrabold tabular-nums ${deliveryArea === 'inside' ? 'text-white/95' : 'text-[#7C3AED]'}`}>
                      {isFreeDelivery ? t("FREE", "ফ্রি") : '৳80'}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={deliveryArea === 'outside'}
                    onClick={() => setDeliveryArea('outside')}
                    className={`py-2.5 px-3 rounded-xl border text-left transition-all flex items-center justify-between gap-1 ${
                      deliveryArea === 'outside'
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED] shadow-xs'
                        : 'bg-white text-[#27272A] border-[#E7E5F0] hover:border-[#C4B5FD]'
                    }`}
                  >
                    <span className="text-xs font-bold leading-none">{t("Outside Dhaka", "ঢাকার বাইরে")}</span>
                    <span className={`text-[11px] font-extrabold tabular-nums ${deliveryArea === 'outside' ? 'text-white/95' : 'text-[#7C3AED]'}`}>
                      {isFreeDelivery ? t("FREE", "ফ্রি") : '৳150'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Compact Promo Code Card */}
              <div className="p-3.5 rounded-2xl bg-[#FAFAFD] border border-[#ECE9F6]">
                {appliedPromo ? (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Tag className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-emerald-800 truncate">
                          {appliedPromo.code} {t("Applied", "চালু হয়েছে")}
                        </p>
                        <p className="text-[11px] text-emerald-600 font-semibold tabular-nums">
                          {t("You saved", "সাশ্রয়")} ৳{appliedPromo.discount.toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {removePromoCode && (
                      <button
                        type="button"
                        onClick={removePromoCode}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold text-[#71717A] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        {t("Remove", "সরান")}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPromoBox(v => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111114] hover:text-[#7C3AED] transition-colors"
                      >
                        <Tag className="w-3.5 h-3.5 text-[#7C3AED]" />
                        <span>{t("Have a promo code?", "প্রমো কোড আছে?")}</span>
                      </button>

                      {/* 1-Click Promo Chip */}
                      <button
                        type="button"
                        onClick={() => applyPromoCode('AZRAQNEW')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F6F4FE] hover:bg-[#EAE5FC] border border-[#DDD6FE] text-[10px] font-extrabold text-[#6D28D9] transition-colors"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>AZRAQNEW (-৳200)</span>
                      </button>
                    </div>

                    {showPromoBox && (
                      <form onSubmit={handleApplyPromo} className="flex gap-2">
                        <input
                          type="text"
                          name="promoCode"
                          autoCorrect="off"
                          autoCapitalize="characters"
                          spellCheck={false}
                          placeholder={t("Enter code (e.g. AZRAQNEW)", "কোড লিখুন (যেমন AZRAQNEW)")}
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#E4E4EA] text-xs text-[#111114] uppercase font-mono placeholder:normal-case placeholder:font-sans focus:border-[#7C3AED] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#111114] hover:bg-[#27272A] text-white text-xs font-bold transition-colors shrink-0"
                        >
                          {t("Apply", "প্রয়োগ")}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* 4. SLEEK COMPACT CHECKOUT DOCK (STICKY BOTTOM) */}
        {cart.length > 0 && (
          <footer className="shrink-0 px-5 pt-3.5 pb-4 bg-white border-t border-[#ECE9F6] shadow-[0_-8px_24px_rgba(17,17,20,0.04)] space-y-3">
            {/* Compact Breakdown */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-[#52525B]">
                <span>{t("Subtotal", "সাবটোটাল")} ({totalCartItems} {t(totalCartItems === 1 ? 'item' : 'items', 'টি পণ্য')})</span>
                <span className="font-semibold text-[#111114] tabular-nums">৳{cartSubtotal.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between text-[#52525B]">
                <span>{t("Delivery", "ডেলিভারি")} ({deliveryArea === 'inside' ? t("Dhaka", "ঢাকা") : t("Outside", "বাইরে")})</span>
                <span className="font-semibold tabular-nums">
                  {deliveryFee === 0 ? (
                    <span className="text-emerald-600 font-extrabold">{t("FREE", "ফ্রি")}</span>
                  ) : (
                    <span className="text-[#111114]">৳{deliveryFee}</span>
                  )}
                </span>
              </div>
              {appliedPromo && (
                <div className="flex items-center justify-between text-emerald-600 font-semibold">
                  <span>{t("Promo", "ডিসকাউন্ট")} ({appliedPromo.code})</span>
                  <span className="tabular-nums">-৳{appliedPromo.discount.toLocaleString()}</span>
                </div>
              )}
              <div className="pt-2 mt-1 border-t border-[#F1EEF9] flex items-baseline justify-between">
                <span className="text-sm font-extrabold text-[#111114]">{t("Total Payable", "সর্বমোট প্রদেয়")}</span>
                <span className="text-lg font-extrabold text-[#7C3AED] tabular-nums tracking-tight">
                  {formatBdtAmount(cartTotal)}
                </span>
              </div>
            </div>

            {/* Primary Checkout Pill CTA */}
            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                setIsCheckoutOpen(true);
              }}
              className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] active:scale-[0.99] text-white font-bold text-sm shadow-lg shadow-[#7C3AED]/25 transition-all flex items-center justify-between cursor-pointer"
            >
              <span>{t("Proceed to Checkout", "চেকআউট করুন")}</span>
              <span className="inline-flex items-center gap-2 font-extrabold tabular-nums">
                <span>{formatBdtAmount(cartTotal)}</span>
                <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </span>
            </button>

            {/* Authentic Payment Brand Trust Strip */}
            <div className="pt-0.5 space-y-1.5">
              <PaymentTrustStrip compact />
              <p className="text-[10px] text-center text-[#71717A] flex items-center justify-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>{t("Direct Paymently Auto-Fill & Cash on Delivery", "ডাইরেক্ট পেমেন্টলি ও ক্যাশ অন ডেলিভারি সুবিধা")}</span>
              </p>
            </div>
          </footer>
        )}
      </aside>
    </div>
  );
}
