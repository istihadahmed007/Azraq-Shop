import { assetUrl } from '../utils/assetUrl';

/**
 * Unified Studio Visuals & Bilingual Metadata for ALL 17 active AZRAQ Categories.
 * Used across BrowseByCategoriesSection, CollectionsPage, and CollectionDetailPage
 * so every category displays cohesive studio-lit artwork on #F6F4FE surfaces.
 */
export const CATEGORY_VISUALS = {
  'gadgets-it-accessories': {
    image: '/images/editorial/cat-gadgets.jpg',
    titleEn: 'Gadgets & Tech',
    titleBn: 'গ্যাজেটস ও টেক',
    descEn: 'Audio gear, GaN chargers & smart everyday accessories.',
    descBn: 'অডিও গ্যাজেট, ফাস্ট চার্জার ও স্মার্ট অ্যাক্সেসরিজ।'
  },
  'men-clothing': {
    image: '/images/editorial/cat-fashion.jpg',
    titleEn: 'Men Fashion',
    titleBn: 'মেনস ফ্যাশন',
    descEn: 'Trendy outfits, punjabis & daily wear for modern style.',
    descBn: 'আধুনিক পাঞ্জাবি, কো-অর্ড ও দৈনন্দিন ফ্যাশন কালেকশন।',
    isDefaultHighlight: true
  },
  'health-beauty': {
    image: '/images/editorial/cat-beauty.jpg',
    titleEn: 'Health & Beauty',
    titleBn: 'হেলথ ও বিউটি',
    descEn: 'Verified skincare, haircare & daily grooming essentials.',
    descBn: 'আসল স্কিনকেয়ার, হেয়ারকেয়ার ও গ্রুমিং পণ্য।'
  },
  'home-lifestyle': {
    image: '/images/editorial/cat-home.jpg',
    titleEn: 'Home & Lifestyle',
    titleBn: 'হোম ও লাইফস্টাইল',
    descEn: 'Minimal lamps, aroma diffusers & home organizers.',
    descBn: 'আধুনিক হোম ডেকোর, ল্যাম্প ও লাইফস্টাইল সামগ্রী।'
  },
  'kitchen-appliances': {
    image: '/images/editorial/cat-kitchen.jpg',
    titleEn: 'Kitchen Appliances',
    titleBn: 'কিচেন অ্যাপ্লায়েন্স',
    descEn: 'Electric multicookers, kettles & smart kitchen tools.',
    descBn: 'মাল্টিকুকার, কেটলি ও আধুনিক রান্নাঘরের সরঞ্জাম।'
  },
  'jewelries-accessories': {
    image: '/images/editorial/cat-jewelry.jpg',
    titleEn: 'Jewelry & Acc.',
    titleBn: 'জুয়েলারি ও অ্যাক্সেসরিজ',
    descEn: 'Minimalist pendants, pearl accents & giftable sets.',
    descBn: 'আকর্ষণীয় পেন্ডেন্ট, পার্ল ও প্রতিদিনের জুয়েলারি।'
  },
  'sports-kids': {
    image: '/images/editorial/cat-sports.jpg',
    titleEn: 'Sports & Kids',
    titleBn: 'স্পোর্টস ও কিডস',
    descEn: 'Badminton rackets, fitness gear & active essentials.',
    descBn: 'ব্যাডমিন্টন র‍্যাকেট, ফিটনেস ও কিডস গিয়ার।'
  },
  'baby-mom': {
    image: '/images/editorial/cat-baby.jpg',
    titleEn: 'Baby & Mom',
    titleBn: 'বেবি ও মম',
    descEn: 'Gentle feeding bottles, organic care & nursery essentials.',
    descBn: 'বেবি ফিডিং, কেয়ার ও মা-শিশুর প্রয়োজনীয় সামগ্রী।'
  },
  'couple-combo': {
    image: '/images/editorial/cat-couple.jpg',
    titleEn: 'Couple Combo',
    titleBn: 'কাপল কম্বো',
    descEn: 'Matching watches, curated duo sets & gift bundles.',
    descBn: 'ম্যাচিং ঘড়ি ও আকর্ষণীয় কাপল গিফট কম্বো।'
  },
  'personal-wellness': {
    image: '/images/editorial/cat-wellness.jpg',
    titleEn: 'Personal Wellness',
    titleBn: 'পার্সোনাল ওয়েলনেস',
    descEn: 'Aromatherapy, massage tools & mindful daily care.',
    descBn: 'অ্যারোমাথেরাপি, ম্যাসাজ ও দৈনন্দিন ওয়েলনেস পণ্য।'
  },
  'men-accessories': {
    image: '/images/editorial/cat-men-acc.jpg',
    titleEn: 'Men Accessories',
    titleBn: 'মেনস অ্যাক্সেসরিজ',
    descEn: 'Leather wallets, sleek watches & refined essentials.',
    descBn: 'ওয়ালেট, ঘড়ি এবং ছেলেদের আধুনিক অ্যাক্সেসরিজ।'
  },
  'gifts': {
    image: '/images/editorial/cat-gifts.jpg',
    titleEn: 'Gifts',
    titleBn: 'গিফটস',
    descEn: 'Thoughtful curated gift boxes for every occasion.',
    descBn: 'যেকোনো উৎসব ও উপলক্ষের জন্য বাছাইকৃত গিফট বক্স।'
  },
  'consumer-electronics': {
    image: '/images/editorial/cat-electronics.jpg',
    titleEn: 'Electronics',
    titleBn: 'ইলেকট্রনিক্স',
    descEn: 'Smart speakers, portable power & home electronics.',
    descBn: 'স্মার্ট স্পিকার, পাওয়ার ও হোম ইলেকট্রনিক্স।'
  },
  'soap-fragrance': {
    image: '/images/editorial/cat-fragrance.jpg',
    titleEn: 'Soap & Fragrance',
    titleBn: 'সাবান ও পারফিউম',
    descEn: 'Signature perfumes, mists & botanical artisan soaps.',
    descBn: 'দীর্ঘস্থায়ী পারফিউম ও অর্গানিক সাবান কালেকশন।'
  },
  'winter-collection': {
    image: '/images/editorial/cat-winter.jpg',
    titleEn: 'Winter Collection',
    titleBn: 'উইন্টার কালেকশন',
    descEn: 'Cozy knitwear, hoodies & seasonal warmth essentials.',
    descBn: 'হুডি, নিটওয়্যার ও শীতের আরামদায়ক পোশাক।'
  },
  'drop-shoulder-t-shirt': {
    image: '/images/editorial/cat-tshirt.jpg',
    titleEn: 'Drop Shoulder Tee',
    titleBn: 'ড্রপ শোল্ডার টি-শার্ট',
    descEn: 'Heavyweight oversized streetwear cotton tees.',
    descBn: 'প্রিমিয়াম কটন ওভারসাইজড ড্রপ-শোল্ডার টি-শার্ট।'
  },
  'sunglass-collection': {
    image: '/images/editorial/cat-sunglasses.jpg',
    titleEn: 'Sunglasses',
    titleBn: 'সানগ্লাস কালেকশন',
    descEn: 'UV-protected polarized shades & classic frames.',
    descBn: 'UV-প্রটেক্টেড পোলারাইজড ও মডার্ন সানগ্লাস।'
  }
};

/**
 * Returns the resolved studio image URL for any collection slug,
 * falling back gracefully to the collection's own cover_image if unknown.
 */
export function getCategoryStudioImage(collection) {
  if (!collection) return assetUrl('/images/editorial/cat-home.jpg');
  const visual = CATEGORY_VISUALS[collection.slug];
  if (visual?.image) {
    return assetUrl(visual.image);
  }
  return collection.cover_image || collection.image_url || collection.fallback_image || assetUrl('/images/editorial/cat-home.jpg');
}
