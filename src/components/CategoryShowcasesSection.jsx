import React, { useMemo, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import ProductCard from './common/ProductCard';

/**
 * Curated category showcase blueprint for the AZRAQ main landing page.
 * Displays rich, non-overlapping product segments for every major department,
 * with direct "View All [Category] ->" navigation to each full collection page.
 */
const CATEGORY_SEGMENTS = [
  {
    id: 'gadgets-showcase',
    slug: 'gadgets-it-accessories',
    categoryName: 'Gadgets & IT Accessories',
    eyebrowEn: 'TECH & AUDIO',
    eyebrowBn: 'টেক ও অডিও',
    titleEn: 'Gadgets & IT Accessories',
    titleBn: 'গ্যাজেটস ও আইটি এক্সেসরিজ',
    subtitleEn: 'GaN fast chargers, ANC earbuds, power banks, cables & everyday tech gear.',
    subtitleBn: 'ফাস্ট চার্জার, ইয়ারবাডস, পাওয়ার ব্যাংক এবং দৈনন্দিন স্মার্ট গ্যাজেট।',
    limit: 8
  },
  {
    id: 'beauty-showcase',
    slug: 'health-beauty',
    categoryName: 'Health & Beauty',
    eyebrowEn: 'SKINCARE & GROOMING',
    eyebrowBn: 'স্কিনকেয়ার ও গ্রুমিং',
    titleEn: 'Health & Beauty Essentials',
    titleBn: 'হেলথ ও বিউটি কালেকশন',
    subtitleEn: 'Authentic skincare, haircare, grooming tools & daily personal care favorites.',
    subtitleBn: 'আসল স্কিনকেয়ার, হেয়ারকেয়ার ও প্রতিদিনের গ্রুমিং পণ্য।',
    limit: 8
  },
  {
    id: 'home-showcase',
    slug: 'home-lifestyle',
    categoryName: 'Home & Lifestyle',
    eyebrowEn: 'MODERN LIVING',
    eyebrowBn: 'হোম ও লিভিং',
    titleEn: 'Home & Lifestyle',
    titleBn: 'হোম ও লাইফস্টাইল',
    subtitleEn: 'Smart organizers, insulated mugs, lighting, diffusers & everyday home upgrades.',
    subtitleBn: 'আধুনিক হোম ডেকোর, অর্গানাইজার, মগ এবং নিত্যপ্রয়োজনীয় সামগ্রী।',
    limit: 8
  },
  {
    id: 'kitchen-showcase',
    slug: 'kitchen-appliances',
    categoryName: 'Kitchen Appliances',
    eyebrowEn: 'SMART KITCHEN',
    eyebrowBn: 'স্মার্ট কিচেন',
    titleEn: 'Kitchen Appliances',
    titleBn: 'কিচেন অ্যাপ্লায়েন্স',
    subtitleEn: 'Multicookers, electric choppers, blenders & time-saving kitchen tools.',
    subtitleBn: 'মাল্টিকুকার, চপার, ব্লেন্ডার এবং আধুনিক রান্নাঘরের সরঞ্জাম।',
    limit: 4
  },
  {
    id: 'fashion-showcase',
    slug: 'men-clothing',
    categoryName: 'Men Clothing',
    eyebrowEn: 'APPAREL & STYLE',
    eyebrowBn: 'ফ্যাশন ও পোশাক',
    titleEn: 'Men Fashion & Everyday Wear',
    titleBn: 'মেনস ফ্যাশন ও পোশাক',
    subtitleEn: 'Punjabi combos, co-ord sets, drop-shoulder tees & seasonal wardrobe staples.',
    subtitleBn: 'পাঞ্জাবি কম্বো, কো-অর্ড সেট এবং আধুনিক ক্যাজুয়াল পোশাক।',
    limit: 4
  },
  {
    id: 'jewelry-showcase',
    slug: 'jewelries-accessories',
    categoryName: 'Jewelries & Accessories',
    eyebrowEn: 'TIMELESS ACCENTS',
    eyebrowBn: 'জুয়েলারি ও অ্যাক্সেসরিজ',
    titleEn: 'Jewelries & Accessories',
    titleBn: 'জুয়েলারি ও অ্যাক্সেসরিজ',
    subtitleEn: 'Minimalist jewelry, watches, giftable sets & everyday personal accents.',
    subtitleBn: 'আকর্ষণীয় জুয়েলারি, গিফট সেট এবং প্রতিদিনের অ্যাক্সেসরিজ।',
    limit: 4
  }
];

const FAMILY_DUAL_TABS = [
  {
    slug: 'sports-kids',
    categoryName: 'Sports & Kids',
    labelEn: 'Sports & Kids',
    labelBn: 'স্পোর্টস ও কিডস'
  },
  {
    slug: 'baby-mom',
    categoryName: 'Baby & Mom',
    labelEn: 'Baby & Mom',
    labelBn: 'বেবি ও মম'
  },
  {
    slug: 'couple-combo',
    categoryName: 'Couple Combo',
    labelEn: 'Couple Combo',
    labelBn: 'কাপল কম্বো'
  },
  {
    slug: 'gifts',
    categoryName: 'Gifts',
    labelEn: 'Gifts',
    labelBn: 'গিফটস'
  }
];

/**
 * AZRAQ Store — Category-Segmented Landing Page Showcases
 *
 * Displays abundant real products right on the main landing page,
 * cleanly organized into dedicated department showcases (4–8 products each).
 * Every segment provides a direct "View All (count) ->" action that opens
 * that category's full archive page (/collection/:slug).
 */
export default function CategoryShowcasesSection() {
  const navigate = useNavigate();
  const { products = [], collections = [], t } = useShop();
  const [familyTabSlug, setFamilyTabSlug] = useState('sports-kids');

  // Pre-group valid in-stock products cleanly by category
  const productsByCategory = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      if (!p || !p.id || !p.main_image || Number(p.price) <= 0) continue;
      const cat = p.category || p.primary_collection_name;
      if (!cat) continue;
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(p);
    }
    return map;
  }, [products]);

  const segmentsWithProducts = useMemo(() => {
    return CATEGORY_SEGMENTS.map((seg) => {
      const allInCat = productsByCategory.get(seg.categoryName) || [];
      const colMeta = collections.find((c) => c.slug === seg.slug || c.name === seg.categoryName);
      const totalCount = Math.max(allInCat.length, colMeta?.product_count ?? 0);
      return {
        ...seg,
        items: allInCat.slice(0, seg.limit),
        totalCount
      };
    }).filter((seg) => seg.items.length > 0);
  }, [productsByCategory, collections]);

  const activeFamilyTab = FAMILY_DUAL_TABS.find((tab) => tab.slug === familyTabSlug) || FAMILY_DUAL_TABS[0];
  const familyItems = useMemo(() => {
    const list = productsByCategory.get(activeFamilyTab.categoryName) || [];
    return list.slice(0, 4);
  }, [productsByCategory, activeFamilyTab]);

  const activeFamilyTotal = useMemo(() => {
    const list = productsByCategory.get(activeFamilyTab.categoryName) || [];
    const colMeta = collections.find((c) => c.slug === activeFamilyTab.slug);
    return Math.max(list.length, colMeta?.product_count ?? 0);
  }, [productsByCategory, collections, activeFamilyTab]);

  if (segmentsWithProducts.length === 0) return null;

  return (
    <div id="category-showcases" className="w-full flex flex-col gap-12 sm:gap-16 select-none">
      {/* Sticky Quick Department Jump Bar */}
      <div className="rounded-[22px] bg-[#F6F4FE] border border-[#ECE9F6] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 shrink-0 px-1">
          <Sparkles className="w-4 h-4 text-[#7C3AED]" />
          <span className="text-xs font-bold text-[#111114] tracking-tight">
            {t('Explore by Department', 'বিভাগ অনুযায়ী পণ্য দেখুন')}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
          {segmentsWithProducts.map((seg) => {
            const shortEn = seg.titleEn
              .replace(' & IT Accessories', '')
              .replace(' Essentials', '')
              .replace(' Appliances', '')
              .replace(' & Everyday Wear', '')
              .replace(' & Accessories', '');
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => document.getElementById(seg.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-[#7C3AED] text-[#111114] hover:text-white border border-[#ECE9F6] hover:border-[#7C3AED] text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>{t(shortEn, seg.titleBn)}</span>
                <span className="text-[10px] opacity-65 tabular-nums">({seg.totalCount})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated Segmented Category Grids */}
      {segmentsWithProducts.map((seg, segIdx) => (
        <section
          key={seg.id}
          id={seg.id}
          className="w-full space-y-5 sm:space-y-6 scroll-mt-24"
        >
          {/* Segment Header with Count Badge & Direct "View All" Link */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-[#F1EEF9]">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7C3AED]">
                  {t(seg.eyebrowEn, seg.eyebrowBn)}
                </span>
                <span className="text-[11px] font-semibold text-[#7C3AED] bg-[#F6F4FE] px-2.5 py-0.5 rounded-full tabular-nums">
                  {seg.totalCount} {t('Products', 'টি পণ্য')}
                </span>
              </div>
              <h2 className="text-xl sm:text-[26px] font-bold tracking-[-0.03em] text-[#111114] leading-tight">
                {t(seg.titleEn, seg.titleBn)}
              </h2>
              <p className="text-xs sm:text-[13px] text-zinc-500 max-w-xl">
                {t(seg.subtitleEn, seg.subtitleBn)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/collection/${seg.slug}`)}
              className="self-start sm:self-auto shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F6F4FE] hover:bg-[#7C3AED] text-[#111114] hover:text-white text-xs font-semibold transition-colors cursor-pointer group"
            >
              <span>
                {t(`View All (${seg.totalCount})`, `সবগুলো দেখুন (${seg.totalCount})`)}
              </span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* 4-Column Full-Bleed Product Card Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
            {seg.items.map((product, idx) => (
              <ProductCard
                key={product.id}
                product={product}
                showCategory={false}
                priority={segIdx === 0 && idx < 4}
                isNewBadge={idx === 0}
              />
            ))}
          </div>
        </section>
      ))}

      {/* Specialty Tabbed Segment: Sports & Kids / Baby & Mom / Couple Combo / Gifts */}
      {familyItems.length > 0 && (
        <section id="specialty-showcase" className="w-full space-y-5 sm:space-y-6 scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3 border-b border-[#F1EEF9]">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7C3AED] block">
                {t('FAMILY, SPORTS & GIFTS', 'ফ্যামিলি, স্পোর্টস ও গিফটস')}
              </span>
              <h2 className="text-xl sm:text-[26px] font-bold tracking-[-0.03em] text-[#111114] leading-tight">
                {t('More Curated Collections', 'আরও বাছাইকৃত কালেকশন')}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {FAMILY_DUAL_TABS.map((tab) => {
                const active = tab.slug === familyTabSlug;
                return (
                  <button
                    key={tab.slug}
                    type="button"
                    onClick={() => setFamilyTabSlug(tab.slug)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-[#F6F4FE] hover:bg-[#EDE9FE] text-[#27272A]'
                    }`}
                  >
                    {t(tab.labelEn, tab.labelBn)}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => navigate(`/collection/${activeFamilyTab.slug}`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111114] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>{t(`View All (${activeFamilyTotal})`, `সব দেখুন (${activeFamilyTotal})`)}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
            {familyItems.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                showCategory={false}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
