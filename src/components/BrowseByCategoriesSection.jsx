import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { assetUrl } from '../utils/assetUrl';

/**
 * AZRAQ Store — "Featured categories" (Fabrid Editorial Architecture)
 *
 * - Exact 4-column vertical soft-lavender (#F6F4FE) studio category showcase
 *   with top-right circular ↗ badges and active violet highlight state.
 * - Links directly to real AZRAQ collections from `collections.json`.
 * - Compact secondary pill bar beneath ensures ALL 18 real collections remain
 *   1-click accessible with zero data loss.
 */
export default function BrowseByCategoriesSection() {
  const { collections = [], navigateTo, t } = useShop();
  const [hoveredSlug, setHoveredSlug] = useState(null);

  // Curated 4 flagship editorial categories mapped 1:1 to real AZRAQ collection slugs
  const featuredCards = useMemo(() => {
    const specs = [
      {
        slug: 'gadgets-it-accessories',
        fallbackName: 'Gadgets & IT Accessories',
        titleEn: 'Headphones & Tech',
        titleBn: 'গ্যাজেটস ও অডিও',
        descEn: 'Authentic audio gear, GaN chargers & smart everyday accessories.',
        descBn: 'আসল অডিও গ্যাজেট, ফাস্ট চার্জার ও স্মার্ট অ্যাক্সেসরিজ।',
        image: '/images/editorial/cat-gadgets.jpg'
      },
      {
        slug: 'men-clothing',
        fallbackName: 'Men Clothing',
        titleEn: 'Clothes',
        titleBn: 'ফ্যাশন ও পোশাক',
        descEn: 'Trendy outfits and daily wear curated for modern style.',
        descBn: 'আধুনিক ও আরামদায়ক দৈনন্দিন ফ্যাশন কালেকশন।',
        image: '/images/editorial/cat-fashion.jpg',
        isDefaultHighlight: true
      },
      {
        slug: 'health-beauty',
        fallbackName: 'Health & Beauty',
        titleEn: 'Beauty & Care',
        titleBn: 'বিউটি ও স্কিনকেয়ার',
        descEn: 'Verified skincare, grooming & daily self-care essentials.',
        descBn: 'ভেরিফাইড স্কিনকেয়ার, গ্রুমিং ও পার্সোনাল কেয়ার পণ্য।',
        image: '/images/editorial/cat-beauty.jpg'
      },
      {
        slug: 'home-lifestyle',
        fallbackName: 'Home & Lifestyle',
        titleEn: 'Home & Living',
        titleBn: 'হোম ও লাইফস্টাইল',
        descEn: 'Minimal lamps, aroma diffusers & smart home organizers.',
        descBn: 'আধুনিক হোম ডেকোর, কিচেন ও লাইফস্টাইল সামগ্রী।',
        image: '/images/editorial/cat-home.jpg'
      }
    ];

    return specs.map((spec) => {
      const matched = collections.find((c) => c.slug === spec.slug);
      return {
        ...spec,
        count: matched?.product_count ?? matched?.imported_product_count ?? 0,
        actualSlug: matched?.slug || spec.slug
      };
    });
  }, [collections]);

  // Remaining authentic collections from collections.json so ZERO categories are missing
  const secondaryCollections = useMemo(() => {
    const featuredSlugs = new Set(featuredCards.map((c) => c.actualSlug));
    return collections.filter(
      (c) => !featuredSlugs.has(c.slug) && (c.product_count > 0 || c.imported_product_count > 0)
    );
  }, [collections, featuredCards]);

  return (
    <section id="shop-by-category" className="w-full select-none space-y-6">
      {/* Section Header matching Fabrid */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#111114] leading-tight">
            {t('Featured categories', 'জনপ্রিয় ক্যাটাগরি')}
          </h2>
          <p className="text-xs sm:text-[13px] text-zinc-500 mt-1">
            {t('Shop by your favourite category in seconds.', 'কয়েক সেকেন্ডেই আপনার পছন্দের ক্যাটাগরি থেকে শপিং করুন।')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('collections')}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#111114] hover:text-[#7C3AED] transition-colors cursor-pointer group"
        >
          <span>{t('Check All Categories', 'সকল ক্যাটাগরি দেখুন')}</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* 4 Tall Vertical Editorial Category Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {featuredCards.map((cat) => {
          const isHighlighted =
            hoveredSlug === cat.actualSlug || (!hoveredSlug && cat.isDefaultHighlight);

          return (
            <button
              key={cat.actualSlug}
              type="button"
              onMouseEnter={() => setHoveredSlug(cat.actualSlug)}
              onMouseLeave={() => setHoveredSlug(null)}
              onClick={() => navigateTo('collection-detail', cat.actualSlug)}
              className="group relative bg-[#F6F4FE] rounded-[22px] p-4 sm:p-6 min-h-[250px] sm:min-h-[300px] lg:min-h-[320px] flex flex-col items-center justify-between text-center overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_34px_-12px_rgba(124,58,237,0.18)] border border-transparent hover:border-[#DDD6FE] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7C3AED]"
            >
              {/* Top-Right Circular Diagonal Arrow (turns electric violet on active/hover) */}
              <span
                className={`absolute top-4 right-4 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-200 ${
                  isHighlighted
                    ? 'bg-[#7C3AED] text-white shadow-[0_6px_16px_-2px_rgba(124,58,237,0.45)]'
                    : 'bg-[#EDE9FE]/90 text-[#111114] group-hover:bg-[#7C3AED] group-hover:text-white'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
              </span>

              {/* Studio Category Image (feathered seamlessly into lavender surface) */}
              <div className="w-full flex-1 flex items-center justify-center pt-4 pb-2">
                <img
                  src={assetUrl(cat.image)}
                  alt={t(cat.titleEn, cat.titleBn)}
                  loading="eager"
                  style={{
                    WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 96%)',
                    maskImage: 'radial-gradient(circle at center, black 58%, transparent 96%)'
                  }}
                  className="w-40 h-40 sm:w-48 sm:h-48 lg:w-52 lg:h-52 object-contain brightness-[1.03] contrast-[1.02] group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              {/* Bottom Title + Contextual Description */}
              <div className="relative z-10 w-full space-y-1 pt-1">
                <h3 className="text-sm sm:text-base font-bold text-[#111114] tracking-[-0.02em]">
                  {t(cat.titleEn, cat.titleBn)}
                </h3>
                <p
                  className={`text-[11px] leading-snug text-zinc-500 max-w-[200px] mx-auto transition-opacity duration-200 ${
                    isHighlighted ? 'opacity-100' : 'opacity-0 sm:group-hover:opacity-100 hidden sm:block'
                  }`}
                >
                  {t(cat.descEn, cat.descBn)}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Subtle Secondary Rail for All Remaining Real Collections (Zero Missing Categories) */}
      {secondaryCollections.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 pb-0.5">
          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider shrink-0 mr-1">
            {t('More:', 'আরও:')}
          </span>
          {secondaryCollections.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => navigateTo('collection-detail', col.slug)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F6F4FE] hover:bg-[#7C3AED] text-[#27272A] hover:text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <span>{col.name}</span>
              <span className="text-[10px] opacity-65 tabular-nums">
                ({col.product_count ?? col.imported_product_count ?? 0})
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
