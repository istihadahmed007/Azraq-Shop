import React, { useRef, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import ProductCard from './common/ProductCard';

/**
 * AZRAQ Store — Featured Collection Carousel (Gadgets & IT Accessories)
 * Styled seamlessly with the Fabrid soft-lavender studio card system.
 */
export default function TrendingRightNowSection() {
  const navigate = useNavigate();
  const { products, t } = useShop();
  const scrollContainerRef = useRef(null);

  const collectionProducts = useMemo(() => {
    if (!products || products.length === 0) return [];

    const priorityIds = ['AZQ-0001', 'AZQ-0006', 'AZQ-0007', 'AZQ-0008'];
    const priorityProducts = [];
    const usedIds = new Set();

    for (const id of priorityIds) {
      const match = products.find((p) => p.id === id);
      if (match) {
        priorityProducts.push(match);
        usedIds.add(match.id);
      }
    }

    const otherGadgets = products.filter(
      (p) => p.category === 'Gadgets & IT Accessories' && !usedIds.has(p.id) && p.main_image
    );

    return [...priorityProducts, ...otherGadgets].slice(0, 16);
  }, [products]);

  const handleScroll = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === 'left' ? -320 : 320;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <section className="w-full select-none flex flex-col gap-6 relative">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#111114] leading-tight">
            {t('Gadgets & IT Accessories', 'গ্যাজেটস ও আইটি এক্সেসরিজ')}
          </h2>
          <p className="text-xs sm:text-[13px] text-zinc-500 mt-1">
            {t('Everyday charging, audio & smart essentials in stock.', 'দৈনন্দিন অডিও, চার্জিং ও স্মার্ট গ্যাজেট কালেকশন।')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/collection/gadgets-it-accessories')}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#111114] hover:text-[#7C3AED] transition-colors cursor-pointer group"
        >
          <span>{t('View More', 'আরও দেখুন')}</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Horizontal Carousel */}
      <div className="relative w-full">
        <button
          type="button"
          onClick={() => handleScroll('left')}
          className="hidden sm:flex absolute -left-3.5 top-[38%] -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white border border-[#ECE9F6] shadow-md text-[#111114] hover:bg-[#7C3AED] hover:text-white hover:border-[#7C3AED] items-center justify-center transition-colors cursor-pointer"
          title="Scroll Left"
          aria-label="Previous products"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={scrollContainerRef}
          className="flex items-stretch gap-5 overflow-x-auto no-scrollbar scroll-smooth py-1 px-0.5"
        >
          {collectionProducts.map((p, idx) => (
            <div key={p.id || idx} className="w-[230px] sm:w-[260px] lg:w-[290px] shrink-0">
              <ProductCard product={p} showCategory={false} priority={idx < 4} />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => handleScroll('right')}
          className="hidden sm:flex absolute -right-3.5 top-[38%] -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white border border-[#ECE9F6] shadow-md text-[#111114] hover:bg-[#7C3AED] hover:text-white hover:border-[#7C3AED] items-center justify-center transition-colors cursor-pointer"
          title="Scroll Right"
          aria-label="Next products"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
