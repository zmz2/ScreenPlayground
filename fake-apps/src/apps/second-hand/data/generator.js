import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'
const ADJECTIVES = ['Great Deal', 'Brand New', 'Like New', 'Unused', 'Low Price', 'Quick Sale', 'Premium', 'Classic', 'Great Value', 'Rare Find']

const sessionRng = createSessionRng()
const NOUNS = ['Phone', 'Earbuds', 'Books', 'Sneakers', 'Camera', 'Keyboard', 'Monitor', 'Tablet', 'Watch', 'Bag', 'Bike', 'Guitar', 'Speaker', 'Laptop', 'switch', 'Lens']
const CATEGORIES = ['Electronics', 'Fashion', 'Home', 'Sports', 'Books', 'Instruments', 'Other']
const SELLER_NAMES = ['Alex', 'Emma', 'Max', 'Jay', 'Hana', 'Leo', 'Ryan', 'Mia', 'Zack', 'Liam', 'Chris', 'Zoe', 'Kai', 'Lily', 'Charlie', 'Oscar']
const AVATAR_COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9']
const DESC_TEMPLATES = [
  'In good condition, no visible scratches, fully functional.',
  'Barely used, selling due to upgrade.',
  'Original packaging included, all accessories complete, local pickup available.',
  'Personal unused item, selling at a low price.',
  'Like new, well cared for, never repaired or opened.',
  'Like new, only used a few times, fully functional.',
  'Genuine authentic product, purchase receipt available.',
  'Clearing out during a move, selling cheap.',
  'No longer needed, passing it on to someone who can use it.',
  'Brand new, unopened, bought an extra one by mistake.',
]

function randomPick (arr) {
  return pickByRng(arr, sessionRng)
}

function generateUserId () {
  return `user_${randomInt(1000, 9999)}`
}

function generateNickname () {
  const adj = randomPick(ADJECTIVES)
  const animals = ['Cat', 'Dog', 'Bear', 'Rabbit', 'Deer', 'Fox', 'Whale', 'Eagle', 'Tiger', 'Dragon', 'Crane', 'Ape', 'Orca', 'Dolphin', 'Penguin']
  const animal = randomPick(animals)
  const num = randomInt(1, 999)
  return `${adj}${animal}${num}`
}

function generateAvatarColor () {
  return randomPick(AVATAR_COLORS)
}

function generateCurrentUser () {
  return {
    userId: 'current_user',
    nickname: generateNickname(),
    avatarColor: generateAvatarColor(),
  }
}

function generateProduct (sellerId, sellerName, excludeCurrentUser = false) {
  const adjective = randomPick(ADJECTIVES)
  const noun = randomPick(NOUNS)
  const category = randomPick(CATEGORIES)
  return {
    id: `prod_${Date.now()}_${randomInt(100, 999)}`,
    title: `${adjective} ${noun}`,
    description: randomPick(DESC_TEMPLATES),
    price: randomInt(1, 9999),
    sellerId,
    sellerName,
    status: 'on_sale',
    category,
    createdAt: Date.now() - randomInt(0, 86_400_000 * 7),
    imageColor: generateAvatarColor(),
  }
}

function generateOtherSellers (count = 8) {
  const sellers = []
  const usedNames = new Set()
  for (let i = 0; i < count; i++) {
    let name
    do {
      name = randomPick(SELLER_NAMES)
    } while (usedNames.has(name))
    usedNames.add(name)
    sellers.push({
      userId: `seller_${randomInt(100, 999)}`,
      nickname: name,
      avatarColor: generateAvatarColor(),
    })
  }
  return sellers
}

function generateInitialProducts (sellers, currentUser, minCount = 8, maxCount = 15) {
  const count = randomInt(minCount, maxCount)
  const products = []
  for (let i = 0; i < count; i++) {
    const seller = randomPick(sellers)
    products.push(generateProduct(seller.userId, seller.nickname))
  }
  return products
}

function generateStoreData () {
  const currentUser = generateCurrentUser()
  const sellers = generateOtherSellers(10)
  const products = generateInitialProducts(sellers, currentUser)
  return {
    products,
    currentUser,
    sellers,
    purchasedList: [],
    comments: [],
    reviews: [],
    bargainRequests: [],
    favorites: [],
    creditScore: 60,
    reports: [],
  }
}

export {
  ADJECTIVES,
  CATEGORIES,
  generateAvatarColor,
  generateCurrentUser,
  generateOtherSellers,
  generateProduct,
  generateStoreData,
  NOUNS,
  randomPick,
}
