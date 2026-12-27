import React from 'react';
import { ShieldCheck, Headphones, RotateCcw, Award } from 'lucide-react';
import { useShop } from '../context/ShopContext';

/**
 * AZRAQ Store — Customer Assurance Strip
 */
export default function BrandValuePanel() {
  const { t } = useShop();

  const trustBadges = [
    {
      icon: ShieldCheck,
      title: t('Secure Payment', 'নিরাপদ পেমেন্ট'),
      subtitle: t('bKash, Nagad, Cards & COD', 'বিকাশ, নগদ, কার্ড ও COD')
    },
    {
      icon: Headphones,
      title: t('Dedicated Support', 'দ্রুত সহায়তা'),
      subtitle: t('WhatsApp concierge daily', 'সরাসরি হোয়াটসঅ্যাপ হেল্পলাইন')
    },
    {
      icon: RotateCcw,
      title: t('Easy Return', 'সহজ রিটার্ন'),
      subtitle: t('7-Day replacement policy', '৭ দিনের রিপ্লেসমেন্ট সুবিধা')
    },
    {
      icon: Award,
      title: t('Verified Quality', 'সেরা কোয়ালিটি'),
      subtitle: t('Inspected before dispatch', 'ডেলিভারির আগে যাচাইকৃত')
    }
  ];

  return (
    <section
      id="brand-value-ribbon"
      className="w-full select-none rounded-[24px] bg-[#F6F4FE] px-6 sm:px-8 py-6"
    >
      <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 items-center">
        {trustBadges.map((badge, idx) => {
          const Icon = badge.icon;
          return (
            <div
              key={idx}
              className={`flex items-center gap-3.5 ${
                idx !== 0 ? 'lg:border-l lg:border-[#E5DFF9] lg:pl-6' : ''
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-white text-[#7C3AED] flex items-center justify-center shrink-0 shadow-2xs">
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>

              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-bold text-[#111114] truncate leading-tight">
                  {badge.title}
                </h4>
                <p className="text-[11px] text-zinc-500 truncate mt-0.5 font-medium">
                  {badge.subtitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
