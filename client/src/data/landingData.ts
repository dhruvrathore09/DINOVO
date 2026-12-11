export interface FeatureItem {
  id: string;
  title: string;
  description: string;
  tag: string;
}

export interface DemoMenuItem {
  id: string;
  category: 'Starters' | 'Main Course' | 'Indian Breads' | 'Beverages';
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  badge?: string;
}

export const FEATURES_LIST: FeatureItem[] = [
  {
    id: 'dashboard',
    title: 'Smart Restaurant Dashboard',
    description:
      'Monitor active tables, menu updates, customer reviews, and digital order activity when enabled—without fabricated metrics.',
    tag: 'Operations',
  },
  {
    id: 'menu',
    title: 'Digital Menu Management',
    description:
      'Add dishes, update prices, toggle item availability, mark veg/non-veg labels, and organize categories in seconds.',
    tag: 'Menu Control',
  },
  {
    id: 'qr-tables',
    title: 'QR Table Management',
    description:
      'Generate one unique, secure QR code per table plus an optional general restaurant QR—without reprinting when prices change.',
    tag: 'Table QRs',
  },
  {
    id: 'offline-menu',
    title: 'Offline Digital Menu',
    description:
      'Customers can reopen a previously loaded menu even when dining-room connectivity drops. First-time scans require internet.',
    tag: 'PWA Cache',
  },
  {
    id: 'manual-ordering',
    title: 'Manual Waiter Ordering',
    description:
      'Customers browse the digital menu at their table and place orders directly with your waiter—no POS or computer needed.',
    tag: 'Mode A',
  },
  {
    id: 'online-ordering',
    title: 'Online Ordering',
    description:
      'Optionally enable cart, bill summary, and table-linked digital ordering directly from the same customer menu interface.',
    tag: 'Mode B',
  },
  {
    id: 'loyalty',
    title: 'Customer Loyalty & Streaks',
    description:
      'Build restaurant-specific loyalty points, visit streaks, and reward milestones without forcing customers to install an app.',
    tag: 'Retention',
  },
  {
    id: 'reviews',
    title: 'Reviews & Feedback',
    description:
      'Collect dining ratings and written feedback directly from the table menu and respond from your owner dashboard.',
    tag: 'Engagement',
  },
  {
    id: 'ai-analytics',
    title: 'AI Business Analytics',
    description:
      'Turn recorded orders, popular menu items, and customer reviews into clear, data-grounded business recommendations.',
    tag: 'Insights',
  },
  {
    id: 'staff',
    title: 'Staff Management',
    description:
      'Configure Manager, Cashier, and Restaurant Staff permissions inside your owner dashboard when your team grows.',
    tag: 'Team',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Register Your Restaurant',
    description: 'Create your restaurant account and add basic details.',
  },
  {
    step: '02',
    title: 'Set Up Your Menu',
    description: 'Add categories, food items, descriptions, images and prices.',
  },
  {
    step: '03',
    title: 'Generate Table QR Codes',
    description: 'Generate one unique QR code per table, with an optional general restaurant QR.',
  },
  {
    step: '04',
    title: 'Let Customers Explore',
    description:
      "Customers scan, browse the digital menu and order through waiters or online, depending on the restaurant's chosen mode.",
  },
];

export const WHY_DINOVO_POINTS = [
  'Reduce dependence on printed menus and expensive reprints.',
  'Update prices, dishes, and item availability easily anytime.',
  'Support traditional waiter-based ordering with zero extra hardware.',
  'Offer optional online ordering when your restaurant is ready.',
  'Allow customers to browse previously cached menus offline.',
  'Improve customer engagement through reviews and interactive waiting experiences.',
  'Build restaurant-specific loyalty points and visit streaks.',
  'Understand restaurant performance through actual available business data.',
];

export const DEMO_MENU_ITEMS: DemoMenuItem[] = [
  {
    id: 'paneer-tikka',
    category: 'Starters',
    name: 'Smoked Paneer Tikka',
    description: 'Char-grilled cottage cheese marinated in hung curd, Kashmiri chilli, and ajwain.',
    price: 260,
    isVeg: true,
    badge: 'Popular',
  },
  {
    id: 'crispy-corn',
    category: 'Starters',
    name: 'Pepper Crispy Corn',
    description: 'Golden sweet corn kernels tossed with cracked black pepper, spring onion, and lime.',
    price: 210,
    isVeg: true,
  },
  {
    id: 'butter-chicken',
    category: 'Main Course',
    name: 'Classic Butter Chicken',
    description: 'Tandoor-roasted chicken tikka simmered in velvety tomato and fenugreek gravy.',
    price: 360,
    isVeg: false,
    badge: 'Chef Pick',
  },
  {
    id: 'dal-makhani',
    category: 'Main Course',
    name: 'Slow-Simmered Dal Makhani',
    description: 'Black urad lentils slow-cooked overnight with tomato puree and white butter.',
    price: 290,
    isVeg: true,
    badge: 'Recommended',
  },
  {
    id: 'garlic-naan',
    category: 'Indian Breads',
    name: 'Roasted Garlic Naan',
    description: 'Crisp clay-oven flatbread brushed with minced garlic, coriander, and ghee.',
    price: 75,
    isVeg: true,
  },
  {
    id: 'masala-chai',
    category: 'Beverages',
    name: 'Kadak Masala Chai',
    description: 'Freshly brewed Assam tea infused with crushed ginger, green cardamom, and cloves.',
    price: 80,
    isVeg: true,
    badge: 'House Favorite',
  },
];

export const PRICING_PLANS = [
  {
    code: 'free-trial',
    name: 'Free Trial',
    pricePlaceholder: 'Configurable Trial',
    subtitle: 'Try Dinovo with your restaurant menu and table QR setup.',
    highlights: [
      'Digital QR menu & categories',
      'Manual Waiter Ordering mode',
      'Unique table QR preview & setup',
      'Offline menu caching foundation',
    ],
    ctaLabel: 'Start Free Trial',
    featured: false,
  },
  {
    code: 'basic',
    name: 'Basic',
    pricePlaceholder: 'Pricing Configurable',
    subtitle: 'Built for cafés and restaurants replacing printed menus cleanly.',
    highlights: [
      'Unlimited categories & menu items',
      'One unique QR per table + General QR',
      'Reviews & customer feedback',
      'Restaurant-specific loyalty configuration',
    ],
    ctaLabel: 'Choose Basic Plan',
    featured: true,
  },
  {
    code: 'premium',
    name: 'Premium',
    pricePlaceholder: 'Pricing Configurable',
    subtitle: 'Complete operations with online ordering and AI insights.',
    highlights: [
      'Optional Online Ordering & cart checkout',
      'Offers & coupon management',
      'Data-grounded AI Business Analytics',
      'Staff roles & configurable permissions',
    ],
    ctaLabel: 'Choose Premium Plan',
    featured: false,
  },
];

export const FAQ_ITEMS = [
  {
    question: 'What is Dinovo?',
    answer:
      'Dinovo is an all-in-one restaurant and café management SaaS platform combining digital QR menus, flexible waiter or online ordering, table QR management, customer loyalty, reviews, and AI-powered business analytics.',
  },
  {
    question: 'How do QR menus work?',
    answer:
      "Dinovo generates a unique QR code for each table pointing to your restaurant's digital menu. When a customer scans it with their smartphone camera, the menu opens in their browser and automatically identifies their table.",
  },
  {
    question: 'Does every table need a separate QR code?',
    answer:
      'Yes—each table receives exactly one unique QR code so Dinovo can identify which table scanned it. You also get one optional General Restaurant QR for entrances, counters, or social media. You never need separate QR codes for offline access or different ordering modes.',
  },
  {
    question: 'Can customers browse the menu without internet?',
    answer:
      'Yes, after a customer loads your menu once while connected to the internet, the menu data and essential files are cached on their device so they can reopen it offline. A first-time scan always requires internet to download the menu initially.',
  },
  {
    question: 'Can restaurants use Dinovo without online ordering?',
    answer:
      'Absolutely. Dinovo supports Manual Waiter Ordering as a core mode. Customers browse the digital menu on their phone and place orders directly with your waiter—no POS, computer, or online checkout is required.',
  },
  {
    question: 'Does Dinovo support online ordering?',
    answer:
      'Yes. Restaurants that prefer digital ordering can switch to Online Ordering Mode inside settings, allowing customers to add items to a cart, review their bill, and submit table-associated orders using the exact same printed QR codes.',
  },
  {
    question: 'Do customers need to install an application?',
    answer:
      'No. Dinovo runs directly in any mobile web browser as a Progressive Web App (PWA). Customers simply scan the QR code and browse immediately.',
  },
  {
    question: 'How can restaurants update their menus?',
    answer:
      'Owners can add dishes, edit prices, mark items out of stock, and reorganize categories directly from the Owner Dashboard. Existing table QR codes continue working automatically without reprinting.',
  },
  {
    question: 'Can I use Dinovo for my café or small restaurant?',
    answer:
      'Yes. Dinovo is designed for cafés, tea houses, traditional family restaurants, hotel dining rooms, and food outlets of any size—whether you run a 5-table café or a multi-section dining hall.',
  },
  {
    question: 'What subscription plans will be available?',
    answer:
      'Dinovo will offer Free Trial, Basic, and Premium plans with configurable pricing tiers depending on whether you need digital QR menus alone or full online ordering, staff roles, and analytics.',
  },
];
