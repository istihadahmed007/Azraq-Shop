import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, LayoutGrid, List, ArrowRight, ArrowUpRight, ArrowUpDown, ChevronRight } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { CATEGORY_VISUALS, getCategoryStudioImage } from '../data/categoryVisuals';

/**
 * AZRAQ Store — Full Collections Directory (Fabrid Studio Card Edition)
 */
export default function CollectionsPage() {
  const navigate = useNavigate();
  const { collections, t } = useShop();

  const [viewMode, setViewMode] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('azraq_collections_directory_state');
        if (raw) return JSON.parse(raw).viewMode || 'grid';
      } catch (e) {}
    }
    return 'grid';
  });

  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('azraq_collections_directory_state');
        if (raw) return JSON.parse(raw).searchQuery || '';
      } catch (e) {}
    }
    return '';
  });

  const [sortBy, setSortBy] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('azraq_collections_directory_state');
        if (raw) return JSON.parse(raw).sortBy || 'count';
      } catch (e) {}
    }
    return 'count';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(
          'azraq_collections_directory_state',
          JSON.stringify({ viewMode, searchQuery, sortBy })
        );
      } catch (e) {}
    }
  }, [viewMode, searchQuery, sortBy]);

  const filteredCollections = useMemo(() => {
    let result = collections.filter((c) => (c.product_count ?? c.imported_product_count ?? 0) > 0);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.description_en && c.description_en.toLowerCase().includes(q))
      );
    }

    if (sortBy === 'count') {
      result.sort(
        (a, b) =>
          (b.product_count || b.imported_product_count || 0) -
          (a.product_count || a.imported_product_count || 0)
      );
    } else if (sortBy === 'name') {
      result.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortBy === 'featured') {
      result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    }

    return result;
  }, [collections, searchQuery, sortBy]);

  return (
    <div className="w-full py-4 min-h-screen select-none space-y-7">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
        <Link to="/" className="hover:text-[#7C3AED] transition-colors">
          {t('Home', 'হোম')}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
        <span className="text-[#111114] font-semibold">{t('All Collections', 'সকল কালেকশন')}</span>
      </div>

      {/* Header Container */}
      <div className="rounded-[28px] bg-[#F6F4FE] border border-[#ECE9F6] p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold text-[#7C3AED] uppercase tracking-[0.18em] block mb-1">
              {t('CURATED DIRECTORY', 'পূর্ণাঙ্গ তালিকা')}
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold text-[#111114] tracking-[-0.03em]">
              {t('Explore All Categories', 'সকল ক্যাটাগরি')}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 mt-1.5 max-w-xl leading-relaxed">
              {t(
                'Browse every authentic AZRAQ department with curated visuals and verified BDT pricing.',
                'সকল বিভাগের আসল পণ্য ও ভেরিফাইড মূল্য তালিকা একসাথে দেখুন।'
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#7C3AED] px-3.5 py-1.5 rounded-full bg-white border border-[#ECE9F6] tabular-nums">
              {filteredCollections.length} {t('Categories', 'ক্যাটাগরি')}
            </span>

            <div className="flex items-center bg-white rounded-full p-1 border border-[#ECE9F6]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  viewMode === 'grid' ? 'bg-[#7C3AED] text-white' : 'text-zinc-500 hover:text-[#111114]'
                }`}
                title="Grid Mode"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  viewMode === 'list' ? 'bg-[#7C3AED] text-white' : 'text-zinc-500 hover:text-[#111114]'
                }`}
                title="List Mode"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Search & Sort Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-6 pt-5 border-t border-[#E6E0FA]">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={t('Search categories (Gadgets, Kitchen, Beauty...)', 'ক্যাটাগরি খুঁজুন...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-full bg-white border border-[#ECE9F6] text-xs text-[#111114] placeholder-zinc-400 focus:outline-none focus:border-[#7C3AED] transition-colors"
            />
          </div>

          <div className="relative flex items-center">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="appearance-none pl-4 pr-9 py-2 rounded-full bg-white text-xs font-semibold text-[#111114] cursor-pointer border border-[#ECE9F6] focus:border-[#7C3AED] focus:outline-none transition-colors"
            >
              <option value="count">{t('Sort by: Most Products', 'সর্বাধিক পণ্য অনুযায়ী')}</option>
              <option value="name">{t('Sort by: Name (A-Z)', 'নাম অনুযায়ী (A-Z)')}</option>
              <option value="featured">{t('Sort by: Featured First', 'সেরা কালেকশন প্রথমে')}</option>
            </select>
            <ArrowUpDown className="w-3 h-3 text-zinc-400 absolute right-3 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* MODE 1: Studio Cards Grid */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filteredCollections.map((col) => {
            const meta = CATEGORY_VISUALS[col.slug] || {};
            const studioImg = getCategoryStudioImage(col);
            const count = col.product_count ?? col.imported_product_count ?? 0;

            return (
              <button
                key={col.id}
                type="button"
                onClick={() => navigate(`/collection/${col.slug}`)}
                className="group relative bg-[#F6F4FE] rounded-[22px] p-4 sm:p-5 min-h-[240px] sm:min-h-[275px] flex flex-col items-center justify-between text-center overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_34px_-12px_rgba(124,58,237,0.18)] border border-transparent hover:border-[#DDD6FE] cursor-pointer"
              >
                <span className="absolute top-3.5 left-3.5 z-10 px-2.5 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-[#7C3AED] tabular-nums shadow-2xs">
                  {count} {t('items', 'টি')}
                </span>

                <span className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-[#EDE9FE] text-[#111114] group-hover:bg-[#7C3AED] group-hover:text-white flex items-center justify-center transition-colors">
                  <ArrowUpRight className="w-4 h-4" />
                </span>

                <div className="w-full flex-1 flex items-center justify-center pt-5 pb-1">
                  <img
                    src={studioImg}
                    alt={col.name}
                    style={{
                      WebkitMaskImage: 'radial-gradient(circle at center, black 60%, transparent 97%)',
                      maskImage: 'radial-gradient(circle at center, black 60%, transparent 97%)'
                    }}
                    className="w-36 h-36 sm:w-44 sm:h-44 object-contain group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="w-full space-y-1 pt-1">
                  <h3 className="text-sm sm:text-base font-bold text-[#111114] group-hover:text-[#7C3AED] transition-colors line-clamp-1">
                    {t(meta.titleEn || col.name, meta.titleBn || col.name)}
                  </h3>
                  <p className="text-[11px] text-zinc-500 line-clamp-2 max-w-[210px] mx-auto">
                    {t(meta.descEn || col.description_en || '', meta.descBn || col.description_bn || '')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* MODE 2: Clean List Mode */}
      {viewMode === 'list' && (
        <div className="flex flex-col gap-3">
          {filteredCollections.map((col) => {
            const meta = CATEGORY_VISUALS[col.slug] || {};
            const studioImg = getCategoryStudioImage(col);
            const count = col.product_count ?? col.imported_product_count ?? 0;

            return (
              <div
                key={col.id}
                onClick={() => navigate(`/collection/${col.slug}`)}
                className="group cursor-pointer rounded-[22px] bg-[#F6F4FE] hover:bg-[#EFEBFB] p-4 transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-transparent hover:border-[#DDD6FE]"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-20 h-20 rounded-2xl bg-white p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                    <img
                      src={studioImg}
                      alt={col.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  <div className="min-w-0">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-white text-[#7C3AED] text-[10px] font-bold mb-1 tabular-nums">
                      {count} {t('Products', 'টি পণ্য')}
                    </span>
                    <h3 className="text-base font-bold text-[#111114] group-hover:text-[#7C3AED] transition-colors truncate">
                      {t(meta.titleEn || col.name, meta.titleBn || col.name)}
                    </h3>
                    <p className="text-xs text-zinc-600 line-clamp-1 mt-0.5">
                      {t(meta.descEn || col.description_en || '', meta.descBn || col.description_bn || '')}
                    </p>
                  </div>
                </div>

                <span className="text-xs font-semibold text-[#7C3AED] flex items-center gap-1 shrink-0 self-end sm:self-center group-hover:translate-x-1 transition-transform">
                  <span>{t('Browse Products', 'পণ্য দেখুন')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
