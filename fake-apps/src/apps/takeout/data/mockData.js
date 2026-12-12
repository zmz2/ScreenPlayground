export const merchants = [
  {
    id: 'm_001',
    name: 'Jiangnan Kitchen',
    subtitle: 'Slow-cooked home-style comfort food',
    cuisines: ['Jiangzhe', 'Home Style'],
    rating: 4.8,
    monthlySales: 1623,
    price: { minOrder: 20, average: 'Avg 28' },
    delivery: {
      fee: 3.5,
      eta: '28-38',
      mode: 'Platform Delivery',
    },
    distance: 1.1,
    badges: ['New User -10', 'Spend 30 -12'],
    tags: ['Freshly Cooked', 'Late Night'],
    cover:
      'https://images.unsplash.com/photo-1555243896-c709bfa0b564?auto=format&fit=crop&w=800&q=80',
    open: true,
    sellingPoints: ['Fresh Fast Food', 'Late Night Orders'],
    priceBand: 'Avg 20-35',
    categories: ['Hot', 'Jiangnan Dishes', 'Signature Combo', 'Drinks & Snacks'],
  },
  {
    id: 'm_002',
    name: 'Sichuan Storm',
    subtitle: 'Spicy Sichuan hotpot combos',
    cuisines: ['Sichuan', 'Hotpot'],
    rating: 4.6,
    monthlySales: 2087,
    price: { minOrder: 38, average: 'Avg 45' },
    delivery: {
      fee: 5,
      eta: '35-45',
      mode: 'Express Delivery',
    },
    distance: 2.3,
    badges: ['Order & Get Coupon', '2nd Item Half Price'],
    tags: ['Customizable Broth', 'DIY Condiments'],
    cover:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    open: true,
    sellingPoints: ['Spicy Broth', 'Combo Options'],
    priceBand: 'Avg 40-60',
    categories: ['Hot', 'Signature Broth', 'Popular Dishes', 'Drinks & Main'],
  },
  {
    id: 'm_003',
    name: 'North Shore Light Eatery',
    subtitle: 'Light salads and nourishing warm soups',
    cuisines: ['Light Food', 'Salad'],
    rating: 4.9,
    monthlySales: 987,
    price: { minOrder: 25, average: 'Avg 32' },
    delivery: {
      fee: 2.5,
      eta: '22-30',
      mode: 'Platform Delivery',
    },
    distance: 0.8,
    badges: ['Low Calorie Picks', 'Spend 40 Get Soup'],
    tags: ['Low Fat Options', 'Afternoon Tea'],
    cover:
      'https://images.unsplash.com/photo-1528715471579-d1bcf0ba5e83?auto=format&fit=crop&w=800&q=80',
    open: true,
    sellingPoints: ['Low Fat Light', 'Daily Fresh Veggies'],
    priceBand: 'Avg 25-40',
    categories: ['Hot', 'Energy Bowls', 'Warm Soup Salads', 'Drinks & Desserts'],
  },
]

export const merchantMenus = {
  m_001: {
    id: 'm_001',
    name: 'Jiangnan Kitchen',
    description: 'Jiangnan-style eatery featuring home-style dishes and soups',
    delivery: {
      fee: 3.5,
      eta: '28-38',
      mode: 'Platform Delivery',
    },
    packageFee: 2,
    promotions: [
      { id: 'pm_1', text: 'Spend 30 -12', threshold: 30, discount: 12 },
      { id: 'pm_2', text: 'Spend 55 -18', threshold: 55, discount: 18 },
    ],
    categories: [
      {
        id: 'hot',
        name: 'Hot',
        products: [
          {
            id: 'p_braised_pork',
            name: 'Secret Braised Pork',
            subtitle: 'Slow-cooked flavorful home-style pork',
            slogan: 'Signature Must-Try',
            flavorTags: ['Mild Sweet', 'Soy Sauce'],
            monthlySales: 386,
            rating: 98,
            image:
              'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=80',
            skus: [
              { id: 'sku_braised_pork_s', spec: 'Small', price: 32 },
              { id: 'sku_braised_pork_l', spec: 'Large', price: 45 },
            ],
            options: [
              {
                id: 'opt_spicy_level',
                name: 'Spice Level',
                type: 'single',
                required: true,
                values: ['Not Spicy', 'Mild', 'Medium'],
              },
              {
                id: 'opt_addons',
                name: 'Add-ons',
                type: 'multi',
                required: false,
                values: [
                  { name: 'Quail Eggs', price: 3 },
                  { name: 'Potato', price: 2 },
                  { name: 'Enoki Mushrooms', price: 3 },
                ],
              },
            ],
          },
          {
            id: 'p_soup',
            name: 'Pickled Vegetable Yellow Croaker Soup',
            subtitle: 'Fresh and light Jiangnan warming soup',
            slogan: 'Warming Soup',
            flavorTags: ['Savory', 'Low Fat'],
            monthlySales: 245,
            rating: 97,
            image:
              'https://images.unsplash.com/photo-1612872087720-bb876e2e67a3?auto=format&fit=crop&w=800&q=80',
            skus: [
              { id: 'sku_soup_default', spec: 'Regular', price: 26 },
            ],
            options: [
              {
                id: 'opt_temp',
                name: 'Temperature',
                type: 'single',
                required: true,
                values: ['Room Temp', 'Heated'],
              },
            ],
          },
        ],
      },
      {
        id: 'combo',
        name: 'Signature Combo',
        products: [
          {
            id: 'p_combo',
            name: 'Couple Jiangnan Combo',
            subtitle: 'Two meat dishes + one vegetable with rice and drink',
            slogan: 'Perfect for After Work',
            flavorTags: ['Abundant', 'Not Greasy'],
            monthlySales: 128,
            rating: 96,
            image:
              'https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&w=800&q=80',
            skus: [
              { id: 'sku_combo_default', spec: 'Standard', price: 68 },
            ],
            options: [
              {
                id: 'opt_rice',
                name: 'Main Carb',
                type: 'single',
                required: true,
                values: ['Steamed Rice', 'Hand-pulled Noodles'],
              },
              {
                id: 'opt_drink',
                name: 'Drinks',
                type: 'single',
                required: false,
                values: [
                  { name: 'Osmanthus Plum Drink', price: 0 },
                  { name: 'Fresh Soy Milk', price: 2 },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  m_002: {
    id: 'm_002',
    name: 'Sichuan Storm',
    description: 'Sichuan-style restaurant featuring spicy hotpot with customizable broth',
    delivery: {
      fee: 5,
      eta: '35-45',
      mode: 'Express Delivery',
    },
    packageFee: 3,
    promotions: [
      { id: 'pm_3', text: 'Spend 60 -20', threshold: 60, discount: 20 },
      { id: 'pm_4', text: '2nd Item Half Price', threshold: 0, discount: 0 },
    ],
    categories: [
      {
        id: 'hot',
        name: 'Hot',
        products: [
          {
            id: 'p_hotpot',
            name: 'Tomato Yin-Yang Pot',
            subtitle: 'Fresh tomato meets spicy broth',
            slogan: 'Family Friendly',
            flavorTags: ['Tomato', 'Mild Spicy'],
            monthlySales: 468,
            rating: 95,
            image:
              'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
            skus: [
              { id: 'sku_hotpot_s', spec: 'Small Pot', price: 58 },
              { id: 'sku_hotpot_l', spec: 'Large Pot', price: 88 },
            ],
            options: [
              {
                id: 'opt_spicy_level',
                name: 'Spice Level',
                type: 'single',
                required: true,
                values: ['Mild', 'Medium', 'Extra Spicy'],
              },
              {
                id: 'opt_broth',
                name: 'Broth Pairing',
                type: 'multi',
                required: false,
                values: [
                  { name: 'Tallow Red Broth', price: 0 },
                  { name: 'Mushroom Broth', price: 0 },
                  { name: 'Tomato Broth', price: 0 },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'sides',
        name: 'Popular Dishes',
        products: [
          {
            id: 'p_duck_blood',
            name: 'Bashu Duck Blood',
            subtitle: 'Smooth and flavorful duck blood dish',
            slogan: 'Hotpot Best Companion',
            flavorTags: ['Spicy', 'Savory'],
            monthlySales: 365,
            rating: 97,
            image:
              'https://images.unsplash.com/photo-1533777168198-1181c59e9f12?auto=format&fit=crop&w=800&q=80',
            skus: [
              { id: 'sku_duck_blood', spec: 'Regular', price: 22 },
            ],
            options: [],
          },
        ],
      },
    ],
  },
  m_003: {
    id: 'm_003',
    name: 'North Shore Light Eatery',
    description: 'Low-fat light food featuring energy bowls and cold-pressed juice',
    delivery: {
      fee: 2.5,
      eta: '22-30',
      mode: 'Platform Delivery',
    },
    packageFee: 1.5,
    promotions: [
      { id: 'pm_5', text: 'Spend 40 -8', threshold: 40, discount: 8 },
    ],
    categories: [
      {
        id: 'hot',
        name: 'Hot',
        products: [
          {
            id: 'p_salad',
            name: 'Grilled Chicken Energy Bowl',
            subtitle: 'Grain and grilled chicken combo, all-day energy',
            slogan: 'Light Yet Satisfying',
            flavorTags: ['Low Fat', 'Sweet & Sour'],
            monthlySales: 295,
            rating: 99,
            image:
              'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
            skus: [
              { id: 'sku_salad', spec: 'Standard Bowl', price: 36 },
            ],
            options: [
              {
                id: 'opt_dressing',
                name: 'Dressing',
                type: 'single',
                required: true,
                values: ['Caesar Dressing', 'Lemon Vinaigrette'],
              },
              {
                id: 'opt_addons',
                name: 'Add-ons',
                type: 'multi',
                required: false,
                values: [
                  { name: 'Avocado', price: 4 },
                  { name: 'Fried Egg', price: 3 },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'soups',
        name: 'Warm Soup Salads',
        products: [
          {
            id: 'p_soup_light',
            name: 'Tomato Beef Soup',
            subtitle: 'Sweet tomato meets savory beef',
            slogan: 'Warming Light Soup',
            flavorTags: ['Refreshing', 'High Protein'],
            monthlySales: 135,
            rating: 95,
            image:
              'https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=800&q=80',
            skus: [
              { id: 'sku_light_soup', spec: 'Regular', price: 26 },
            ],
            options: [],
          },
        ],
      },
    ],
  },
}

export const addresses = [
  {
    id: 'addr_home',
    label: 'Home',
    contact: 'Li Lei 138****1234',
    detail: 'Building 2, Unit 502, 100 Century Avenue, Pudong New Area',
    tag: 'Default',
  },
  {
    id: 'addr_office',
    label: 'Office',
    contact: 'Li Lei 138****1234',
    detail: 'Building 5, 12F, Lujiazui Software Park',
  },
]

export const coupons = [
  {
    id: 'cp_20251007',
    name: 'Spend 50 -8',
    description: 'For Jiangnan Kitchen only',
    threshold: 50,
    discount: 8,
    merchantId: 'm_001',
  },
  {
    id: 'cp_light',
    name: 'Light Food 5 Off',
    description: 'For low-calorie light food',
    threshold: 35,
    discount: 5,
    merchantId: 'm_003',
  },
]
