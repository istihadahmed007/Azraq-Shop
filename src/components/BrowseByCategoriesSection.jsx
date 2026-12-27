import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { CATEGORY_VISUALS, getCategoryStudioImage } from '../data/categoryVisuals';

/**
 * AZRAQ Store — "Featured categories" (All 17 Studio Category Cards)
 *
 * Displays EVERY active category in `collections.json` as a cohesive,
 * studio-illustrated Fabrid card (#F6F4FE surface, circular ↗ arrow turning
 * electric violet on hover/active, seamlessly feathered studio artwork,
 * exact live product count, and direct link to /collection/:slug).
 */
export default function BrowseByCategoriesSection() {
  const { collections = [], products = [], navigateTo, t } = useShop();
  const [hoveredSlug, setHoveredSlug] = useState(null);

  // Build ordered studio cards for ALL active collections (top 4 featured first, then all others by product count)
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
        descEn: meta.descEn || col.description_en || 'Curated verified everyday products.',
        descBn: meta.descBn || col.description_bn || 'যাচাইকৃত আসল পণ্যের কালেকশন।',
        image: getCategoryStudioImage(col),
        count,
        isDefaultHighlight: Boolean(meta.isDefaultHighlight)
      };
    });
  }, [collections, products]);

  return (
    <section id="shop-by-category" className="w-full select-none space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#111114] leading-tight">
              {t('Shop by category', 'সকল ক্যাটাগরি')}
            </h2>
            <span className="text-[11px] font-semibold text-[#7C3AED] bg-[#F6F4FE] px-2.5 py-0.5 rounded-full tabular-nums">
              {categoryCards.length} {t('Departments', 'টি বিভাগ')}
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-zinc-500 mt-1">
            {t(
              'Explore every department — tap any card to browse its complete product catalog.',
              'যেকোনো ক্যাটাগরি কার্ডে ক্লিক করে সেই বিভাগের সম্পূর্ণ প্রোডাক্ট লিস্ট দেখুন।'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('collections')}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#111114] hover:text-[#7C3AED] transition-colors cursor-pointer group"
        >
          <span>{t('Check All Categories', 'সব কালেকশন ডিরেক্টরি')}</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Cohesive Studio Cards Grid for ALL Active Categories */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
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
              className="group relative bg-[#F6F4FE] rounded-[22px] p-4 sm:p-5 min-h-[220px] sm:min-h-[260px] flex flex-col items-center justify-between text-center overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_34px_-12px_rgba(124,58,237,0.18)] border border-transparent hover:border-[#DDD6FE] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7C3AED]"
            >
              {/* Top-Left Product Count Pill */}
              <span className="absolute top-3.5 left-3.5 z-10 px-2.5 py-0.5 rounded-full bg-white/85 text-[10px] font-bold text-[#7C3AED] tabular-nums shadow-2xs">
                {cat.count} {t('items', 'টি')}
              </span>

              {/* Top-Right Circular Diagonal Arrow (turns electric violet on active/hover) */}
              <span
                className={`absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                  isHighlighted
                    ? 'bg-[#7C3AED] text-white shadow-[0_6px_16px_-2px_rgba(124,58,237,0.45)]'
                    : 'bg-[#EDE9FE]/95 text-[#111114] group-hover:bg-[#7C3AED] group-hover:text-white'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
              </span>

              {/* Studio Category Artwork (seamlessly feathered into #F6F4FE surface) */}
              <div className="w-full flex-1 flex items-center justify-center pt-5 pb-1">
                <img
                  src={cat.image}
                  alt={t(cat.titleEn, cat.titleBn)}
                  loading={idx < 8 ? 'eager' : 'lazy'}
                  style={{
                    WebkitMaskImage: 'radial-gradient(circle at center, black 60%, transparent 97%)',
                    maskImage: 'radial-gradient(circle at center, black 60%, transparent 97%)'
                  }}
                  className="w-32 h-32 sm:w-40 sm:h-40 lg:w-44 lg:h-44 object-contain brightness-[1.02] group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              {/* Bottom Title + Contextual Description */}
              <div className="relative z-10 w-full space-y-1 pt-1">
                <h3 className="text-xs sm:text-[15px] font-bold text-[#111114] group-hover:text-[#7C3AED] transition-colors tracking-[-0.02em] line-clamp-1">
                  {t(cat.titleEn, cat.titleBn)}
                </h3>
                <p
                  className={`text-[11px] leading-snug text-zinc-500 max-w-[200px] mx-auto line-clamp-2 transition-opacity duration-200 ${
                    isHighlighted ? 'opacity-100' : 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100 hidden sm:block'
                  }`}
                >
                  {t(cat.descEn, cat.descBn)}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
