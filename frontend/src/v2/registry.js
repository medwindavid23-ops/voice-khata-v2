/**
 * Page + feature registry.
 *
 * Everything the navigation shows comes from this file. To add a new screen:
 *   1. Add a page object to the right group below.
 *   2. Add its renderer to RENDERERS in main.js.
 *   3. Done — sidebar, mobile nav, hash route, titles and the More page pick it up.
 *
 * Planned features can be listed without code so the UI shows a clear roadmap.
 */

export const NAV_GROUPS = [
  {
    id: 'daily',
    label: 'Roz ka kaam',
    pages: [
      {
        id: 'home',
        label: 'Home',
        short: 'Home',
        icon: 'home',
        tone: 'sun',
        description: 'Voice entry aur aaj ka hisaab',
      },
      {
        id: 'customers',
        label: 'Khata',
        short: 'Khata',
        icon: 'users',
        tone: 'teal',
        description: 'Customer list, baaki aur payment',
      },
      {
        id: 'stock',
        label: 'Stock',
        short: 'Stock',
        icon: 'box',
        tone: 'violet',
        description: 'Items, kam stock aur restock',
      },
    ],
  },
  {
    id: 'business',
    label: 'Business',
    pages: [
      {
        id: 'reports',
        label: 'Reports',
        short: 'Report',
        icon: 'chart',
        tone: 'coral',
        description: '7 din ka hisaab aur trend',
      },
      {
        id: 'market',
        label: 'Market',
        short: 'Market',
        icon: 'bag',
        tone: 'mint',
        description: 'Wholesale bhav compare karein',
      },
      {
        id: 'profile',
        label: 'Profile',
        short: 'Profile',
        icon: 'user',
        tone: 'neutral',
        description: 'Shop, language aur voice',
      },
      {
        id: 'more',
        label: 'More',
        short: 'More',
        icon: 'grid',
        tone: 'sun',
        description: 'Baaki tools aur naye features',
      },
    ],
  },
];

export const ALL_PAGES = NAV_GROUPS.flatMap((group) => group.pages);

/** Bottom bar stays simple for shopkeepers: 5 big targets, nothing hidden. */
export const MOBILE_NAV_IDS = ['home', 'customers', 'stock', 'reports', 'more'];

/** Ideas / upcoming modules. No code needed until they are built. */
export const PLANNED_FEATURES = [
  { id: 'daybook', title: 'Day Book', icon: 'receipt', tag: 'Next', description: 'Din ki har entry ek line mein' },
  { id: 'expenses', title: 'Expenses', icon: 'wallet', tag: 'Planned', description: 'Kharcha aur bill track karein' },
  { id: 'suppliers', title: 'Suppliers', icon: 'truck', tag: 'Planned', description: 'Supplier list aur outstanding' },
  { id: 'reminders', title: 'Reminders', icon: 'bell', tag: 'Idea', description: 'Baaki wale ko yaad dilayein' },
  { id: 'gst', title: 'GST Bills', icon: 'receipt', tag: 'Planned', description: 'Print-ready bill format' },
  { id: 'staff', title: 'Staff Access', icon: 'user', tag: 'Idea', description: 'Alag logins aur permissions' },
];

export const pageById = (id) => ALL_PAGES.find((page) => page.id === id);
