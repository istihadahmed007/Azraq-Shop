import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import ProductImage from './ProductImage';
import { useShop } from '../../context/ShopContext';
import { generateProductSlug } from '../../utils/productUtils';

/**
 * AZRAQ Store — Full-Bleed Editorial Product Card
 *
 * - Full-card edge-to-edge 1:1 product photography (`object-cover w-full h-full`)
 *   with zero cramped inner boxes or vertical clipping.
 * - Floating top-left badge ("New" / discount %), top-right crisp BDT price + wishlist heart,
 *   and bottom floating white "• Buy ৳..." pill CTA over a subtle protective gradient.
 * - Clean product title, 5-star rating, and stock status neatly below the card.
 */
export default function ProductCard({
  product,
  onAddToCart,
  onToggleFavorite,
  isFavorite = false,
  isFav: isFavProp,
  showCategory = false,
  priority = false,
  compact = false,
  alwaysShowCta = false,
  isNewBadge = false,
  className = ''
}) {
  const navigate = useNavigate();
  const { favorites, addToCart, toggleFavorite, setIsCartOpen, t } = useShop();

  if (!product) return null;

  const isFav = isFavorite || isFavProp || (favorites && favorites.includes(product.id));
  const isAvailable = product.stock !== 0 && product.status !== 'out_of_stock';

  const originalPrice = product.original_price || product.compare_at_price;
  const discountPercent =
    originalPrice && originalPrice > product.price
      ? Math.round(((originalPrice - product.price) / originalPrice) * 100)
      : null;

  const displayName = product.name || '';
  const shortName = displayName.includes('—') ? displayName.split('—')[1].trim() : displayName;
  const categoryLabel = product.category || product.collection || '';

  const handleNavigateToProduct = () => {
    try {
      const slug = generateProductSlug(product);
      navigate(`/product/${slug}`);
    } catch {
      navigate(`/product/${product.id}`);
    }
  };

  const handleBuyNow = (e) => {
    e?.stopPropagation?.();
    if (!isAvailable) return;
    if (onAddToCart) {
      onAddToCart(product, product.variants?.[0] || 'Standard', 1);
    } else if (addToCart) {
      addToCart(product, product.variants?.[0] || 'Standard', 1);
    }
    if (setIsCartOpen) {
      setIsCartOpen(true);
    }
  };

  const handleToggleFav = (e) => {
    e?.stopPropagation?.();
    if (onToggleFavorite) {
      onToggleFavorite(product.id);
    } else if (toggleFavorite) {
      toggleFavorite(product.id);
    }
  };

  return (
    <article
      onClick={handleNavigateToProduct}
      className={`group flex flex-col h-full select-none cursor-pointer ${className}`}
    >
      {/* 1. Full-Bleed Edge-to-Edge 1:1 Product Photo Card */}
      <div className="relative w-full aspect-square rounded-[22px] bg-[#F6F4FE] border border-[#ECE9F6] group-hover:border-[#C4B5FD] group-hover:shadow-[0_14px_30px_-12px_rgba(124,58,237,0.2)] transition-all duration-200 overflow-hidden">
        {/* Full-Card Edge-to-Edge Image (fills 100% of container without awkward margins or clipping) */}
        <ProductImage
          src={product.main_image}
          alt={product.name || 'Product'}
          fit="cover"
          aspectRatio="auto"
          priority={priority}
          containerClassName="!absolute !inset-0 !w-full !h-full !rounded-none !border-0 !bg-transparent"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
        />

        {/* Subtle Top & Bottom Scrims so floating pills stay crisp over any photo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/25 via-black/5 to-transparent"
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 via-black/15 to-transparent transition-opacity duration-200 ${
            alwaysShowCta ? 'opacity-100' : 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100'
          }`}
        />

        {/* Top-Left Floating Badge ("New" or "-XX%") */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 pointer-events-none">
          {isNewBadge ? (
            <span className="px-2.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tracking-wide shadow-sm">
              {t('New', 'নতুন')}
            </span>
          ) : discountPercent && discountPercent > 0 ? (
            <span className="px-2.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums shadow-sm">
              -{discountPercent}%
            </span>
          ) : null}
        </div>

        {/* Top-Right Floating Price Pill & Wishlist Button */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
          <span className="text-xs sm:text-[13px] font-bold text-[#111114] tabular-nums bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-full shadow-sm">
            ৳{Number(product.price || 0).toLocaleString('en-US')}
          </span>

          <button
            type="button"
            onClick={handleToggleFav}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all bg-white/95 hover:bg-white shadow-sm cursor-pointer ${
              isFav
                ? 'text-rose-600 opacity-100'
                : 'text-zinc-500 hover:text-[#111114]'
            }`}
            title={isFav ? t('Remove from Wishlist', 'পছন্দ থেকে সরান') : t('Save to Wishlist', 'পছন্দে রাখুন')}
            aria-label={`Wishlist ${product.name}`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-600 stroke-rose-600' : ''}`} />
          </button>
        </div>

        {/* Bottom Floating White Pill CTA ("• Buy ৳...") */}
        <div
          className={`absolute bottom-3 inset-x-3 z-10 flex justify-center transition-all duration-200 ${
            alwaysShowCta
              ? 'opacity-100 translate-y-0'
              : 'opacity-100 sm:opacity-0 sm:translate-y-1.5 sm:group-hover:opacity-100 sm:group-hover:translate-y-0'
          }`}
        >
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={!isAvailable}
            className={`w-full max-w-[180px] py-2 px-4 rounded-full text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(17,17,20,0.22)] transition-colors active:scale-[0.98] ${
              isAvailable
                ? 'bg-white hover:bg-[#7C3AED] text-[#111114] hover:text-white cursor-pointer'
                : 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
            }`}
            aria-label={`Buy ${product.name}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
            <span className="tabular-nums">
              {isAvailable
                ? `${t('Buy', 'কিনুন')} ৳${Number(product.price || 0).toLocaleString('en-US')}`
                : t('Out of Stock', 'স্টক নেই')}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Clean Product Details Below Full-Bleed Card */}
      <div className="pt-3 px-1 flex flex-col gap-1 flex-1 justify-between">
        <div>
          {showCategory && categoryLabel && (
            <span className="block text-[10px] font-semibold text-[#7C3AED] uppercase tracking-wider truncate mb-0.5">
              {categoryLabel}
            </span>
          )}

          <h3
            className={`font-semibold text-[#111114] group-hover:text-[#7C3AED] transition-colors line-clamp-2 leading-snug ${
              compact ? 'text-xs' : 'text-[13px] sm:text-sm'
            }`}
            title={product.name}
          >
            {shortName}
          </h3>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-0.5 text-[#F59E0B]" aria-label="Rated 5 out of 5">
            {[0, 1, 2, 3, 4].map((star) => (
              <Star key={star} className="w-3 h-3 fill-current" />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {originalPrice && originalPrice > product.price && (
              <span className="text-[11px] text-zinc-400 line-through tabular-nums">
                ৳{Number(originalPrice).toLocaleString('en-US')}
              </span>
            )}
            <span className={`text-[10px] font-semibold ${isAvailable ? 'text-emerald-600' : 'text-zinc-400'}`}>
              {isAvailable ? t('In Stock', 'স্টকে আছে') : t('Sold Out', 'স্টক নেই')}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
