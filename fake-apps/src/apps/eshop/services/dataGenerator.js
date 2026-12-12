import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()

let cachedProducts = null
let cachedBanners = null
let cachedCoupons = null
let cachedFlashSale = null

const categoryList = [
  { id: 'phone', name: 'Phones & Digital', emoji: '📱' },
  { id: 'clothing', name: 'Clothing', emoji: '👗' },
  { id: 'beauty', name: 'Beauty', emoji: '💄' },
  { id: 'food', name: 'Food & Fresh', emoji: '🍎' },
  { id: 'home', name: 'Home & Furniture', emoji: '🏠' },
  { id: 'sports', name: 'Sports & Outdoors', emoji: '⚽' },
  { id: 'book', name: 'Books & Stationery', emoji: '📚' },
  { id: 'baby', name: 'Mother & Baby', emoji: '🍼' },
  { id: 'digital', name: 'Computers & Office', emoji: '💻' },
  { id: 'pet', name: 'Pet Supplies', emoji: '🐾' },
]

const brandMap = {
  phone: ['Apple', 'Huawei', 'Xiaomi', 'OPPO', 'vivo', 'Samsung'],
  clothing: ['UNIQLO', 'ZARA', 'H&M', 'Nike', 'Adidas', 'Li-Ning'],
  beauty: ['Estee Lauder', 'Lancome', 'SK-II', 'Shiseido', 'L Oreal', 'Perfect Diary'],
  food: ['Three Squirrels', 'LPPZ', 'BaiCaoWei', 'Miss Fresh', 'Hema', 'HEMA'],
  home: ['IKEA', 'MUJI', 'MUJI', 'QuanYou', 'GuJia', 'Linshi'],
  sports: ['Nike', 'Adidas', 'New Balance', 'Decathlon', 'Li-Ning', 'Anta'],
  book: ['Posts Telecom', 'CITIC Press', 'Commercial Press', 'Mechanical Industry', 'Electronic Industry', 'SanLian'],
  baby: ['Babycare', 'PureCottonEra', 'Huggies', 'Pampers', 'FeiHe', 'Pigeon'],
  digital: ['Lenovo', 'HP', 'Dell', 'ASUS', 'Apple', 'Xiaomi'],
  pet: ['Royal Canin', 'Orijen', 'BiRigi', 'Myfoodie', 'Wanpy', 'Crazy Puppy'],
}

const productNames = {
  phone: ['Flagship Smartphone', '5G Smartphone', 'Ultra-thin Full Screen Phone', 'Dual SIM Phone', 'Gaming Phone', 'Long Battery Life Phone'],
  clothing: ['Cotton T-Shirt', 'Casual Hoodie', 'Slim Fit Jeans', 'Athletic Shorts', 'Lightweight Down Jacket', 'Knit Cardigan'],
  beauty: ['Repair Essence', 'Moisturizing Cream', 'Sunscreen', 'Hydrating Mask', 'Cushion Foundation', 'Long-lasting Lipstick'],
  food: ['Nut Gift Box', 'Fresh Durian', 'Organic Fruit Gift Box', 'Seafood Gift Box', 'Premium Steak', 'Daily Nuts'],
  home: ['Solid Wood Sofa', 'Nordic Desk', 'Smart Robot Vacuum', 'LED Eye Protection Lamp', 'Memory Foam Mattress', 'Simple Storage Cabinet'],
  sports: ['Running Shoes', 'Yoga Mat Set', 'Sports Water Bottle', 'Gym Gloves', 'Basketball', 'Sports Backpack'],
  book: ['Programming From Beginner to Mastery', 'Time Management Handbook', 'Literary Classics Set', 'Psychology Introduction', 'Principles of Economics', 'General History Reader'],
  baby: ['Baby Diapers', 'Cotton Onesie', 'Baby Bottle Set', 'Baby Walking Shoes', 'Child Safety Seat', 'Stroller'],
  digital: ['Lightweight Laptop', 'Mechanical Keyboard', 'Wireless Mouse', '27-inch Monitor', 'Tablet', 'USB Hub'],
  pet: ['Full Price Cat Food 10kg', 'Cat Tree', 'Dog Leash', 'Cat Litter', 'Pet Water Fountain', 'Dog Chew Toys'],
}

const tagPool = ['New Arrival', 'Hot Item', 'Limited Time Deal', 'Top Rated', 'Best Value', 'Official Flagship', 'Imported', 'Free Shipping', 'Fixed Discount', 'Flash Sale', 'Best Seller', 'Recommended']

const reviewTemplates = [
  { rating: 5, text: 'Very satisfied, quality exceeded expectations, highly recommended!' },
  { rating: 5, text: 'Packaging intact, fast delivery, great product.' },
  { rating: 4, text: 'Overall good, consistent with description, decent value for money.' },
  { rating: 4, text: 'Quality is okay, the color is slightly darker than the picture.' },
  { rating: 5, text: 'Second purchase, quality is as good as always.' },
  { rating: 3, text: 'Just so-so, price is okay but nothing special.' },
  { rating: 5, text: 'Amazing! Friends all say it looks great, already recommended.' },
  { rating: 4, text: 'Received quickly, product similar to description.' },
  { rating: 5, text: 'Great to use, already recommended to everyone around me.' },
  { rating: 3, text: 'Decent, not particularly good but not bad either.' },
]

const bannerTexts = ['Spend $99 get $20 off', 'New Arrivals Limited Time Offer', 'Brand Day Up to 50% Off', 'Selected Items Free Shipping over $99', 'Back to School Sale Spend $300 get $50 off', 'Flash Sale Limited Quantities', 'Members Exclusive Extra 10% Off', 'Cross-shop Spend $200 get $30 off']

function uid () {
  return `esh_${Date.now()}_${randomInt(0, 999_999, sessionRng).toString(36).slice(2, 8)}`
}

function genPrice (max = 9999) {
  const p = sessionRng() * max
  return Math.max(1, Math.round(p * 100) / 100)
}

function genProducts (count = 50) {
  const products = []
  for (let i = 0; i < count; i++) {
    const cat = pickByRng(categoryList, sessionRng)
    const brand = pickByRng(brandMap[cat.id] || [], sessionRng)
    const name = pickByRng(productNames[cat.id] || ['Product'], sessionRng)
    const price = genPrice()
    const origPrice = Math.round(price * (1 + sessionRng() * 0.5) * 100) / 100
    const specs = genSpecs(cat.id)
    products.push({
      id: uid(),
      name: `${brand} ${name}`,
      brand,
      categoryId: cat.id,
      categoryName: cat.name,
      categoryEmoji: cat.emoji,
      price,
      origPrice,
      sales: randomInt(10, 50_000, sessionRng),
      reviews: randomInt(5, 2000, sessionRng),
      rating: (3.5 + sessionRng() * 1.5).toFixed(1),
      stock: randomInt(10, 500, sessionRng),
      tags: shuffleByRng(tagPool, sessionRng).slice(0, randomInt(1, 3, sessionRng)),
      specs,
      photoTone: pickByRng(['#f5e6d3', '#d3e6f5', '#e6d3f5', '#d3f5e6', '#f5d3d3', '#f5f5d3'], sessionRng),
      desc: `${brand} ${name}, premium quality, worth having.`,
    })
  }
  return products
}

function genSpecs (categoryId) {
  const specMap = {
    phone: [{ label: 'Color', values: ['Black', 'White', 'Blue'] }, { label: 'Storage', values: ['128GB', '256GB', '512GB'] }],
    clothing: [{ label: 'Color', values: ['Black', 'White', 'Khaki'] }, { label: 'Size', values: ['S', 'M', 'L', 'XL'] }],
    beauty: [{ label: 'Size', values: ['30ml', '50ml', '100ml'] }],
    food: [{ label: 'Size', values: ['500g', '1kg', 'Gift Box'] }],
    home: [{ label: 'Color', values: ['Natural Wood', 'White', 'Black'] }],
    sports: [{ label: 'Size', values: ['38', '39', '40', '41', '42'] }],
    book: [{ label: 'Edition', values: ['Paperback', 'Hardcover'] }],
    baby: [{ label: 'Size', values: ['S', 'M', 'L'] }],
    digital: [{ label: 'Config', values: ['Standard', 'Premium'] }],
    pet: [{ label: 'Size', values: ['2kg', '5kg', '10kg'] }],
  }
  return specMap[categoryId] || [{ label: 'Spec', values: ['Standard'] }]
}

function genFlashSale (products, count = 4) {
  const picked = shuffleByRng(products, sessionRng).slice(0, Math.min(count, products.length))
  return picked.map(p => {
    const flashStock = randomInt(5, 10, sessionRng)
    // Guarantee flashSold < flashStock so flash-sale items are always available
    // (prevents sold-out disabled buttons that block UI-driven tasks)
    const flashSold = randomInt(0, Math.max(0, flashStock - 2), sessionRng)
    return {
      ...p,
      flashPrice: Math.round(p.price * (0.3 + sessionRng() * 0.4) * 100) / 100,
      flashStock,
      flashSold,
    }
  })
}

function genBanners () {
  const count = randomInt(3, 4, sessionRng)
  const texts = shuffleByRng(bannerTexts, sessionRng).slice(0, count)
  return texts.map(t => ({
    id: uid(),
    text: t,
    color: pickByRng(['#e74c3c', '#e67e22', '#2ecc71', '#3498db', '#9b59b6'], sessionRng),
  }))
}

function genReviews (count = 4) {
  return shuffleByRng(reviewTemplates, sessionRng).slice(0, count).map(r => ({
    ...r,
    user: `User${randomInt(1000, 9999, sessionRng)}`,
    date: `2026-0${randomInt(1, 4, sessionRng)}-${String(randomInt(1, 28, sessionRng)).padStart(2, '0')}`,
  }))
}

function genCoupons (count = 3) {
  const templates = [
    { type: 'fixed', label: '$10 off $100', threshold: 100, value: 10 },
    { type: 'fixed', label: '$30 off $200', threshold: 200, value: 30 },
    { type: 'fixed', label: '$80 off $500', threshold: 500, value: 80 },
    { type: 'percent', label: '10% off coupon', threshold: 50, value: 0.9 },
    { type: 'percent', label: '20% off coupon', threshold: 100, value: 0.8 },
  ]
  return shuffleByRng(templates, sessionRng).slice(0, count).map(t => ({
    id: uid(),
    ...t,
    label: t.label,
    expireAt: new Date(Date.now() + 7 * 24 * 3_600_000).toISOString(),
    used: false,
  }))
}

function getCachedProducts () {
  if (!cachedProducts) {
    cachedProducts = genProducts(50)
  }
  return cachedProducts
}

function getCachedBanners () {
  if (!cachedBanners) {
    cachedBanners = genBanners()
  }
  return cachedBanners
}

function getCachedCoupons () {
  if (!cachedCoupons) {
    cachedCoupons = genCoupons(3)
  }
  return cachedCoupons
}

function getCachedFlashSale () {
  if (!cachedFlashSale) {
    cachedFlashSale = genFlashSale(getCachedProducts(), 4)
  }
  return cachedFlashSale
}

export {
  categoryList,
  getCachedBanners as genBanners,
  getCachedCoupons as genCoupons,
  getCachedFlashSale as genFlashSale,
  getCachedProducts as genProducts,
  genReviews,
  uid,
}
