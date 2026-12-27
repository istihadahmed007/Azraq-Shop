import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { CATEGORY_VISUALS, getCategoryStudioImage } from '../data/categoryVisuals';

/**
 * AZRAQ Store — Compact Single-Line Category Rail (All 17 Studio Category Cards)
 *
 * Displays all 17 active categories with their studio artwork in one clean,
 * compact horizontal scrollable row with smooth left/right navigation controls
 * so the landing page stays crisp, airy, and immediately scannable.
 */
export default function BrowseByCategoriesSection() {
  const { collections = [], products = [], navigateTo, t } = useShop();
  const [hoveredSlug, setHoveredSlug] = useState(null);
  const railRef = useRef(null);

  const categoryCards = useMemo(() => {
    const liveCountByName = new Map();
    for (const p of products) {
      if (!p) continue;
      const cat = p.category || p.primary_collection_name;
      if (cat) liveCountByName.set(cat, (liveCountByName.get(cat) || 0) + 1);
    }

    const featuredOrder = [
      'gadgets-it-accessories',
      'men-clothing',
      'health-beauty',
      'home-lifestyle',
      'kitchen-appliances',
      'jewelries-accessories',
      'sports-kids',
      'baby-mom'
    ];

    const activeCollections = collections.filter((col) => {
      const count = Math.max(
        liveCountByName.get(col.name) || 0,
        col.product_count ?? col.imported_product_count ?? 0
      );
      return count > 0;
    });

    activeCollections.sort((a, b) => {
      const idxA = featuredOrder.indexOf(a.slug);
      const idxB = featuredOrder.indexOf(b.slug);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      const countA = Math.max(liveCountByName.get(a.name) || 0, a.product_count ?? 0);
      const countB = Math.max(liveCountByName.get(b.name) || 0, b.product_count ?? 0);
      return countB - countA;
    });

    return activeCollections.map((col) => {
      const meta = CATEGORY_VISUALS[col.slug] || {};
      const count = Math.max(
        liveCountByName.get(col.name) || 0,
        col.product_count ?? col.imported_product_count ?? 0
      );
      return {
        id: col.id,
        slug: col.slug,
        titleEn: meta.titleEn || col.name,
        titleBn: meta.titleBn || col.name,
        image: getCategoryStudioImage(col),
        count,
        isDefaultHighlight: Boolean(meta.isDefaultHighlight)
      };
    });
  }, [collections, products]);

  const scrollRail = (direction) => {
    if (!railRef.current) return;
    const distance = direction === 'left' ? -460 : 460;
    railRef.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  return (
    <section id="shop-by-category" className="w-full select-none space-y-4">
      {/* Compact Header with Inline Scroll Controls & View All Link */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] text-[#111114] leading-tight truncate">
            {t('Shop by category', 'সকল ক্যাটাগরি')}
          </h2>
          <span className="hidden sm:inline-flex text-[11px] font-semibold text-[#7C3AED] bg-[#F6F4FE] px-2.5 py-0.5 rounded-full tabular-nums shrink-0">
            {categoryCards.length}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 mr-1">
            <button
              type="button"
              onClick={() => scrollRail('left')}
              aria-label="Scroll categories left"
              className="w-8 h-8 rounded-full bg-[#F6F4FE] hover:bg-[#7C3AED] text-[#111114] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail('right')}
              aria-label="Scroll categories right"
              className="w-8 h-8 rounded-full bg-[#F6F4FE] hover:bg-[#7C3AED] text-[#111114] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigateTo('collections')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#111114] hover:text-[#7C3AED] transition-colors cursor-pointer group"
          >
            <span>{t('View All', 'সব দেখুন')}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>

      {/* Single-Line Compact Horizontal Studio Cards Rail */}
      <div
        ref={railRef}
        className="flex items-stretch gap-3 overflow-x-auto no-scrollbar scroll-smooth snap-x py-1 px-0.5"
      >
        {categoryCards.map((cat, idx) => {
          const isHighlighted =
            hoveredSlug === cat.slug || (!hoveredSlug && cat.isDefaultHighlight);

          return (
            <button
              key={cat.slug}
              type="button"
              onMouseEnter={() => setHoveredSlug(cat.slug)}
              onMouseLeave={() => setHoveredSlug(null)}
              onClick={() => navigateTo('collection-detail', cat.slug)}
              title={`${t(cat.titleEn, cat.titleBn)} (${cat.count})`}
              className="group relative w-[118px] sm:w-[136px] lg:w-[146px] shrink-0 snap-start bg-[#F6F4FE] hover:bg-[#EFEBFB] rounded-[18px] p-2.5 sm:p-3 flex flex-col items-center justify-between text-center overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-8px_rgba(124,58,237,0.18)] border border-transparent hover:border-[#DDD6FE] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7C3AED]"
            >
              {/* Top Row: Compact Count & Tiny Arrow */}
              <div className="w-full flex items-center justify-between gap-1">
                <span className="px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-[#7C3AED] tabular-nums leading-none">
                  {cat.count}
                </span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                    isHighlighted
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-[#EDE9FE] text-[#111114] group-hover:bg-[#7C3AED] group-hover:text-white'
                  }`}
                >
                  <ArrowUpRight className="w-3 h-3" />
                </span>
              </div>

              {/* Compact Feathered Studio Artwork */}
              <div className="w-full flex items-center justify-center py-1.5">
                <img
                  src={cat.image}
                  alt={t(cat.titleEn, cat.titleBn)}
                  loading={idx < 9 ? 'eager' : 'lazy'}
                  style={{
                    WebkitMaskImage: 'radial-gradient(circle at center, black 60%, transparent 97%)',
                    maskImage: 'radial-gradient(circle at center, black 60%, transparent 97%)'
                  }}
                  className="w-16 h-16 sm:w-20 sm:h-20 object-contain brightness-[1.02] group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              {/* Crisp 1-Line Category Title */}
              <h3 className="w-full text-[11px] sm:text-xs font-bold text-[#111114] group-hover:text-[#7C3AED] transition-colors tracking-[-0.015em] line-clamp-1 pt-0.5">
                {t(cat.titleEn, cat.titleBn)}
              </h3>
            </button>
          );
        })}
      </div>
    </section>
  );
}
