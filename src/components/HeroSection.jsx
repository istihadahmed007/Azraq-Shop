import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import ProductImage from './common/ProductImage';
import { generateProductSlug } from '../utils/productUtils';
import { assetUrl } from '../utils/assetUrl';

function isAvailableProduct(product) {
  return Boolean(
    product &&
    product.id &&
    product.main_image &&
    Number(product.price) > 0 &&
    product.in_stock !== false &&
    product.stock_out !== true &&
    product.stock !== 0 &&
    product.status !== 'out_of_stock'
  );
}

/**
 * Smooth concave fillet connector for bottom-right notched mini product card
 */
function BottomRightScoop({ className = '' }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path d="M24 24H0C13.255 24 24 13.255 24 0V24Z" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * AZRAQ Store — Editorial Hero Banner (Fabrid Reference Architecture)
 *
 * Features:
 * - Seamless rounded-[28px] showcase canvas docking cleanly beneath the top-left Header notch.
 * - Studio editorial hero visual (/images/editorial/hero-banner.jpg).
 * - Giant crisp white "azraq® Store" architectural wordmark anchored at bottom-left.
 * - Dynamic live catalog stat ("1,200+ Verified products") on the right.
 * - Signature bottom-right white-notched mini product card powered by real AZRAQ catalog inventory
 *   with instant Buy / Product Page action in BDT (৳).
 */
export default function HeroSection() {
  const navigate = useNavigate();
  const { products = [], syncStatus, addToCart, setIsCartOpen, t } = useShop();

  // Select a real flagship in-stock product for the signature bottom-right cutout card
  const spotlightProduct = useMemo(() => {
    const available = Array.isArray(products) ? products.filter(isAvailableProduct) : [];
    const preferredIds = ['AZQ-0006', 'AZQ-0484', 'AZQ-0101', 'AZQ-0001', 'AZQ-0008'];
    for (const id of preferredIds) {
      const hit = available.find((p) => String(p.id) === id);
      if (hit) return hit;
    }
    return available[0] || null;
  }, [products]);

  const totalCatalogCount = syncStatus?.totalUniqueProducts || products.length || 1206;

  const handleOpenSpotlight = () => {
    if (!spotlightProduct) return;
    navigate('/product/' + generateProductSlug(spotlightProduct), {
      state: { product: spotlightProduct }
    });
  };

  const handleQuickBuySpotlight = (e) => {
    e.stopPropagation();
    if (!spotlightProduct) return;
    addToCart(spotlightProduct, spotlightProduct.variants?.[0] || 'Standard', 1);
    setIsCartOpen(true);
  };

  // Concise friendly display title for the mini spotlight card
  const spotlightShortName = useMemo(() => {
    if (!spotlightProduct?.name) return t('Featured Everyday Tech', 'বিশেষ গ্যাজেট');
    const clean = spotlightProduct.name.split('–')[0].split('—')[0].trim();
    return clean.length > 34 ? clean.slice(0, 34).trim() + '…' : clean;
  }, [spotlightProduct, t]);

  return (
    <section
      aria-label="AZRAQ Store Hero"
      className="relative w-full lg:-mt-[62px] select-none"
    >
      {/* Main Rounded Showcase Container */}
      <div className="relative w-full rounded-[26px] sm:rounded-[30px] overflow-hidden bg-[#ECEAFD] min-h-[420px] sm:min-h-[500px] lg:min-h-[560px] flex flex-col justify-end">
        {/* Background Editorial Studio Photograph */}
        <img
          src={assetUrl('/images/editorial/hero-banner.jpg')}
          alt="AZRAQ Store Curated Everyday Tech & Lifestyle"
          className="absolute inset-0 w-full h-full object-cover object-center"
          loading="eager"
          fetchPriority="high"
        />

        {/* Subtle Atmospheric Contrast Scrim (preserves luminous top, gives crisp contrast for white display title) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#241E5E]/55 via-[#3B3385]/12 to-transparent pointer-events-none"
        />

        {/* Right-Middle Live Catalog Metric (Matching "70+ Trusted brands" placement) */}
        <div className="hidden sm:flex flex-col items-end text-right absolute right-6 lg:right-8 bottom-[236px] lg:bottom-[252px] z-10">
          <span className="text-3xl lg:text-4xl font-extrabold tracking-[-0.04em] text-[#111114] leading-none tabular-nums">
            {totalCatalogCount >= 1000 ? '1,200+' : `${totalCatalogCount}+`}
          </span>
          <span className="text-[11px] font-semibold text-[#27272A]/85 mt-1">
            {t('Verified products', 'যাচাইকৃত আসল পণ্য')}
          </span>
        </div>

        {/* Bottom-Left Giant White Display Wordmark ("azraq. Store") */}
        <div className="relative z-10 px-6 sm:px-9 lg:px-12 pb-7 sm:pb-9 lg:pb-11 pt-40 sm:pt-52 max-w-[78%] sm:max-w-[72%]">
          <h1 className="flex flex-wrap items-baseline gap-x-3 sm:gap-x-4 leading-none">
            <span className="inline-flex items-baseline text-[62px] sm:text-[98px] lg:text-[134px] xl:text-[148px] font-extrabold tracking-[-0.055em] text-white leading-[0.88] drop-shadow-[0_6px_28px_rgba(30,27,75,0.22)]">
              <span>azraq</span>
              <span className="inline-block w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 rounded-full bg-[#1463E3] ring-2 ring-white/80 ml-1" aria-hidden="true" />
            </span>
            <span className="text-2xl sm:text-4xl lg:text-[42px] font-medium tracking-[-0.03em] text-white/95 drop-shadow-[0_4px_16px_rgba(30,27,75,0.2)]">
              {t('Store', 'স্টোর')}
            </span>
          </h1>
        </div>

        {/* Signature Bottom-Right White-Notched Cutout Mini Product Card */}
        {spotlightProduct && (
          <div className="hidden sm:block absolute right-0 bottom-0 z-20 bg-white rounded-tl-[26px] pt-3 pl-3">
            {/* Concave white corner connectors */}
            <BottomRightScoop className="absolute bottom-0 -left-[24px]" />
            <BottomRightScoop className="absolute -top-[24px] right-0" />

            <div
              onClick={handleOpenSpotlight}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleOpenSpotlight()}
              className="group w-[156px] lg:w-[172px] rounded-[20px] bg-gradient-to-b from-[#A5A6FA] via-[#7A71F3] to-[#5741D9] p-3 text-center text-white shadow-[0_12px_28px_-8px_rgba(87,65,217,0.45)] cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 flex flex-col items-center justify-between gap-2.5"
              title={spotlightProduct.name}
            >
              {/* Clean Full-Bleed Spotlight Product Image */}
              <div className="relative w-full aspect-square max-w-[106px] rounded-2xl bg-white overflow-hidden shadow-sm shrink-0">
                <ProductImage
                  src={spotlightProduct.main_image}
                  alt={spotlightProduct.name}
                  fit="cover"
                  aspectRatio="auto"
                  priority
                  containerClassName="!absolute !inset-0 !w-full !h-full !rounded-none !border-0 !bg-transparent"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              {/* Concise Product Label */}
              <div className="text-[11px] font-semibold leading-tight text-white/95 line-clamp-2 min-h-[28px] px-0.5">
                {spotlightShortName}
              </div>

              {/* Crisp White Pill CTA ("• Buy ৳...") */}
              <button
                type="button"
                onClick={handleQuickBuySpotlight}
                className="w-full py-1.5 px-3 rounded-full bg-white hover:bg-[#111114] text-[#111114] hover:text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer tabular-nums"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                <span>
                  {t('Buy', 'কিনুন')} ৳{Number(spotlightProduct.price || 0).toLocaleString('en-US')}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Compact Spotlight Bar (sm:hidden) so mobile users also see the featured deal cleanly */}
      {spotlightProduct && (
        <div
          onClick={handleOpenSpotlight}
          className="sm:hidden mt-3 rounded-2xl bg-gradient-to-r from-[#7A71F3] to-[#5741D9] p-3.5 text-white flex items-center justify-between gap-3 cursor-pointer shadow-sm"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-white p-1 shrink-0 overflow-hidden">
              <ProductImage
                src={spotlightProduct.main_image}
                alt={spotlightProduct.name}
                fit="contain"
                aspectRatio="square"
                containerClassName="!border-0 !bg-transparent w-full h-full"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-white/80 font-semibold">
                {t('Featured Pick', 'বিশেষ পণ্য')}
              </div>
              <div className="text-xs font-bold truncate">{spotlightShortName}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleQuickBuySpotlight}
            className="shrink-0 px-3.5 py-2 rounded-full bg-white text-[#111114] text-[11px] font-bold inline-flex items-center gap-1.5 tabular-nums"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" />
            <span>৳{Number(spotlightProduct.price || 0).toLocaleString('en-US')}</span>
          </button>
        </div>
      )}
    </section>
  );
}
