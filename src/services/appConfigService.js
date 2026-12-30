import {firestore, isFirebaseConfigured} from './firebase';

export const DEFAULT_APP_CONFIG = {
  appVersion: 'v1.0.0',
  logoUrl: '',
  welcomeHeadline: 'A taste of',
  welcomeHeadlineAccent: 'home.',
  welcomeSubtitle:
    'Authentic Afghan & Pakistani charcoal grill, slow-cooked karahis, and freshly baked tandoori naan.',
  welcomeExploreBtn: 'Explore the menu',
  welcomeSignInBtn: 'Sign in',
  welcomeCreateBtn: 'Sign up',
  welcomeSignatureImage: '',
  welcomeSignatureName: '',
  welcomeSignatureSub: 'Lamb chops · Seekh kebabs · Chicken tikka · Naan',
  signInTitle: 'Welcome back',
  signInSubtitle:
    'Enter your mobile number to receive a secure SMS verification code.',
  signInBtn: 'Continue',
  registerPromoPill: 'WELCOME10 · 10% OFF FIRST ORDER',
  registerTitle: 'Sign Up',
  otpTitle: 'Verify your',
  otpTitleAccent: 'number.',
  promoBannerTitle: 'WELCOME10 · 10% OFF £15+  |  WATAN5 · £5 OFF £30+',
  promoBannerSub: 'Apply at checkout · Authentic Afghan & Pakistani Halal Grill',
  referralCode: 'WATAN10',
  referralHeadline: 'Invite friends and earn £5 off instantly',
  supportPhone: '020 8571 0001',
  supportPhoneHref: 'tel:+442085710001',
  supportEmail: 'support@watanrestaurant.co.uk',
  whatsappNumber: '442085710001',
  supportHoursWeekday: '12:00 PM – 12:00 AM',
  supportHoursWeekend: '12:00 PM – 12:00 AM',
  privacyUpdated: 'December 2026',
  privacySections: [
    {
      title: '1. Introduction',
      body: 'Welcome to Watan Restaurant UK. We respect your privacy and are committed to protecting your personal data. This privacy policy explains how we look after your information when you use our mobile application and tells you about your privacy rights.',
    },
    {
      title: '2. Information We Collect',
      body: 'We may collect, use, store, and transfer the following personal data:',
      bullets: [
        'Identity Data: full name, username, or account identifier.',
        'Contact Data: delivery address, email address, and mobile phone number.',
        'Order & Transaction Data: basket details, order history, branch preferences, and payment status (card details are processed securely by Stripe and never stored on your device).',
      ],
    },
    {
      title: '3. How We Use Your Information',
      body: 'We only use your personal data when the law allows us to — most commonly to:',
      bullets: [
        'Prepare, fulfil, and deliver your food orders across our London branches.',
        'Send real-time order updates and service notifications.',
        'Improve our menu, loyalty rewards, and customer support.',
        'Comply with UK food safety, tax, and legal obligations.',
      ],
    },
    {
      title: '4. Data Security',
      body: 'Authentication tokens are stored securely using Android Keystore / iOS Keychain encryption. We apply strict access controls so only authorised team members can view operational order data.',
    },
    {
      title: '5. Contact Us',
      body: 'If you have any questions about this privacy policy or your data rights under UK GDPR, please contact us at support@watanrestaurant.co.uk.',
    },
  ],
  termsUpdated: 'December 2026',
  termsSections: [
    {
      title: '1. Ordering & Availability',
      body: 'All menu items are subject to availability at your selected Watan London branch (Southall, Ilford, Tooting, or Wood Green). Prices are displayed in GBP (£) and include applicable VAT.',
    },
    {
      title: '2. Collection & Delivery',
      body: 'Estimated preparation and delivery times are provided as a guide and may vary during peak hours. Please double-check your delivery postcode and contact number before placing an order.',
    },
    {
      title: '3. Allergens & Halal Standards',
      body: 'All meats served at Watan Restaurant are 100% Halal certified. Our kitchens handle Dairy, Nuts, Gluten, Sesame, Mustard, Fish, and Crustaceans. Please specify any allergies clearly in item notes before checkout.',
    },
    {
      title: '4. Payments & Refunds',
      body: 'Payments are processed securely via Stripe Checkout / Google Pay. Refunds for cancelled or affected orders are handled through our support team and returned to your original payment method.',
    },
    {
      title: '5. Account & Fair Use',
      body: 'Please keep your account credentials secure and notify us immediately if you suspect unauthorised access. We may update these terms from time to time from our central administration dashboard.',
    },
  ],
  faqs: [
    {
      id: 'orders',
      category: 'Orders & Delivery',
      items: [
        {
          q: 'How do I track my live order status?',
          a: 'Open the Orders tab in the bottom navigation bar and tap Track Live on any active order to see real-time updates from Accepted to Delivered or Ready for Collection.',
        },
        {
          q: 'What are the opening & delivery hours?',
          a: 'All four Watan London branches (Southall, Ilford, Tooting, and Wood Green) are open daily from 12:00 PM to midnight. Collection takes ~25 mins and delivery ~50 mins.',
        },
        {
          q: 'Can I modify or cancel my order after placing it?',
          a: 'Please call your selected branch immediately from the Help Center so our kitchen team can assist before preparation begins.',
        },
      ],
    },
    {
      id: 'payments',
      category: 'Payments & Rewards',
      items: [
        {
          q: 'What payment methods are accepted?',
          a: 'We accept secure card payments and Google Pay via Stripe Checkout. Card details are never stored on your device.',
        },
        {
          q: 'How do Watan Club loyalty points work?',
          a: 'Every eligible order earns Watan Club points automatically inside your Profile. Watch the Notifications inbox for bonus reward offers.',
        },
        {
          q: 'How do refunds and order adjustments work?',
          a: 'If an item is unavailable or affected, contact us by phone, email, or WhatsApp and refunds are processed back to your original payment method.',
        },
      ],
    },
    {
      id: 'account',
      category: 'Account & Profile',
      items: [
        {
          q: 'How do I update my profile or saved addresses?',
          a: 'Open Profile → Edit Profile to update your name, photo, gender, and preferred branch, or Profile → Saved Addresses to add, edit, or set a default delivery address.',
        },
        {
          q: 'How do I switch my preferred London branch?',
          a: 'Tap Preferred Branch inside Profile or use the Branch tab in the bottom bar to switch between Southall, Ilford, Tooting, and Wood Green.',
        },
        {
          q: 'Can I delete my account and personal data?',
          a: 'Yes. Email support@watanrestaurant.co.uk with your registered number and our team will process your deletion request in line with UK GDPR.',
        },
      ],
    },
  ],
};

export const DEFAULT_NOTIFICATIONS = [
  {
    id: 'welcome-watan',
    type: 'offer',
    title: 'Welcome to Watan Restaurant',
    body: 'Authentic Afghan & Pakistani charcoal grill across Southall, Ilford, Tooting, and Wood Green.',
    createdAt: new Date().toISOString(),
    read: false,
  },
  {
    id: 'halal-promise',
    type: 'info',
    title: '100% Halal Certified Kitchens',
    body: 'All four London branches prepare fresh kebabs, karahis, and tandoori naan daily from 12:00 – midnight.',
    createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    read: true,
  },
];

/**
 * Subscribes live to admin-controlled app config (`config/app`) in Firestore.
 * Allows admins to update FAQs, support contacts, referral code, Privacy Policy,
 * and Terms of Service directly from the dashboard without shipping a new build.
 */
export function subscribeAppConfig(onConfig) {
  if (!isFirebaseConfigured()) {
    onConfig(DEFAULT_APP_CONFIG);
    return () => {};
  }

  return firestore()
    .collection('config')
    .doc('app')
    .onSnapshot(
      snap => {
        if (snap.exists()) {
          onConfig({...DEFAULT_APP_CONFIG, ...(snap.data() || {})});
        } else {
          onConfig(DEFAULT_APP_CONFIG);
        }
      },
      () => {
        onConfig(DEFAULT_APP_CONFIG);
      },
    );
}

/**
 * Subscribes live to admin-published notifications (`notifications` collection).
 */
export function subscribeNotifications(userId, onNotifications) {
  if (!isFirebaseConfigured()) {
    onNotifications(DEFAULT_NOTIFICATIONS);
    return () => {};
  }

  return firestore()
    .collection('notifications')
    .onSnapshot(
      snapshot => {
        const docs = snapshot.docs
          .map(d => ({id: d.id, ...d.data()}))
          .filter(
            n =>
              n.enabled !== false &&
              (!n.targetUserId || n.targetUserId === userId),
          )
          .sort(
            (a, b) =>
              new Date(b.createdAt || 0).getTime() -
              new Date(a.createdAt || 0).getTime(),
          );
        onNotifications(docs.length > 0 ? docs : DEFAULT_NOTIFICATIONS);
      },
      () => {
        onNotifications(DEFAULT_NOTIFICATIONS);
      },
    );
}
