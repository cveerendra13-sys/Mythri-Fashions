import { Category, FabricType, Occasion, Product, ProductColor } from './models';

/**
 * Builds an image URL. Accepts an Unsplash photo id, or your own image
 * (a full `https://…` URL or a path like `/products/saree-1.jpg` in /public).
 */
export function img(id: string, w = 600, extra = ''): string {
  if (id.startsWith('http') || id.startsWith('/')) return id;
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75${extra}`;
}

export function productImg(p: { image: string; crop?: string | null }, w = 600): string {
  return img(p.image, w, p.crop ?? '');
}

/* Photos (Unsplash, free licence) — replace with your own product shoots any time. */
const PH = {
  redSilkTemple: '1618901185975-d59f7091bcfe',
  redSilkTree: '1617627143750-d86bc21e42bb',
  purpleBanarasi: '1610030469983-98e550d6193c',
  mintTissue: '1609748340041-f5d61e061ebc',
  blackPrint: '1769275061721-bb6439d24ebc',
  ivoryLehenga: '1583391733956-3750e0ff4e8b',
  mustardKurti: '1605763240000-7e93b172d754',
  emeraldSuit: '1597983073493-88cd35cf93b0',
};
const ZOOM_TOP = '&crop=focalpoint&fp-x=0.5&fp-y=0.35&fp-z=1.5';
const ZOOM_MID = '&crop=focalpoint&fp-x=0.5&fp-y=0.55&fp-z=1.4';

const C = {
  red: { name: 'Vermilion Red', hex: '#c0262d' },
  maroon: { name: 'Maroon', hex: '#7b1e3a' },
  gold: { name: 'Gold', hex: '#c99a3b' },
  ivory: { name: 'Ivory', hex: '#f3ead8' },
  purple: { name: 'Royal Purple', hex: '#5b2a6e' },
  mint: { name: 'Mint', hex: '#a9cdb8' },
  sage: { name: 'Sage Green', hex: '#8aa58a' },
  black: { name: 'Black', hex: '#1d1d1f' },
  indigo: { name: 'Indigo', hex: '#2e3a6e' },
  mustard: { name: 'Mustard', hex: '#d8a31a' },
  emerald: { name: 'Emerald', hex: '#1f7a5a' },
  pink: { name: 'Rani Pink', hex: '#d63b7a' },
  peach: { name: 'Peach', hex: '#f2b49b' },
} satisfies Record<string, ProductColor>;

const SAREE = ['Free Size'];
const STITCHED = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const CATEGORIES: Category[] = [
  { key: 'sarees', label: 'Sarees', blurb: 'Banarasi, tissue & printed sarees', image: PH.purpleBanarasi },
  { key: 'bridal', label: 'Bridal Collection', blurb: 'Kanchipuram & pattu silks for your big day', image: PH.redSilkTemple },
  { key: 'lehengas', label: 'Lehengas', blurb: 'Chikankari & embroidered lehenga sets', image: PH.ivoryLehenga },
  { key: 'suits', label: 'Suits & Anarkalis', blurb: 'Salwar suits, kurta sets & anarkalis', image: PH.emeraldSuit },
  { key: 'kurtis', label: 'Kurtis', blurb: 'Everyday embroidered & printed kurtis', image: PH.mustardKurti },
];

export const OCCASIONS: { key: Occasion; label: string; image: string; crop?: string }[] = [
  { key: 'wedding', label: 'Wedding', image: PH.redSilkTemple, crop: ZOOM_TOP },
  { key: 'festive', label: 'Festive', image: PH.purpleBanarasi, crop: ZOOM_TOP },
  { key: 'party', label: 'Party', image: PH.ivoryLehenga, crop: ZOOM_TOP },
  { key: 'daily', label: 'Daily Wear', image: PH.mustardKurti, crop: ZOOM_TOP },
];

export const FABRICS: FabricType[] = ['Silk', 'Banarasi', 'Tissue', 'Chanderi', 'Georgette', 'Cotton'];

export const BUDGETS = [
  { label: 'Kurtis', price: 1999, image: PH.mustardKurti, query: { category: 'kurtis', max: 1999 } },
  { label: 'Suit Sets', price: 4999, image: PH.emeraldSuit, query: { category: 'suits', max: 4999 } },
  { label: 'Sarees', price: 7999, image: PH.mintTissue, query: { category: 'sarees', max: 7999 } },
  { label: 'Bridal Silks', price: 19999, image: PH.redSilkTree, query: { category: 'bridal', max: 19999 } },
];

export const PRODUCTS: Product[] = [
  { id: 1, name: 'Kanchipuram Bridal Pattu Saree', category: 'bridal', occasions: ['wedding'], fabricType: 'Silk', price: 18999, mrp: 24999, rating: 4.9, reviews: 186, image: PH.redSilkTemple, colors: [C.red, C.gold], sizes: SAREE, tags: ['bestseller'], fabric: 'Pure mulberry silk with real zari border, with unstitched blouse piece', description: 'A heirloom Kanchipuram pattu saree in vermilion red with a rich gold zari border and pallu — handwoven by master weavers for the most important day of your life.' },
  { id: 2, name: 'Vermilion Silk Saree with Zari Buttis', category: 'bridal', occasions: ['wedding', 'festive'], fabricType: 'Silk', price: 12499, mrp: 15999, rating: 4.8, reviews: 214, image: PH.redSilkTree, colors: [C.red, C.pink], sizes: SAREE, tags: ['bestseller', 'sale'], fabric: 'Soft silk with zari buttis, with contrast blouse piece', description: 'Classic red silk saree scattered with gold zari buttis and a contrast pink blouse. Perfect for weddings, receptions and puja.' },
  { id: 3, name: 'Royal Purple Banarasi Saree', category: 'sarees', occasions: ['festive', 'wedding'], fabricType: 'Banarasi', price: 6999, mrp: 8999, rating: 4.7, reviews: 156, image: PH.purpleBanarasi, colors: [C.purple, C.gold], sizes: SAREE, tags: ['new'], fabric: 'Banarasi silk blend with woven motifs', description: 'Regal purple Banarasi with intricate woven gold motifs and a black contrast blouse — made to turn heads at every celebration.' },
  { id: 4, name: 'Mint Tissue Silk Saree', category: 'sarees', occasions: ['party', 'festive'], fabricType: 'Tissue', price: 5499, mrp: 6999, rating: 4.6, reviews: 92, image: PH.mintTissue, colors: [C.mint, C.gold], sizes: SAREE, tags: ['new'], fabric: 'Tissue silk with gold zari weave', description: 'A shimmering mint tissue saree with delicate gold weaving and an olive blouse. Light, elegant and effortlessly festive.' },
  { id: 5, name: 'Black Ajrakh Print Saree', category: 'sarees', occasions: ['daily', 'party'], fabricType: 'Cotton', price: 2499, mrp: 3299, rating: 4.5, reviews: 121, image: PH.blackPrint, colors: [C.black, C.ivory], sizes: SAREE, tags: ['sale'], fabric: 'Handblock printed mul cotton', description: 'Hand-block printed Ajrakh saree in black and ivory — breathable mul cotton for office, college and everyday elegance.' },
  { id: 6, name: 'Ivory Chikankari Lehenga Set', category: 'lehengas', occasions: ['party', 'wedding'], fabricType: 'Georgette', price: 14999, mrp: 18999, rating: 4.8, reviews: 74, image: PH.ivoryLehenga, colors: [C.ivory, C.peach], sizes: STITCHED, tags: ['bestseller', 'new'], fabric: 'Georgette with Lucknowi chikankari, net dupatta', description: 'Dreamy ivory lehenga with hand-done Lucknowi chikankari, a flowing kalidar skirt and sheer dupatta — ideal for sangeet, mehendi and receptions.' },
  { id: 7, name: 'Pearl White Anarkali Gown', category: 'suits', occasions: ['party', 'festive'], fabricType: 'Georgette', price: 6499, mrp: 7999, rating: 4.6, reviews: 58, image: PH.ivoryLehenga, crop: ZOOM_TOP, colors: [C.ivory], sizes: STITCHED, tags: ['new'], fabric: 'Georgette with thread work, with dupatta', description: 'Floor-length anarkali in pearl white with delicate thread embroidery and a matching dupatta.' },
  { id: 8, name: 'Mustard Embroidered Kurti', category: 'kurtis', occasions: ['daily', 'festive'], fabricType: 'Cotton', price: 1899, mrp: 2499, rating: 4.5, reviews: 321, image: PH.mustardKurti, colors: [C.mustard, C.emerald], sizes: STITCHED, tags: ['bestseller'], fabric: 'Cotton rayon with hand embroidery', description: 'Sunshine mustard A-line kurti with hand-embroidered florals — everyday comfort with a festive touch.' },
  { id: 9, name: 'Emerald Printed Suit with Dupatta', category: 'suits', occasions: ['festive', 'daily'], fabricType: 'Cotton', price: 3299, mrp: 4299, rating: 4.6, reviews: 187, image: PH.emeraldSuit, colors: [C.emerald, C.pink], sizes: STITCHED, tags: ['sale'], fabric: 'Pure cotton kurta & pants, mulmul dupatta', description: 'A vibrant printed kurta set paired with an emerald mulmul dupatta — breathable, bright and perfect for festive days.' },
  { id: 10, name: 'Temple Border Kanjeevaram Saree', category: 'bridal', occasions: ['wedding'], fabricType: 'Silk', price: 21999, mrp: 27999, rating: 4.9, reviews: 64, image: PH.redSilkTemple, crop: ZOOM_MID, colors: [C.red, C.maroon], sizes: SAREE, tags: ['new'], fabric: 'Pure Kanjeevaram silk with temple border, silk-mark certified', description: 'A temple-border Kanjeevaram with korvai weaving and a grand pallu — a true heirloom for brides who love tradition.' },
  { id: 11, name: 'Purple Zari Border Silk Saree', category: 'sarees', occasions: ['festive'], fabricType: 'Silk', price: 7999, mrp: 9999, rating: 4.6, reviews: 83, image: PH.purpleBanarasi, crop: ZOOM_MID, colors: [C.purple], sizes: SAREE, tags: ['sale'], fabric: 'Art silk with broad zari border', description: 'Deep purple silk saree with a broad zari border — rich, graceful and festival-ready.' },
  { id: 12, name: 'Sage Green Chanderi Saree', category: 'sarees', occasions: ['daily', 'party'], fabricType: 'Chanderi', price: 3999, mrp: 4999, rating: 4.4, reviews: 67, image: PH.mintTissue, crop: ZOOM_MID, colors: [C.sage, C.mint], sizes: SAREE, tags: [], fabric: 'Chanderi silk-cotton with gold buttis', description: 'Feather-light Chanderi saree in sage green with tiny gold buttis — understated elegance for day events.' },
  { id: 13, name: 'Mustard Festive Kurta Set', category: 'suits', occasions: ['festive'], fabricType: 'Chanderi', price: 3799, mrp: 4799, rating: 4.5, reviews: 96, image: PH.mustardKurti, crop: ZOOM_MID, colors: [C.mustard], sizes: STITCHED, tags: ['new'], fabric: 'Chanderi kurta with cotton pants & dupatta', description: 'Three-piece mustard kurta set with embroidered yoke, straight pants and a sheer dupatta.' },
  { id: 14, name: 'Printed Cotton Straight Kurti', category: 'kurtis', occasions: ['daily'], fabricType: 'Cotton', price: 1299, mrp: 1699, rating: 4.3, reviews: 205, image: PH.emeraldSuit, crop: ZOOM_TOP, colors: [C.pink, C.emerald], sizes: STITCHED, tags: ['sale'], fabric: '100% cotton', description: 'Easy straight-cut printed kurti for daily wear — pairs with leggings, palazzos or jeans.' },
  { id: 15, name: 'Peach Blush Lehenga with Dupatta', category: 'lehengas', occasions: ['wedding', 'party'], fabricType: 'Georgette', price: 16999, mrp: 21999, rating: 4.7, reviews: 41, image: PH.ivoryLehenga, crop: ZOOM_MID, colors: [C.peach, C.ivory], sizes: STITCHED, tags: [], fabric: 'Georgette lehenga, net dupatta with sequin work', description: 'Soft peach lehenga with tonal sequin work — a dreamy pick for bridesmaids and engagement ceremonies.' },
  { id: 16, name: 'Indigo Handblock Cotton Saree', category: 'sarees', occasions: ['daily'], fabricType: 'Cotton', price: 1999, mrp: 2599, rating: 4.4, reviews: 88, image: PH.blackPrint, crop: ZOOM_MID, colors: [C.indigo, C.black], sizes: SAREE, tags: ['new'], fabric: 'Handblock printed cotton', description: 'Breezy indigo handblock cotton saree — your go-to for comfortable, graceful everyday wear.' },
];

export const HERO_SLIDES = [
  { image: PH.redSilkTemple, eyebrow: 'The Bridal Edit 2026', title: 'Heritage in every thread', text: 'Handwoven Kanchipuram & pattu silks for the bride who honours tradition.', cta: 'Shop Bridal', link: '/shop', query: { category: 'bridal' } },
  { image: PH.purpleBanarasi, eyebrow: 'Festive Collection', title: 'Banarasi grace, timeless you', text: 'Royal Banarasi, tissue & Chanderi sarees — up to 30% off this season.', cta: 'Explore Sarees', link: '/shop', query: { category: 'sarees' } },
  { image: PH.ivoryLehenga, eyebrow: 'Sangeet & Reception', title: 'Lehengas that twirl with joy', text: 'Chikankari, sequin & embroidered lehengas made for celebrations.', cta: 'Shop Lehengas', link: '/shop', query: { category: 'lehengas' } },
];

export const INSTAGRAM = [
  { image: PH.redSilkTree, crop: ZOOM_TOP },
  { image: PH.mintTissue },
  { image: PH.emeraldSuit },
  { image: PH.blackPrint },
  { image: PH.mustardKurti, crop: ZOOM_TOP },
  { image: PH.purpleBanarasi, crop: ZOOM_MID },
];

export const TESTIMONIALS = [
  { name: 'Lakshmi R.', city: 'Bengaluru', text: 'My Kanchipuram bridal saree was even more beautiful in person. The zari is rich and the packaging felt like a gift!', rating: 5 },
  { name: 'Ananya P.', city: 'Hyderabad', text: 'The chikankari lehenga fit beautifully for my sangeet. The WhatsApp team helped me pick the right size — lovely experience.', rating: 5 },
  { name: 'Priya S.', city: 'Chennai', text: 'Love the kurtis! Fabric is soft and breathable. Easy returns made exchanging sizes so simple.', rating: 4 },
  { name: 'Sneha K.', city: 'Mumbai', text: 'The Banarasi saree is stunning and the blouse piece matched perfectly. Got so many compliments at Diwali.', rating: 5 },
  { name: 'Meera V.', city: 'Pune', text: 'Great quality cotton sarees at fair prices. The Ajrakh print is my new office favourite.', rating: 4 },
];
