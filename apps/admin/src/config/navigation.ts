export interface NavItem {
  label: string;
  href: string;
  keywords?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', href: '/', keywords: 'kpi stats revenue home' },
      { label: 'Analytics', href: '/analytics', keywords: 'charts growth trends' },
      { label: 'Activity Feed', href: '/activity', keywords: 'events logins recent' },
    ],
  },
  {
    title: 'USER MANAGEMENT',
    items: [
      { label: 'All Users', href: '/users', keywords: 'accounts profiles' },
      { label: 'Farmers', href: '/users?tab=farmers', keywords: 'growers farms' },
      { label: 'Farmer Verification', href: '/users?tab=verification', keywords: 'kyc docs approve' },
      { label: 'Buyers', href: '/users?tab=buyers', keywords: 'customers' },
      { label: 'Delivery Partners', href: '/users?tab=delivery', keywords: 'riders logistics' },
      { label: 'Administrators', href: '/users?tab=admins', keywords: 'super admin rbac roles' },
    ],
  },
  {
    title: 'MARKETPLACE',
    items: [
      { label: 'All Products', href: '/marketplace', keywords: 'catalog listings dev sample' },
      { label: 'Product Approvals', href: '/marketplace?tab=approvals', keywords: 'moderate' },
      { label: 'Categories', href: '/marketplace?tab=categories', keywords: '15 categories' },
      { label: 'Inventory', href: '/marketplace?tab=inventory', keywords: 'low stock' },
      { label: 'Featured Products', href: '/marketplace?tab=featured', keywords: 'highlight' },
      { label: 'Districts (33)', href: '/districts', keywords: 'telangana mandals delivery' },
      { label: 'Market Prices', href: '/market-prices', keywords: 'agmarknet mandi sync' },
    ],
  },
  {
    title: 'BUSINESS OPERATIONS',
    items: [
      { label: 'Orders', href: '/orders', keywords: 'suborders status csv' },
      { label: 'Payments', href: '/finance', keywords: 'razorpay cod transactions' },
      { label: 'Refunds', href: '/finance?tab=refunds', keywords: 'returns' },
      { label: 'Farmer Settlements', href: '/finance?tab=settlements', keywords: 'payouts' },
      { label: 'Delivery Management', href: '/delivery', keywords: 'zones partners fees' },
      { label: 'Commissions', href: '/finance?tab=commissions', keywords: 'rates fees' },
    ],
  },
  {
    title: 'WEBSITE MANAGEMENT',
    items: [
      { label: 'Website Builder', href: '/website', keywords: 'cms visual preview publish' },
      { label: 'Homepage Editor', href: '/website?tab=sections', keywords: '12 sections hero order' },
      { label: 'Theme & Branding', href: '/website?tab=theme', keywords: 'colors fonts logo' },
      { label: 'Header & Footer', href: '/website?tab=navigation', keywords: 'links menu' },
      { label: 'Banners & Media', href: '/website?tab=media', keywords: 'images storage' },
      { label: 'Pages, FAQs & SEO', href: '/website?tab=pages', keywords: 'legal about metadata' },
    ],
  },
  {
    title: 'MOBILE APP MANAGEMENT',
    items: [
      { label: 'App Configuration', href: '/mobile-app', keywords: 'remote config banners onboarding' },
      { label: 'App Version Manager', href: '/mobile-app?tab=versions', keywords: 'apk ios force update' },
      { label: 'Push Notifications', href: '/marketing?tab=notifications', keywords: 'broadcast alerts' },
    ],
  },
  {
    title: 'MARKETING',
    items: [
      { label: 'Coupons & Offers', href: '/marketing', keywords: 'discounts codes' },
      { label: 'Campaigns', href: '/marketing?tab=campaigns', keywords: 'festival seasonal' },
      { label: 'Announcements', href: '/marketing?tab=announcements', keywords: 'notices web mobile' },
      { label: 'Newsletter Subscribers', href: '/marketing?tab=newsletter', keywords: 'emails' },
    ],
  },
  {
    title: 'CUSTOMER SUPPORT',
    items: [
      { label: 'Support Tickets', href: '/support', keywords: 'complaints disputes contact' },
      { label: 'Reported Content', href: '/support?tab=reported', keywords: 'reviews moderation' },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { label: 'General & Platform Settings', href: '/system', keywords: 'maintenance flags' },
      { label: 'Integrations', href: '/system?tab=integrations', keywords: 'razorpay agmarknet resend' },
      { label: 'Roles & Permissions', href: '/system?tab=rbac', keywords: '8 admin roles' },
      { label: 'Audit Logs', href: '/system?tab=audit', keywords: 'immutable history' },
      { label: 'Database Health & Backup', href: '/system?tab=health', keywords: 'recovery postgres' },
    ],
  },
];
