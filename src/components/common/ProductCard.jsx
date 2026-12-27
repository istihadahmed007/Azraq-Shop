import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import ProductImage from './ProductImage';
import { useShop } from '../../context/ShopContext';
import { generateProductSlug } from '../../utils/productUtils';

/**
 * AZRAQ Store — Editorial Product Card (Fabrid Design Language)
 *
 * - Soft pale-lavender (#F6F4FE) rounded-[22px] showcase tile.
 * - Top-left warm orange "New" / discount pill badge.
 * - Top-right crisp BDT price + subtle wishlist heart button.
 * - Floating white pill "• Buy ৳..." action inside bottom of tile.
 * - Clean product title + warm amber 5-star rating directly below tile on crisp white canvas.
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
      {/* 1. Soft Lavender Rounded Studio Card Surface */}
      <div className="relative w-full aspect-[4/4.35] rounded-[22px] bg-[#F6F4FE] border border-transparent group-hover:border-[#DDD6FE] group-hover:shadow-[0_14px_30px_-12px_rgba(124,58,237,0.16)] transition-all duration-200 overflow-hidden p-3.5 sm:p-4 flex flex-col justify-between">
        {/* Top Row: Left Badge ("New" or "-XX%") & Right Price + Wishlist */}
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {isNewBadge ? (
              <span className="px-2.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tracking-wide shadow-2xs">
                {t('New', 'নতুন')}
              </span>
            ) : discountPercent && discountPercent > 0 ? (
              <span className="px-2.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums shadow-2xs">
                -{discountPercent}%
              </span>
            ) : (
              <span />
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs sm:text-[13px] font-bold text-[#111114] tabular-nums bg-white/85 backdrop-blur-xs px-2 py-0.5 rounded-full">
              ৳{Number(product.price || 0).toLocaleString('en-US')}
            </span>

            <button
              type="button"
              onClick={handleToggleFav}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-all bg-white/90 hover:bg-white shadow-2xs cursor-pointer ${
                isFav
                  ? 'text-rose-600 opacity-100'
                  : 'text-zinc-400 hover:text-[#111114] opacity-90 sm:opacity-0 sm:group-hover:opacity-100'
              }`}
              title={isFav ? t('Remove from Wishlist', 'পছন্দ থেকে সরান') : t('Save to Wishlist', 'পছন্দে রাখুন')}
              aria-label={`Wishlist ${product.name}`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-600 stroke-rose-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Center Framed Product Image */}
        <div className="flex-1 min-h-0 flex items-center justify-center py-2 px-1">
          <div className="w-full h-full max-w-[190px] max-h-[190px] rounded-2xl bg-white/80 p-2 flex items-center justify-center overflow-hidden shadow-[0_2px_10px_rgba(17,17,20,0.03)]">
            <ProductImage
              src={product.main_image}
              alt={product.name || 'Product'}
              fit="contain"
              aspectRatio="square"
              priority={priority}
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
              containerClassName="w-full h-full !border-0 !bg-transparent"
            />
          </div>
        </div>

        {/* Bottom Floating White Pill CTA ("• Buy ৳...") */}
        <div
          className={`relative z-10 flex justify-center pt-1 transition-all duration-200 ${
            alwaysShowCta
              ? 'opacity-100 translate-y-0'
              : 'opacity-100 sm:opacity-0 sm:translate-y-1.5 sm:group-hover:opacity-100 sm:group-hover:translate-y-0'
          }`}
        >
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={!isAvailable}
            className={`w-full max-w-[175px] py-2 px-4 rounded-full text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(17,17,20,0.08)] transition-colors active:scale-[0.98] ${
              isAvailable
                ? 'bg-white hover:bg-[#7C3AED] text-[#111114] hover:text-white cursor-pointer'
                : 'bg-zinc-200 text-zinc-400 cursor-not-allowed'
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

      {/* 2. Outside Metadata Directly Below Card (Title + Amber 5-Star Rating) */}
      <div className="pt-3 px-1 flex flex-col gap-1">
        {showCategory && categoryLabel && (
          <span className="text-[10px] font-semibold text-[#7C3AED] uppercase tracking-wider truncate">
            {categoryLabel}
          </span>
        )}

        <h3
          className={`font-semibold text-[#111114] group-hover:text-[#7C3AED] transition-colors line-clamp-1 leading-snug ${
            compact ? 'text-xs' : 'text-[13px] sm:text-sm'
          }`}
          title={product.name}
        >
          {shortName}
        </h3>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 text-[#F59E0B]" aria-label="Rated 5 out of 5">
            {[0, 1, 2, 3, 4].map((star) => (
              <Star key={star} className="w-3 h-3 fill-current" />
            ))}
          </div>

          {originalPrice && originalPrice > product.price && (
            <span className="text-[11px] text-zinc-400 line-through tabular-nums">
              ৳{Number(originalPrice).toLocaleString('en-US')}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
