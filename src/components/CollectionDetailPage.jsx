import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronRight,
  Search,
  ArrowUpDown,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { useShop } from '../context/ShopContext';
import ProductCard from './common/ProductCard';
import ProductImage from './common/ProductImage';

/**
 * AZRAQ Shop — Collection Detail Page (Futuristic Glass Edition)
 */
export default function CollectionDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const {
    collections,
    products,
    activeCollection: contextActiveCollection,
    navigateTo,
    setSelectedProduct,
    addToCart,
    favorites,
    toggleFavorite,
    t
  } = useShop();

  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window !== 'undefined' && slug) {
      try {
        const raw = sessionStorage.getItem(`azraq_col_state_${slug}`);
        if (raw) return JSON.parse(raw).searchQuery || '';
      } catch (e) {}
    }
    return '';
  });
  const [priceFilter, setPriceFilter] = useState(() => {
    if (typeof window !== 'undefined' && slug) {
      try {
        const raw = sessionStorage.getItem(`azraq_col_state_${slug}`);
        if (raw) return JSON.parse(raw).priceFilter || 'all';
      } catch (e) {}
    }
    return 'all';
  });
  const [inStockOnly, setInStockOnly] = useState(() => {
    if (typeof window !== 'undefined' && slug) {
      try {
        const raw = sessionStorage.getItem(`azraq_col_state_${slug}`);
        if (raw) return Boolean(JSON.parse(raw).inStockOnly);
      } catch (e) {}
    }
    return false;
  });
  const [sortBy, setSortBy] = useState(() => {
    if (typeof window !== 'undefined' && slug) {
      try {
        const raw = sessionStorage.getItem(`azraq_col_state_${slug}`);
        if (raw) return JSON.parse(raw).sortBy || 'featured';
      } catch (e) {}
    }
    return 'featured';
  });
  const [visibleCount, setVisibleCount] = useState(() => {
    if (typeof window !== 'undefined' && slug) {
      try {
        const raw = sessionStorage.getItem(`azraq_col_state_${slug}`);
        if (raw) return JSON.parse(raw).visibleCount || 25;
      } catch (e) {}
    }
    return 25;
  });

  // Resolve collection either from URL parameter or fallback to context activeCollection
  const activeCollection = useMemo(() => {
    if (slug) {
      return collections.find(c => c.slug === slug) || null;
    }
    return contextActiveCollection || collections[0];
  }, [slug, collections, contextActiveCollection]);

  // Resolve products belonging to this collection
  const collectionProducts = useMemo(() => {
    if (!activeCollection) return [];
    return products.filter(p =>
      (p.collection_ids && p.collection_ids.includes(activeCollection.id)) ||
      p.category === activeCollection.name ||
      p.primary_collection_name === activeCollection.name
    );
  }, [activeCollection, products]);

  // Dynamic SEO Page Title & Browsing State Persistence (Route-level scroll restoration handled centrally)
  useEffect(() => {
    if (activeCollection) {
      document.title = `${activeCollection.name} — AZRAQ Collections`;
    }
    if (typeof window !== 'undefined' && slug) {
      try {
        sessionStorage.setItem(`azraq_col_state_${slug}`, JSON.stringify({
          searchQuery,
          priceFilter,
          inStockOnly,
          sortBy,
          visibleCount
        }));
      } catch (e) {}
    }
  }, [activeCollection, slug, searchQuery, priceFilter, inStockOnly, sortBy, visibleCount]);

  // Filter and sort products belonging to this collection (Unconditionally called on every render)
  const filteredProducts = useMemo(() => {
    if (!activeCollection) return [];
    let result = [...(collectionProducts || [])];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(p =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.raw_supplier_name && p.raw_supplier_name.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.id && p.id.toLowerCase().includes(q))
      );
    }

    if (priceFilter === 'under-1500') {
      result = result.filter(p => p.price < 1500);
    } else if (priceFilter === '1500-3000') {
      result = result.filter(p => p.price >= 1500 && p.price <= 3000);
    } else if (priceFilter === 'above-3000') {
      result = result.filter(p => p.price > 3000);
    }

    if (inStockOnly) {
      result = result.filter(p => p.in_stock !== false && (p.stock === undefined || p.stock > 0));
    }

    if (sortBy === 'price-low') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }

    return result;
  }, [activeCollection, collectionProducts, searchQuery, priceFilter, inStockOnly, sortBy]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);

  // Safe fallback if collection is undefined (Rendered after all hooks are evaluated)
  if (!activeCollection) {
    return (
      <div className="w-full py-16 text-center select-none">
        <h2 className="text-2xl font-bold text-[#111114] mb-3">
          {t("Collection Not Found", "কালেকশনটি পাওয়া যায়নি")}
        </h2>
        <p className="text-xs text-zinc-500 mb-6">
          {t("The category you requested does not exist or has been relocated.", "আপনার অনুরোধকৃত কালেকশনটি পাওয়া যায়নি।")}
        </p>
        <button
          onClick={() => navigate('/collections')}
          className="px-6 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
        >
          {t("Browse All Collections", "সকল কালেকশন দেখুন")}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full py-4 min-h-screen select-none space-y-7">

      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
        <Link to="/" className="hover:text-[#7C3AED] transition-colors">
          {t("Home", "হোম")}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
        <Link to="/collections" className="hover:text-[#7C3AED] transition-colors">
          {t("Collections", "কালেকশনসমূহ")}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
        <span className="text-[#111114] font-semibold">{activeCollection.name}</span>
      </div>

      {/* Collection Hero Banner */}
      <div className="rounded-[28px] bg-[#F6F4FE] border border-[#ECE9F6] p-6 sm:p-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-3 text-center md:text-left max-w-xl">
            <span className="text-[11px] font-bold text-[#7C3AED] uppercase tracking-[0.18em] block">
              {t("Department Archive", "বিভাগীয় ক্যাটালগ")}
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold text-[#111114] tracking-[-0.03em]">
              {activeCollection.name}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              {t(activeCollection.description_en, activeCollection.description_bn)}
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="px-3 py-1 rounded-full bg-white text-xs font-semibold text-[#7C3AED] border border-[#ECE9F6] tabular-nums">
                {collectionProducts?.length || 0} {t("Products Available", "টি পণ্য রয়েছে")}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700 border border-emerald-200">
                {t("100% Authentic Quality", "১০০% আসল পণ্য")}
              </span>
            </div>
          </div>

          <div className="relative w-32 h-32 sm:w-44 sm:h-44 rounded-[22px] bg-white border border-[#ECE9F6] shrink-0 overflow-hidden shadow-xs">
            <ProductImage
              src={activeCollection.cover_image || activeCollection.image_url || activeCollection.fallback_image}
              alt={activeCollection.name}
              fit="cover"
              aspectRatio="auto"
              containerClassName="!absolute !inset-0 !w-full !h-full !rounded-none !border-0 !bg-transparent"
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mt-6 pt-5 border-t border-[#E6E0FA]">

          {/* Search within collection */}
          <div className="relative flex-1 md:max-w-xs">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={t("Filter within department...", "কালেকশনে খুঁজুন...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-full bg-white border border-[#ECE9F6] text-xs text-[#111114] placeholder-zinc-400 focus:outline-none focus:border-[#7C3AED] transition-colors"
            />
          </div>

          {/* Filter Badges & Sort */}
          <div className="flex flex-wrap items-center gap-1.5">

            {/* Price Quick Filter */}
            <div className="flex items-center gap-1.5 text-xs flex-wrap">
              {['all', 'under-1500', '1500-3000', 'above-3000'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPriceFilter(p)}
                  className={`px-3 py-1.5 rounded-full font-semibold transition-colors text-xs cursor-pointer ${priceFilter === p
                    ? 'bg-[#7C3AED] text-white'
                    : 'bg-white text-zinc-700 hover:bg-[#EDE9FE] border border-[#ECE9F6]'
                    }`}
                >
                  {p === 'all' && t('All Prices', 'সব দাম')}
                  {p === 'under-1500' && '< ৳1,500'}
                  {p === '1500-3000' && '৳1.5K - 3K'}
                  {p === 'above-3000' && '> ৳3,000'}
                </button>
              ))}
            </div>

            {/* Sort Dropdown */}
            <div className="relative flex items-center">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none pl-3.5 pr-8 py-1.5 rounded-full bg-white text-xs font-semibold text-[#111114] cursor-pointer border border-[#ECE9F6] focus:border-[#7C3AED] focus:outline-none transition-colors"
              >
                <option value="featured">{t("Featured", "সেরা")}</option>
                <option value="price-low">{t("Price: Low to High", "দাম: কম")}</option>
                <option value="price-high">{t("Price: High to Low", "দাম: বেশি")}</option>
                <option value="rating">{t("Top Rated", "রেটিং")}</option>
              </select>
              <ArrowUpDown className="w-3 h-3 text-zinc-400 absolute right-3 pointer-events-none" />
            </div>

          </div>

        </div>
      </div>

      {/* Full-Bleed 4-Column Product Grid */}
      {displayedProducts.length === 0 ? (
        <div className="py-16 text-center rounded-[24px] bg-[#F6F4FE] border border-[#ECE9F6] p-8 space-y-4 max-w-xl mx-auto">
          <p className="text-base font-semibold text-[#111114]">
            {t("No products found matching your filters", "কোনো পণ্য খুঁজে পাওয়া যায়নি")}
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setPriceFilter('all');
              setInStockOnly(false);
            }}
            className="px-6 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {t("Reset Filters", "ফিল্টার রিসেট করুন")}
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
              onAddToCart={(p, v, q) => addToCart(p, v, q)}
              showCategory={false}
              priority={idx < 4}
            />
          ))}
        </div>
      )}

      {/* Load More Button */}
      {visibleCount < filteredProducts.length && (
        <div className="text-center pt-6">
          <button
            onClick={() => setVisibleCount(prev => prev + 28)}
            className="px-7 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold text-xs sm:text-sm transition-colors shadow-sm cursor-pointer inline-flex items-center gap-2"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span>
              {t(`Load More (${filteredProducts.length - visibleCount} remaining)`, `আরও দেখুন (${filteredProducts.length - visibleCount}টি বাকি)`)}
            </span>
          </button>
        </div>
      )}

    </div>
  );
}
