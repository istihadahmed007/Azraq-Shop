import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { assetUrl } from '../utils/assetUrl';

/**
 * AZRAQ Store — Editorial Split Promotional Banner (Fabrid Bottom Showcase)
 *
 * - Left (7 cols): Full-bleed studio smartwatch visual (/images/editorial/promo-watch.jpg)
 * - Right (5 cols): Soft lavender-silk promo card (/images/editorial/promo-silk.jpg)
 *   featuring "Limited Time Only / Save up to 40% on select lifestyle essentials."
 */
export default function PromotionalBannersSection() {
  const navigate = useNavigate();
  const { setActiveCategory, t } = useShop();

  const handleExploreDeals = () => {
    setActiveCategory('Home & Lifestyle');
    const el = document.getElementById('all-products-catalog') || document.getElementById('popular-products');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="w-full select-none">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Visual Showcase Card (7 cols) */}
        <div
          onClick={() => navigate('/collection/gadgets-it-accessories')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate('/collection/gadgets-it-accessories')}
          className="group lg:col-span-7 relative rounded-[26px] overflow-hidden bg-[#ECEEF2] min-h-[260px] sm:min-h-[340px] cursor-pointer"
        >
          <img
            src={assetUrl('/images/editorial/promo-watch.jpg')}
            alt={t('Authentic Smart Tech & Accessories', 'আসল স্মার্ট টেক ও গ্যাজেট')}
            className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          <div className="absolute top-5 left-5 z-10">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-semibold text-[#111114] shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" />
              {t('Authentic Tech · Verified QC', '১০০% আসল টেক গ্যাজেট')}
            </span>
          </div>
        </div>

        {/* Right Soft Lavender-Silk Offer Card (5 cols) */}
        <div className="lg:col-span-5 relative rounded-[26px] overflow-hidden bg-[#F4F0FF] p-7 sm:p-9 lg:p-10 min-h-[260px] sm:min-h-[340px] flex flex-col justify-between">
          <img
            src={assetUrl('/images/editorial/promo-silk.jpg')}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-right-bottom pointer-events-none select-none"
            loading="lazy"
          />

          <div className="relative z-10 space-y-3 max-w-xs">
            <span className="inline-block text-xs font-semibold text-[#7C3AED]">
              {t('Limited Time Only', 'সীমিত সময়ের অফার')}
            </span>
            <h3 className="text-2xl sm:text-[30px] font-bold text-[#111114] tracking-[-0.035em] leading-[1.12]">
              {t(
                'Save 40% on select lifestyle essentials.',
                'বাছাইকৃত লাইফস্টাইল পণ্যে ৪০% পর্যন্ত ছাড়।'
              )}
            </h3>
            <p className="text-xs text-zinc-600 leading-relaxed pt-1">
              {t(
                'Free nationwide delivery on orders over ৳3,000 · Use code AZRAQ10 for 10% off.',
                '৳৩,০০০+ অর্ডারে সারাদেশে ফ্রি ডেলিভারি · AZRAQ10 কোডে ১০% ছাড়।'
              )}
            </p>
          </div>

          <div className="relative z-10 pt-6">
            <button
              type="button"
              onClick={handleExploreDeals}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111114] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors cursor-pointer shadow-sm"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              <span>{t('Explore Deals', 'অফার দেখুন')}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
