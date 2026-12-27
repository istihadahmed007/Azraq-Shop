import React from 'react';
import { Phone, Mail, MapPin, ArrowUpRight } from 'lucide-react';
import AzraqLogo from './AzraqLogo';
import { useShop } from '../context/ShopContext';

/**
 * AZRAQ Store — Editorial Dark Footer
 * Clean inverted white wordmark, real Paymently/COD badges, and direct store navigation.
 */
export default function Footer() {
  const { navigateTo, setIsTrackingOpen, t } = useShop();

  return (
    <footer id="footer-section" className="w-full pt-4 pb-8 select-none">
      <div className="bg-[#111114] text-zinc-300 rounded-[28px] p-7 sm:p-10 lg:p-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <AzraqLogo variant="light" size="md" showDescriptor />
            <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed max-w-sm">
              {t(
                'Curated everyday electronics, lifestyle gear, fashion, and home essentials delivered across 64 districts of Bangladesh.',
                'বাংলাদেশের ৬৪ জেলায় বাছাইকৃত গ্যাজেট, ফ্যাশন, বিউটি ও লাইফস্টাইল পণ্যের বিশ্বস্ত অনলাইন স্টোর।'
              )}
            </p>
            <div className="pt-1">
              <a
                href="https://wa.me/8801851172032"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span>{t('WhatsApp Concierge', 'হোয়াটসঅ্যাপ সাপোর্ট')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Shop & Care Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white">
              {t('Explore Store', 'স্টোর নেভিগেশন')}
            </h4>
            <div className="flex flex-col items-start gap-2.5 text-xs text-zinc-400">
              <button
                type="button"
                onClick={() => navigateTo('collections')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {t('All 18 Collections', 'সকল ১৮টি কালেকশন')}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('collection-detail', 'gadgets-it-accessories')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {t('Gadgets & Tech', 'গ্যাজেটস ও টেক')}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('collection-detail', 'home-lifestyle')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {t('Home & Lifestyle', 'হোম ও লাইফস্টাইল')}
              </button>
              <button
                type="button"
                onClick={() => setIsTrackingOpen(true)}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {t('Track Your Order', 'অর্ডার ট্র্যাক করুন')}
              </button>
            </div>
          </div>

          {/* Contact & Verified Payment Methods */}
          <div id="footer-contact" className="md:col-span-4 space-y-4">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white">
              {t('Contact & Payments', 'যোগাযোগ ও পেমেন্ট')}
            </h4>

            <div className="space-y-2.5 text-xs text-zinc-400">
              <a
                href="tel:+8801851172032"
                className="flex items-center gap-2.5 hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span>+880 1851-172032</span>
              </a>
              <a
                href="mailto:support@azraqtrips.com"
                className="flex items-center gap-2.5 hover:text-white transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span>support@azraqtrips.com</span>
              </a>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span>Dhaka, Bangladesh</span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-[#E2136E] text-white text-[10px] font-bold">bKash</span>
              <span className="px-2 py-0.5 rounded-md bg-[#F7941D] text-white text-[10px] font-bold">Nagad</span>
              <span className="px-2 py-0.5 rounded-md bg-[#8C3494] text-white text-[10px] font-bold">Rocket</span>
              <span className="px-2 py-0.5 rounded-md bg-white/10 text-zinc-200 text-[10px] font-semibold">Visa / MC</span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                COD
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>© 2026 AZRAQ Store. All rights reserved.</span>
          <span>{t('Free Nationwide Delivery on orders over ৳3,000', '৳৩,০০০+ অর্ডারে সারাদেশে ফ্রি ডেলিভারি')}</span>
        </div>
      </div>
    </footer>
  );
}
