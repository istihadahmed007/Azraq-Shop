import React, { useState, useEffect, useMemo } from 'react';
import { Search, ArrowUpDown, RefreshCw, X, Star, ArrowRight } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import ProductCard from './common/ProductCard';
import { useNavigate } from 'react-router-dom';
import { assetUrl } from '../utils/assetUrl';

const HOT_PICK_TABS = [
  {
    key: 'home',
    labelEn: 'Home & Lifestyle',
    labelBn: 'হোম ও লাইফস্টাইল',
    categories: ['Home & Lifestyle', 'Kitchen Appliances'],
    slug: 'home-lifestyle',
    ctaTitleEn: 'Explore 200+ more home picks',
    ctaTitleBn: '২০০+ হোম ও কিচেন পণ্য দেখুন'
  },
  {
    key: 'gadgets',
    labelEn: 'Gadgets & Tech',
    labelBn: 'গ্যাজেটস ও টেক',
    categories: ['Gadgets & IT Accessories', 'Consumer Electronics'],
    slug: 'gadgets-it-accessories',
    ctaTitleEn: 'Explore 280+ more tech picks',
    ctaTitleBn: '২৮০+ গ্যাজেট ও টেক পণ্য দেখুন'
  },
  {
    key: 'beauty',
    labelEn: 'Health & Beauty',
    labelBn: 'হেলথ ও বিউটি',
    categories: ['Health & Beauty', 'Personal Wellness', 'Soap & Fragrance'],
    slug: 'health-beauty',
    ctaTitleEn: 'Explore 330+ beauty picks',
    ctaTitleBn: '৩৩০+ হেলথ ও বিউটি পণ্য দেখুন'
  },
  {
    key: 'clothing',
    labelEn: 'Clothing',
    labelBn: 'পোশাক ও ফ্যাশন',
    categories: ['Men Clothing', 'Winter Collection', 'Drop Shoulder T-Shirt', 'Couple Combo'],
    slug: 'men-clothing',
    ctaTitleEn: 'Explore 100+ more style picks',
    ctaTitleBn: '১০০+ ফ্যাশন ও পোশাক দেখুন'
  }
];

/**
 * AZRAQ Store — "Hot picks for you" + Always-Ready Full Catalog Directory
 *
 * Supports optional `section` prop ('hot-picks' | 'catalog' | 'both') so App.jsx can
 * position the Split Promo Banner & Category Showcases cleanly between Hot Picks and
 * the Complete 1,206-Product Filterable Explorer without breaking any state persistence.
 */
export default function ProductGrid({ section = 'both' }) {
  const navigate = useNavigate();
  const {
    products = [],
    collections = [],
    setSelectedProduct,
    addToCart,
    favorites,
    toggleFavorite,
    activeCategory,
    setActiveCategory,
    searchQuery,
    setSearchQuery,
    syncStatus,
    syncWithEasyDrop,
    t
  } = useShop();

  const [hotTab, setHotTab] = useState('home');

  const [sortBy, setSortBy] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('azraq_storefront_grid_state');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.sortBy) return parsed.sortBy;
        }
      } catch (e) {}
    }
    return 'featured';
  });

  const [inStockOnly, setInStockOnly] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('azraq_storefront_grid_state');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.inStockOnly === 'boolean') return parsed.inStockOnly;
        }
      } catch (e) {}
    }
    return false;
  });

  const [visibleCount, setVisibleCount] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('azraq_storefront_grid_state');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.visibleCount === 'number' && parsed.visibleCount >= 16) return parsed.visibleCount;
        }
      } catch (e) {}
    }
    return 16;
  });

  // Always show the full interactive catalog directory by default on the landing page
  const [isCatalogExpanded, setIsCatalogExpanded] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('azraq_storefront_grid_state');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.isCatalogExpanded === 'boolean') return parsed.isCatalogExpanded;
        }
      } catch (e) {}
    }
    return true;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(
          'azraq_storefront_grid_state',
          JSON.stringify({ sortBy, inStockOnly, visibleCount, isCatalogExpanded })
        );
      } catch (e) {}
    }
  }, [sortBy, inStockOnly, visibleCount, isCatalogExpanded]);

  const shouldShowFullCatalog =
    isCatalogExpanded || searchQuery.trim().length > 0 || (activeCategory && activeCategory !== 'All');

  const activeTabConfig = HOT_PICK_TABS.find((tab) => tab.key === hotTab) || HOT_PICK_TABS[0];

  // Curate 3 real in-stock products for the active "Hot picks for you" tab
  const hotPickProducts = useMemo(() => {
    if (!products || products.length === 0) return [];
    const valid = products.filter(
      (p) => p && p.main_image && Number(p.price) > 0 && p.stock !== 0 && p.status !== 'out_of_stock'
    );
    const matching = valid.filter(
      (p) =>
        activeTabConfig.categories.includes(p.category) ||
        activeTabConfig.categories.includes(p.primary_collection_name)
    );
    const selected = [];
    const used = new Set();

    for (const p of matching) {
      if (selected.length >= 3) break;
      if (!used.has(p.id)) {
        selected.push(p);
        used.add(p.id);
      }
    }
    for (const p of valid) {
      if (selected.length >= 3) break;
      if (!used.has(p.id)) {
        selected.push(p);
        used.add(p.id);
      }
    }
    return selected;
  }, [products, activeTabConfig]);

  // All authentic categories sorted by product count
  const categories = useMemo(() => {
    if (!products || products.length === 0) return ['All'];
    const countMap = new Map();
    products.forEach((p) => {
      if (p.category) countMap.set(p.category, (countMap.get(p.category) || 0) + 1);
    });
    const sorted = Array.from(countMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
    return ['All', ...sorted];
  }, [products]);

  const filteredAndSortedProducts = useMemo(() => {
    if (!products) return [];

    let result = products.filter((p) => {
      if (!p.main_image || p.price <= 0) return false;
      if (inStockOnly && (p.stock === 0 || p.status === 'out_of_stock')) return false;

      if (activeCategory && activeCategory !== 'All') {
        const cat = p.category || p.primary_collection_name;
        if (cat !== activeCategory) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = p.name?.toLowerCase().includes(q);
        const catMatch = p.category?.toLowerCase().includes(q);
        const idMatch = p.id?.toLowerCase().includes(q);
        if (!nameMatch && !catMatch && !idMatch) return false;
      }

      return true;
    });

    switch (sortBy) {
      case 'price-low':
        result.sort((a, b) => (a.price || 0) - (b.price || 0));
        break;
      case 'price-high':
        result.sort((a, b) => (b.price || 0) - (a.price || 0));
        break;
      case 'rating':
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'featured':
      default:
        result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
        break;
    }

    return result;
  }, [products, activeCategory, searchQuery, sortBy, inStockOnly]);

  const displayedProducts = filteredAndSortedProducts.slice(0, visibleCount);
  const activeCollectionSlug = useMemo(() => {
    if (!activeCategory || activeCategory === 'All') return null;
    return collections.find((c) => c.name === activeCategory)?.slug || null;
  }, [activeCategory, collections]);

  const showHotPicks = section === 'both' || section === 'hot-picks';
  const showCatalog = section === 'catalog' || (section === 'both' && shouldShowFullCatalog);

  return (
    <section
      id={section === 'catalog' ? 'all-products' : 'popular-products'}
      className="w-full select-none flex flex-col gap-10"
    >
      {/* 1. HOT PICKS FOR YOU (Exact Fabrid 3 Products + 1 Editorial Collection Card) */}
      {showHotPicks && (
        <div className="w-full space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#111114] leading-tight">
                {t('Hot picks for you', 'আপনার জন্য সেরা পছন্দ')}
              </h2>
              <p className="text-xs sm:text-[13px] text-zinc-500 mt-1">
                {t('Loved by thousands of shoppers across Bangladesh', 'সারাদেশের হাজারো গ্রাহকের পছন্দের শীর্ষে')}
              </p>
            </div>

            {/* Underline Category Switcher Tabs */}
            <div className="flex items-center gap-5 sm:gap-6 overflow-x-auto no-scrollbar border-b border-zinc-100 md:border-b-0 pb-1 md:pb-0">
              {HOT_PICK_TABS.map((tab) => {
                const isActive = hotTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setHotTab(tab.key)}
                    className={`relative pb-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive ? 'text-[#7C3AED]' : 'text-zinc-600 hover:text-[#111114]'
                    }`}
                  >
                    {t(tab.labelEn, tab.labelBn)}
                    {isActive && (
                      <span className="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-[#7C3AED]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4-Column Fabrid Grid: 3 Full-Bleed AZRAQ Product Cards + 1 Editorial Collection Card */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
            {hotPickProducts.map((p, idx) => (
              <ProductCard
                key={p.id}
                product={p}
                showCategory={false}
                priority={idx < 3}
                alwaysShowCta={idx === 0}
                isNewBadge={idx === 0}
              />
            ))}

            {/* 4th Card: Full-Bleed Dark Editorial Collection Promo Card */}
            <div className="flex flex-col h-full">
              <div
                onClick={() => navigate(`/collection/${activeTabConfig.slug}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) =>
                  (e.key === 'Enter' || e.key === ' ') && navigate(`/collection/${activeTabConfig.slug}`)
                }
                className="group relative w-full aspect-square rounded-[22px] overflow-hidden cursor-pointer bg-[#1F1B3A] shadow-sm hover:shadow-[0_16px_34px_-12px_rgba(17,17,20,0.28)] transition-all duration-300 flex flex-col justify-end p-4 sm:p-5"
              >
                <img
                  src={assetUrl('/images/editorial/hotpicks-collection.jpg')}
                  alt={t(activeTabConfig.ctaTitleEn, activeTabConfig.ctaTitleBn)}
                  className="absolute inset-0 w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#111114]/90 via-[#111114]/35 to-transparent"
                />

                <div className="relative z-10 space-y-2.5">
                  <h3 className="text-sm sm:text-[17px] font-bold text-white leading-snug tracking-[-0.02em]">
                    {t(activeTabConfig.ctaTitleEn, activeTabConfig.ctaTitleBn)}
                  </h3>

                  <div className="flex items-center gap-0.5 text-white/90" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((s) => (
                      <Star key={s} className="w-3 h-3 fill-current" />
                    ))}
                  </div>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/collection/${activeTabConfig.slug}`);
                      }}
                      className="w-full py-2 px-4 rounded-full bg-white hover:bg-[#7C3AED] text-[#111114] hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                      <span>{t('View Collection', 'কালেকশন দেখুন')}</span>
                    </button>
                  </div>
                </div>
              </div>
              <div className="pt-3 px-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsCatalogExpanded(true);
                    document.getElementById('all-products-catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-xs font-semibold text-zinc-500 hover:text-[#7C3AED] transition-colors cursor-pointer"
                >
                  {t('Browse all 1,200+ products →', 'সব ১২০০+ পণ্য একসাথে দেখুন →')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. ALWAYS-READY COMPLETE CATALOG DIRECTORY (ALL 1,206 PRODUCTS) */}
      {showCatalog && (
        <div
          id="all-products-catalog"
          className="rounded-[28px] bg-white border border-[#ECE9F6] p-5 sm:p-7 flex flex-col gap-6 shadow-[0_6px_28px_-10px_rgba(17,17,20,0.06)] scroll-mt-24"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F1EEF9]">
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="text-xl sm:text-2xl font-bold text-[#111114] tracking-[-0.025em]">
                {activeCategory && activeCategory !== 'All'
                  ? activeCategory
                  : t('Explore Complete Catalog', 'সম্পূর্ণ প্রোডাক্ট ক্যাটালগ')}
              </h3>
              <span className="text-xs font-semibold text-[#7C3AED] bg-[#F6F4FE] px-3 py-1 rounded-full tabular-nums">
                {filteredAndSortedProducts.length} {t('Products', 'টি পণ্য')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {activeCollectionSlug && (
                <button
                  type="button"
                  onClick={() => navigate(`/collection/${activeCollectionSlug}`)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9] transition-colors cursor-pointer"
                >
                  <span>{t('Open Full Category Page', 'পূর্ণ ক্যাটাগরি পেজ')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={syncWithEasyDrop}
                disabled={syncStatus.isSyncing}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#111114] bg-[#F6F4FE] hover:bg-[#EDE9FE] transition-colors cursor-pointer"
                title="Sync with EasyDrop API"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#7C3AED] ${syncStatus.isSyncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">
                  {syncStatus.isSyncing ? t('Syncing...', 'সিংকিং...') : t('Catalog Verified', 'ক্যাটালগ ভেরিফাইড')}
                </span>
              </button>
            </div>
          </div>

          {/* Category Pills & Filter Row */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => {
                const isActive = activeCategory === cat;
                const displayName = cat === 'All' ? t('All Products', 'সকল পণ্য') : cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-[#F6F4FE] hover:bg-[#EDE9FE] text-[#27272A]'
                    }`}
                  >
                    {displayName}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-[#F1EEF9]">
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder={t('Search within 1,200+ products...', '১২০০+ পণ্যের মধ্যে খুঁজুন...')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-full bg-[#F6F4FE] border border-transparent focus:border-[#7C3AED] focus:bg-white text-xs text-[#111114] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-zinc-500 flex items-center gap-1 font-medium mr-1">
                  <ArrowUpDown className="w-3 h-3" />
                  <span className="hidden md:inline">{t('Sort:', 'বাছাই:')}</span>
                </span>

                {[
                  { key: 'featured', en: 'Featured', bn: 'সেরা' },
                  { key: 'price-low', en: 'Price: Low', bn: 'দাম: কম' },
                  { key: 'price-high', en: 'Price: High', bn: 'দাম: বেশি' }
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSortBy(opt.key)}
                    className={`px-3 py-1.5 rounded-full font-semibold text-xs transition-colors cursor-pointer ${
                      sortBy === opt.key
                        ? 'bg-[#111114] text-white'
                        : 'bg-[#F6F4FE] hover:bg-[#EDE9FE] text-zinc-700'
                    }`}
                  >
                    {t(opt.en, opt.bn)}
                  </button>
                ))}

                <label className="flex items-center gap-1.5 ml-1 cursor-pointer font-medium text-zinc-700 select-none px-3 py-1.5 rounded-full hover:bg-[#F6F4FE] transition-colors text-xs">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#7C3AED] rounded"
                  />
                  <span>{t('In Stock', 'স্টকে আছে')}</span>
                </label>
              </div>
            </div>
          </div>

          {/* 4-Column Full-Bleed Catalog Grid */}
          {displayedProducts.length === 0 ? (
            <div className="bg-[#F6F4FE] rounded-2xl p-10 text-center text-zinc-500">
              <p className="text-sm font-medium">{t('No products found matching your filter.', 'কোন পণ্য পাওয়া যায়নি।')}</p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setSearchQuery('');
                  setInStockOnly(false);
                }}
                className="mt-3 px-5 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {t('Reset Filters', 'ফিল্টার রিসেট করুন')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
              {displayedProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isFav={favorites.includes(product.id)}
                  onToggleFavorite={toggleFavorite}
                  onSelectProduct={setSelectedProduct}
                  onAddToCart={addToCart}
                  showCategory
                  priority={idx < 4}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {visibleCount < filteredAndSortedProducts.length && (
            <div className="flex justify-center pt-4 border-t border-[#F1EEF9]">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 24)}
                className="px-7 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs sm:text-sm font-semibold transition-colors active:scale-[0.98] shadow-sm cursor-pointer inline-flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span>
                  {t('Load More Products', 'আরও পণ্য দেখুন')} ({filteredAndSortedProducts.length - visibleCount}{' '}
                  {t('remaining', 'বাকি')})
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
