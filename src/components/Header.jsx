import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Search, ShoppingBag, Menu, Package, Globe, Camera, ChevronDown,
  User, LogOut, Heart, X, Shield
} from 'lucide-react';
import AzraqLogo from './AzraqLogo';
import { useShop } from '../context/ShopContext';
import { useAuth } from '../context/AuthContext';

/**
 * Smooth inverted corner connector (concave fillet) used to seamlessly weld
 * the top-left white header tab into the rounded Hero container on Home.
 */
function ConcaveCorner({ className = '' }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path d="M0 0H24C10.745 0 0 10.745 0 24V0Z" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * AZRAQ Store — Editorial Header (Fabrid Cutout Architecture)
 *
 * - On Home (desktop lg+): Top-left white notched tab with smooth concave corners
 *   containing azraq® + primary links, while right utility icons & "• Shop Now" violet pill
 *   float gracefully over the Hero upper-right canvas.
 * - On Subpages & Mobile: Clean single-row white bar with full Search, Visual Search,
 *   Order Tracking, Language toggle (EN/বাং), Account, Wishlist, and Bag drawer triggers.
 */
export default function Header({ onToggleSidebar }) {
  const location = useLocation();
  const isHome = location.pathname === '/' || location.pathname === '';

  const {
    totalCartItems,
    favorites,
    setIsCartOpen,
    setIsTrackingOpen,
    setIsAdminOpen,
    navigateTo,
    currentView,
    language,
    setLanguage,
    searchQuery,
    setSearchQuery,
    setIsVisualSearchOpen,
    setActiveCategory,
    t
  } = useShop();

  const { user, openAuthModal, logout } = useAuth();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [isSearchOpen]);

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    if (currentView !== 'home') {
      navigateTo('home');
    }
    setTimeout(() => {
      const el = document.getElementById('all-products-catalog') || document.getElementById('popular-products');
      el?.scrollIntoView({ behavior: 'smooth' });
    }, currentView === 'home' ? 40 : 140);
  };

  const handleNavClick = (target) => {
    if (target === 'home') {
      if (currentView !== 'home') navigateTo('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (target === 'shop') {
      if (currentView !== 'home') {
        navigateTo('home');
        setTimeout(() => {
          document.getElementById('popular-products')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById('popular-products')?.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (target === 'categories') {
      onToggleSidebar?.();
    } else if (target === 'collections') {
      navigateTo('collections');
    } else if (target === 'about') {
      if (currentView !== 'home') navigateTo('home');
      setTimeout(() => {
        document.getElementById('brand-value-ribbon')?.scrollIntoView({ behavior: 'smooth' });
      }, currentView === 'home' ? 0 : 120);
    } else if (target === 'contact') {
      window.open('https://wa.me/8801851172032', '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <header
      className={`w-full select-none relative z-30 ${
        isHome ? '' : 'sticky top-2 bg-white/95 backdrop-blur-md border border-[#ECE9F6] rounded-2xl shadow-xs'
      }`}
    >
      <div
        className={`w-full flex items-center justify-between gap-3 ${
          isHome ? 'h-[58px] lg:h-[62px]' : 'px-4 sm:px-6 py-3'
        }`}
      >
        {/* LEFT GROUP: White notched tab on Home (lg+), standard bar elsewhere */}
        <div
          className={`flex items-center gap-4 sm:gap-6 lg:gap-7 shrink-0 ${
            isHome
              ? 'lg:bg-white lg:h-full lg:pr-7 lg:pl-1 lg:rounded-br-[26px] lg:relative'
              : ''
          }`}
        >
          {/* Concave white corner connectors welding notch into Hero banner (Home lg+) */}
          {isHome && (
            <>
              <ConcaveCorner className="hidden lg:block absolute top-0 -right-[24px]" />
              <ConcaveCorner className="hidden lg:block absolute -bottom-[24px] left-0" />
            </>
          )}

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden w-9 h-9 rounded-full bg-[#F6F4FE] hover:bg-[#EDE9FE] text-[#111114] flex items-center justify-center transition-colors cursor-pointer"
            aria-label={t('Open categories menu', 'ক্যাটাগরি মেনু খুলুন')}
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="cursor-pointer flex items-center transition-opacity hover:opacity-85 focus:outline-none"
            aria-label="AZRAQ Home"
          >
            <AzraqLogo variant="dark" size="sm" showDescriptor={false} />
          </button>

          {/* Clean Primary Nav Links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-5 text-[12.5px] font-medium text-[#27272A]">
            <button
              type="button"
              onClick={() => handleNavClick('shop')}
              className="inline-flex items-center gap-1 hover:text-[#7C3AED] transition-colors cursor-pointer"
            >
              <span>{t('Shop', 'শপ')}</span>
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('categories')}
              className="inline-flex items-center gap-1 hover:text-[#7C3AED] transition-colors cursor-pointer"
            >
              <span>{t('Categories', 'ক্যাটাগরি')}</span>
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('collections')}
              className={`hover:text-[#7C3AED] transition-colors cursor-pointer ${
                currentView === 'collections' || currentView === 'collection-detail'
                  ? 'text-[#7C3AED] font-semibold'
                  : ''
              }`}
            >
              {t('Collections', 'কালেকশন')}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('about')}
              className="hover:text-[#7C3AED] transition-colors cursor-pointer"
            >
              {t('About', 'সম্পর্কে')}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className="hover:text-[#7C3AED] transition-colors cursor-pointer"
            >
              {t('Contact', 'যোগাযোগ')}
            </button>
          </nav>
        </div>

        {/* RIGHT GROUP: Utility Controls + Signature Purple "• Shop Now" Pill */}
        <div
          className={`flex items-center gap-1.5 sm:gap-2 shrink-0 ${
            isHome ? 'lg:pr-5 lg:pt-1' : ''
          }`}
        >
          {/* Search Trigger */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(prev => !prev)}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isSearchOpen
                ? 'bg-[#7C3AED] text-white'
                : 'bg-white/80 hover:bg-white text-[#111114] border border-black/5'
            }`}
            title={t('Search 1,200+ products', '১২০০+ পণ্য খুঁজুন')}
            aria-label="Search products"
          >
            {isSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          {/* Visual Image Search Trigger */}
          <button
            type="button"
            onClick={() => setIsVisualSearchOpen(true)}
            className="hidden sm:flex w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-black/5 text-[#111114] hover:text-[#7C3AED] items-center justify-center transition-colors cursor-pointer"
            title={t('Search by Image', 'ছবি দিয়ে পণ্য খুঁজুন')}
            aria-label="Search by image"
          >
            <Camera className="w-4 h-4" />
          </button>

          {/* Track Order */}
          <button
            type="button"
            onClick={() => setIsTrackingOpen(true)}
            className="hidden md:flex w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-black/5 text-[#111114] hover:text-[#7C3AED] items-center justify-center transition-colors cursor-pointer"
            title={t('Track Order', 'অর্ডার ট্র্যাক করুন')}
            aria-label="Track Order"
          >
            <Package className="w-4 h-4" />
          </button>

          {/* Language Toggle */}
          <button
            type="button"
            onClick={() => setLanguage(language === 'bn' ? 'en' : 'bn')}
            className="hidden sm:flex items-center gap-1 h-9 px-2.5 rounded-full bg-white/80 hover:bg-white border border-black/5 text-[11px] font-semibold text-[#111114] transition-colors cursor-pointer"
            title={language === 'bn' ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
          >
            <Globe className="w-3.5 h-3.5 text-[#7C3AED]" />
            <span>{language === 'bn' ? 'EN' : 'বাং'}</span>
          </button>

          {/* Customer Account */}
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsUserMenuOpen(prev => !prev)}
                className="w-9 h-9 rounded-full bg-white/85 hover:bg-white border border-black/10 flex items-center justify-center text-[#111114] transition-colors cursor-pointer overflow-hidden"
                title={user.name}
                aria-label="Account menu"
              >
                {user.avatar || user.avatar_url ? (
                  <img
                    src={user.avatar || user.avatar_url}
                    alt={user.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="w-4 h-4 text-[#7C3AED]" />
                )}
              </button>

              {isUserMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#ECE9F6] shadow-xl p-2 z-50"
                  onMouseLeave={() => setIsUserMenuOpen(false)}
                >
                  <div className="p-3 border-b border-zinc-100 mb-1">
                    <p className="text-xs font-bold text-[#111114] truncate">{user.name}</p>
                    <p className="text-[11px] text-zinc-500 truncate">{user.email || user.phone}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setIsTrackingOpen(true);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-[#F6F4FE] rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Package className="w-3.5 h-3.5 text-[#7C3AED]" />
                    <span>{t('Track My Orders', 'আমার অর্ডারসমূহ')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setIsAdminOpen(true);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-[#F6F4FE] rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5 text-[#7C3AED]" />
                    <span>{t('Admin Portal', 'অ্যাডমিন পোর্টাল')}</span>
                  </button>

                  <div className="border-t border-zinc-100 my-1" />

                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      logout();
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t('Sign Out', 'লগআউট')}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-black/5 text-[#111114] hover:text-[#7C3AED] flex items-center justify-center transition-colors cursor-pointer"
              title={t('Customer Sign In', 'গ্রাহক লগইন')}
              aria-label="Customer Sign In"
            >
              <User className="w-4 h-4" />
            </button>
          )}

          {/* Wishlist indicator (only shows badge when customer actually saved items) */}
          {favorites.length > 0 && (
            <button
              type="button"
              onClick={() => handleNavClick('shop')}
              className="hidden sm:flex w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-black/5 text-rose-600 items-center justify-center transition-colors relative cursor-pointer"
              title={t('Saved Items', 'পছন্দের তালিকা')}
              aria-label="Wishlist"
            >
              <Heart className="w-4 h-4 fill-rose-600 text-rose-600" />
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#111114] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {favorites.length}
              </span>
            </button>
          )}

          {/* Shopping Bag Icon with crisp black pill counter (matching Fabrid top-right!) */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-9 h-9 rounded-full bg-white/85 hover:bg-white border border-black/5 text-[#111114] flex items-center justify-center transition-colors relative cursor-pointer"
            title={t('Shopping Bag', 'শপিং ব্যাগ')}
            aria-label="Shopping Cart"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#111114] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
              {totalCartItems > 99 ? '99+' : totalCartItems}
            </span>
          </button>

          {/* Signature Fabrid Violet "• Shop Now" Pill Button */}
          <button
            type="button"
            onClick={() => {
              setActiveCategory('All');
              handleNavClick('shop');
            }}
            className="hidden sm:inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold shadow-[0_4px_14px_-2px_rgba(124,58,237,0.45)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
            <span>{t('Shop Now', 'এখনই কিনুন')}</span>
          </button>
        </div>
      </div>

      {/* Expandable Sleek Search + Visual Search Overlay Bar */}
      {isSearchOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 px-1">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-2xl mx-auto bg-white border border-[#DDD6FE] rounded-full shadow-[0_18px_40px_-10px_rgba(17,17,20,0.16)] p-1.5 pl-4 flex items-center gap-2"
          >
            <Search className="w-4 h-4 text-[#7C3AED] shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder={t(
                'Search 1,200+ gadgets, fashion, beauty & lifestyle goods...',
                '১২০০+ গ্যাজেট, ফ্যাশন, বিউটি ও লাইফস্টাইল পণ্য খুঁজুন...'
              )}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-1.5 text-xs sm:text-sm text-[#111114] placeholder-zinc-400 bg-transparent focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsSearchOpen(false);
                setIsVisualSearchOpen(true);
              }}
              className="p-2 rounded-full bg-[#F6F4FE] hover:bg-[#EDE9FE] text-[#7C3AED] transition-colors cursor-pointer shrink-0"
              title={t('Search by Image', 'ছবি দিয়ে খুঁজুন')}
              aria-label="Visual search"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              {t('Search', 'খুঁজুন')}
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
