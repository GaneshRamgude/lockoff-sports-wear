import { PrismaClient } from '@prisma/client';
import crypto from 'node:crypto';
import { DEFAULT_THEME_CONFIG } from '../src/lib/theme-defaults';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function main() {
  console.log('Seeding LOCKOFF Sportswear database...');

  // 1. Business Settings
  await prisma.businessSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      brandName: 'LOCKOFF Sportswear',
      tagline: 'LOCK IN. STAND OUT.',
      brandMessage: 'Unlock your potential. Lock in your progress.',
      legalBusinessName: 'LOCKOFF Sportswear (Pending Legal Registration)',
      registrationDetails: 'To be confirmed by owner prior to Live mode',
      gstin: '',
      officeAddress: 'Andheri West, Mumbai, Maharashtra, India',
      pickupAddress: 'Andheri West Hub, Mumbai (Confirm exact street address before live)',
      pickupPin: '400053',
      supportEmail: 'support@lockoff.in',
      supportPhone: '',
      whatsappNumber: '',
      domain: 'lockoff.in',
      businessHours: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
      socialLinksJson: JSON.stringify({
        instagram: 'https://instagram.com/lockoffsportswear',
        youtube: '',
        x: '',
      }),
      logoUrl: '/assets/lockoff-logo.png',
      faviconUrl: '/assets/lockoff-logo.png',
      invoiceLogoUrl: '/assets/lockoff-logo.png',
      storeMode: 'MAINTENANCE_TEST',
    },
  });

  // 2. Payment & Shipping Settings
  await prisma.paymentShippingSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      paymentProvider: 'RAZORPAY',
      paymentTestMode: true,
      enabledMethodsJson: JSON.stringify(['UPI', 'CARD', 'NETBANKING', 'WALLET', 'COD']),
      codEnabled: true,
      codMinOrderInr: 499,
      codMaxOrderInr: 10000,
      codFeeInr: 49,
      defaultGstRate: 5,
      invoicePrefix: 'LOCK-INV-',
      courierProvider: 'SHIPROCKET',
      standardShippingFeeInr: 79,
      freeShippingThresholdInr: 1999,
      estimatedDeliveryDays: '3-7 business days',
      serviceablePinsJson: JSON.stringify([
        '400053', '400058', '400061', '400050', '400001',
        '400601', '400703', '411001', '110001', '560001',
        '500001', '600001', '700001', '380001',
      ]),
      restrictedPinsJson: JSON.stringify([]),
    },
  });

  // 3. Initial Published Theme Version
  const existingTheme = await prisma.themeVersion.findFirst({ where: { status: 'PUBLISHED' } });
  if (!existingTheme) {
    await prisma.themeVersion.create({
      data: {
        version: 1,
        name: 'LOCKOFF Launch Theme (Blueprint Spec)',
        status: 'PUBLISHED',
        configJson: JSON.stringify(DEFAULT_THEME_CONFIG),
        publishedAt: new Date(),
      },
    });
  }

  // 4. Feature Flags (All 20 from Blueprint Section 10)
  const flags = [
    { key: 'fit_finder', label: 'Fit Finder', description: 'Interactive size and fit recommendation tool using verified charts', enabled: true },
    { key: 'starter_kit', label: 'Starter Kit Builder', description: 'Build a complete kit by activity, budget, and stock', enabled: true },
    { key: 'shop_the_look', label: 'Shop the Look', description: 'Curated outfit bundles on homepage and product pages', enabled: true },
    { key: 'rewards', label: 'LOCKOFF Rewards', description: 'Customer loyalty points account and redemption ledger', enabled: true },
    { key: 'referrals', label: 'Referral Program', description: 'Customer referral codes and signup rewards', enabled: true, dependsOnKey: 'rewards' },
    { key: 'challenges', label: '30-Day Consistency Challenge', description: 'Optional workout consistency tracker in customer account', enabled: true },
    { key: 'reels', label: 'Shoppable Reels', description: 'Community & creator shoppable video cards', enabled: true },
    { key: 'reviews', label: 'Genuine Customer Reviews', description: 'Verified buyer ratings and reviews (no fabricated data)', enabled: true },
    { key: 'whatsapp', label: 'WhatsApp Support', description: 'Floating WhatsApp support action (requires business number)', enabled: true },
    { key: 'ai_assistant', label: 'AI Shopping Assistant', description: 'Catalogue-grounded shopping assistant drawer', enabled: true },
    { key: 'restock_alerts', label: 'Back-in-Stock Alerts', description: 'Email/mobile alerts for zero-stock variants', enabled: true },
    { key: 'cart_recovery', label: 'Cart Recovery', description: 'Consent-based abandoned cart reminders', enabled: true },
    { key: 'newsletter', label: 'Newsletter Subscriptions', description: 'Consented email launch and drop updates', enabled: true },
    { key: 'limited_drops', label: 'Limited Drops', description: 'Drop badges and genuine countdowns for Upgrade releases', enabled: true },
    { key: 'gift_cards', label: 'Gift Cards', description: 'Digital LOCKOFF gift cards at checkout', enabled: false },
    { key: 'cod', label: 'Cash on Delivery (COD)', description: 'Allow COD orders subject to rules & fees', enabled: true },
    { key: 'guest_checkout', label: 'Guest Checkout', description: 'Allow checkout without creating an account', enabled: true },
    { key: 'google_login', label: 'Google OAuth Login', description: 'Sign in with Google (requires OAuth credentials for live)', enabled: true },
    { key: 'otp_login', label: 'Mobile OTP Login', description: 'Sign in via 6-digit mobile OTP (test mode / MSG91)', enabled: true },
    { key: 'dark_mode', label: 'Urban Dark Mode', description: 'Jet black #080808 urban athletic storefront theme', enabled: true },
  ];
  for (const f of flags) {
    await prisma.featureFlag.upsert({
      where: { key: f.key },
      update: { label: f.label, description: f.description, dependsOnKey: f.dependsOnKey ?? null },
      create: f,
    });
  }

  // 5. Registration Fields (Blueprint Section 04 & 09)
  const regFields = [
    { key: 'fullName', label: 'Full Name', fieldType: 'TEXT', step: 1, requirement: 'REQUIRED', isCore: true, sortOrder: 1 },
    { key: 'email', label: 'Email Address', fieldType: 'TEXT', step: 1, requirement: 'REQUIRED', isCore: true, sortOrder: 2 },
    { key: 'mobile', label: 'Primary Mobile (+91)', fieldType: 'TEXT', step: 1, requirement: 'REQUIRED', isCore: true, sortOrder: 3 },
    { key: 'dob', label: 'Date of Birth', fieldType: 'DATE', step: 1, requirement: 'OPTIONAL', isCore: false, sortOrder: 4 },
    { key: 'gender', label: 'Gender', fieldType: 'DROPDOWN', step: 1, requirement: 'OPTIONAL', optionsJson: JSON.stringify(['Men', 'Women', 'Prefer not to say']), isCore: false, sortOrder: 5 },
    { key: 'preferredLang', label: 'Preferred Language', fieldType: 'DROPDOWN', step: 1, requirement: 'OPTIONAL', optionsJson: JSON.stringify(['English', 'Hindi', 'Marathi']), isCore: false, sortOrder: 6 },
    { key: 'preferredCollection', label: 'Preferred Collection', fieldType: 'RADIO', step: 3, requirement: 'OPTIONAL', optionsJson: JSON.stringify(['Entry Ramp (₹799–₹1,999)', 'Upgrade (₹2,499–₹5,999)', 'Both']), isCore: false, sortOrder: 10 },
    { key: 'activity', label: 'Primary Activity', fieldType: 'DROPDOWN', step: 3, requirement: 'OPTIONAL', optionsJson: JSON.stringify(['Gym', 'Running', 'Yoga', 'Functional Training', 'Sports', 'Cycling', 'Everyday Wear']), isCore: false, sortOrder: 11 },
    { key: 'experience', label: 'Fitness Experience', fieldType: 'DROPDOWN', step: 3, requirement: 'OPTIONAL', optionsJson: JSON.stringify(['Starter / Day 1', 'Regular (2–4x/week)', 'Dedicated Athlete']), isCore: false, sortOrder: 12 },
    { key: 'goals', label: 'Training Goals', fieldType: 'TEXT', step: 3, requirement: 'OPTIONAL', placeholder: 'e.g., First 5K run, muscle building, daily consistency', isCore: false, sortOrder: 13 },
    { key: 'discoverySource', label: 'How did you hear about LOCKOFF?', fieldType: 'DROPDOWN', step: 3, requirement: 'OPTIONAL', optionsJson: JSON.stringify(['Instagram / Reels', 'Mumbai Run Club / Gym', 'Friend / Referral', 'Search', 'College Event']), isCore: false, sortOrder: 14 },
  ];
  for (const rf of regFields) {
    await prisma.registrationField.upsert({
      where: { key: rf.key },
      update: {},
      create: rf,
    });
  }

  // 6. Collections (Presentation p.9)
  const entryRamp = await prisma.collection.upsert({
    where: { slug: 'entry-ramp' },
    update: {},
    create: {
      name: 'Entry Ramp',
      slug: 'entry-ramp',
      tierLabel: 'MID-RANGE: THE ENTRY RAMP',
      tagline: 'Look the part from Day 1.',
      description: 'Breathable, easy-care everyday activewear proposed for beginners and regulars (₹799–₹1,999).',
      priceMinInr: 799,
      priceMaxInr: 1999,
      accentHex: '#FF5100',
    },
  });

  const upgrade = await prisma.collection.upsert({
    where: { slug: 'upgrade' },
    update: {},
    create: {
      name: 'Upgrade',
      slug: 'upgrade',
      tierLabel: 'PREMIUM: THE UPGRADE',
      tagline: 'Pro feel, limited drops.',
      description: 'Technical, moisture-managing performance silhouettes designed for intense sessions (₹2,499–₹5,999).',
      priceMinInr: 2499,
      priceMaxInr: 5999,
      accentHex: '#B6FF00',
    },
  });

  // 7. Categories
  const catDefs = [
    { name: 'Performance Tops', slug: 'tops', description: 'T-shirts and compression tops', sortOrder: 1 },
    { name: 'Sports Bras', slug: 'sports-bras', description: 'Supportive studio & training bras', sortOrder: 2 },
    { name: 'Leggings & Bottoms', slug: 'leggings', description: 'Gym & premium performance leggings', sortOrder: 3 },
    { name: 'Outerwear & Jackets', slug: 'jackets', description: 'Training jackets & weather layers', sortOrder: 4 },
  ];
  const cats: Record<string, string> = {};
  for (const c of catDefs) {
    const rec = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    cats[c.slug] = rec.id;
  }

  // 8. Size Charts (Editable in Admin; marked illustrative pending final owner confirmation)
  const topsChart = await prisma.sizeChart.upsert({
    where: { slug: 'tops-compression-chart' },
    update: {},
    create: {
      name: 'Tops & Compression Size Chart (Illustrative)',
      slug: 'tops-compression-chart',
      unit: 'CM',
      fitType: 'Athletic / Compression',
      tolerance: '+/- 1.5 cm',
      rowsJson: JSON.stringify([
        { size: 'XS', chest: '86-91', waist: '71-76', shoulder: '41', length: '66' },
        { size: 'S', chest: '92-97', waist: '77-82', shoulder: '43', length: '68' },
        { size: 'M', chest: '98-103', waist: '83-88', shoulder: '45', length: '70' },
        { size: 'L', chest: '104-109', waist: '89-94', shoulder: '47', length: '72' },
        { size: 'XL', chest: '110-116', waist: '95-101', shoulder: '49', length: '74' },
        { size: 'XXL', chest: '117-123', waist: '102-108', shoulder: '51', length: '76' },
      ]),
      recommendationRulesJson: JSON.stringify({
        type: 'TOPS',
        note: 'Size up once in Upgrade Compression Top for a relaxed fit; stay true to size for locked-in compression.',
      }),
    },
  });

  const bottomsChart = await prisma.sizeChart.upsert({
    where: { slug: 'leggings-bottoms-chart' },
    update: {},
    create: {
      name: 'Leggings & Bottoms Size Chart (Illustrative)',
      slug: 'leggings-bottoms-chart',
      unit: 'CM',
      fitType: 'High-Rise Sculpted',
      tolerance: '+/- 1.5 cm',
      rowsJson: JSON.stringify([
        { size: 'XS', waist: '61-66', hips: '86-91', inseam: '68', length: '91' },
        { size: 'S', waist: '67-72', hips: '92-97', inseam: '69', length: '93' },
        { size: 'M', waist: '73-78', hips: '98-103', inseam: '70', length: '95' },
        { size: 'L', waist: '79-85', hips: '104-110', inseam: '71', length: '97' },
        { size: 'XL', waist: '86-92', hips: '111-117', inseam: '71', length: '98' },
      ]),
      recommendationRulesJson: JSON.stringify({
        type: 'BOTTOMS',
        note: 'Measure at the narrowest waist point and fullest hip circumference.',
      }),
    },
  });

  const braChart = await prisma.sizeChart.upsert({
    where: { slug: 'sports-bra-chart' },
    update: {},
    create: {
      name: 'Sports Bra Size Chart (Illustrative)',
      slug: 'sports-bra-chart',
      unit: 'CM',
      fitType: 'Medium-Support Studio & Gym',
      tolerance: '+/- 1.0 cm',
      rowsJson: JSON.stringify([
        { size: 'XS', chest: '76-81', waist: '61-66', length: '31' },
        { size: 'S', chest: '82-87', waist: '67-72', length: '32' },
        { size: 'M', chest: '88-93', waist: '73-78', length: '33' },
        { size: 'L', chest: '94-100', waist: '79-85', length: '34' },
        { size: 'XL', chest: '101-108', waist: '86-92', length: '35' },
      ]),
    },
  });

  // 9. Six Illustrative Products from Presentation Page 9 (Unknown inventory starts at 0; unverified claims in draft)
  const productSeeds = [
    {
      name: 'Performance T-shirt',
      slug: 'performance-t-shirt',
      skuPrefix: 'LCK-ER-TEE',
      gender: 'UNISEX',
      activity: 'GYM',
      categoryId: cats['tops'],
      collectionId: entryRamp.id,
      sizeChartId: topsChart.id,
      mrpInr: 1199,
      sellingPriceInr: 999,
      gstRatePercent: 5,
      hsnCode: '6109',
      shortDescription: 'Entry Ramp breathable training tee designed for Day 1 confidence in the gym and on the street.',
      description:
        'Built under the LOCKOFF Entry Ramp tier so beginners and regular athletes can look the part from Day 1 without overpriced tags. Features signature electric orange chest slash and hem trim.',
      fabricComposition: 'Pending lab verification',
      technologyDraft: 'Proposed: Breathable, easy-care Cool-Lock mesh concept (requires fabric testing verification before public claim)',
      specsVerified: false,
      fit: 'Regular Athletic Fit',
      careInstructions: 'Machine wash cold with similar colours. Do not bleach or iron print.',
      modelDetails: 'Illustrative presentation silhouette — replace with first shoot model measurements in Super Admin.',
      isFeatured: true,
      isLimitedDrop: false,
      imageUrl: '/assets/products/performance-tshirt.png',
      colors: [
        { name: 'Chalk White / Electric Orange', hex: '#F3F4F6' },
        { name: 'Jet Black / Electric Orange', hex: '#080808' },
      ],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
    },
    {
      name: 'Sports Bra',
      slug: 'sports-bra',
      skuPrefix: 'LCK-ER-BRA',
      gender: 'WOMEN',
      activity: 'YOGA',
      categoryId: cats['sports-bras'],
      collectionId: entryRamp.id,
      sizeChartId: braChart.id,
      mrpInr: 1499,
      sellingPriceInr: 1299,
      gstRatePercent: 5,
      hsnCode: '6212',
      shortDescription: 'Supportive Entry Ramp sports bra with wide electric orange elastic band for gym, yoga, and cardio.',
      description:
        'Designed for everyday studio sessions, lifting, and Mumbai humidity. Clean scoop neckline with locked-in underband support.',
      fabricComposition: 'Pending lab verification',
      technologyDraft: 'Proposed: Breathable easy-care stretch knit (requires lab verification)',
      specsVerified: false,
      fit: 'Contoured Support Fit',
      careInstructions: 'Cold gentle wash. Air dry flat.',
      modelDetails: 'Illustrative presentation silhouette — update after first photoshoot.',
      isFeatured: true,
      isLimitedDrop: false,
      imageUrl: '/assets/products/sports-bra.png',
      colors: [
        { name: 'Chalk White / Electric Orange', hex: '#F3F4F6' },
        { name: 'Jet Black / Electric Orange', hex: '#080808' },
      ],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
    },
    {
      name: 'Gym Leggings',
      slug: 'gym-leggings',
      skuPrefix: 'LCK-ER-LEG',
      gender: 'WOMEN',
      activity: 'GYM',
      categoryId: cats['leggings'],
      collectionId: entryRamp.id,
      sizeChartId: bottomsChart.id,
      mrpInr: 1999,
      sellingPriceInr: 1799,
      gstRatePercent: 5,
      hsnCode: '6104',
      shortDescription: 'High-waist Entry Ramp gym leggings with signature electric orange side piping.',
      description:
        'Built for squats, lunges, commutes, and long training days. High-rise waistband stays put without digging in.',
      fabricComposition: 'Pending lab verification',
      technologyDraft: 'Proposed: Easy-care breathable 4-way stretch concept (pending fabric test)',
      specsVerified: false,
      fit: 'High-Rise Full Length',
      careInstructions: 'Wash cold inside out. Line dry in shade.',
      modelDetails: 'Illustrative presentation silhouette — update after first photoshoot.',
      isFeatured: true,
      isLimitedDrop: false,
      imageUrl: '/assets/products/gym-leggings.png',
      colors: [
        { name: 'Chalk White / Electric Orange', hex: '#F3F4F6' },
        { name: 'Charcoal / Electric Orange', hex: '#242424' },
      ],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
    },
    {
      name: 'Compression Top',
      slug: 'compression-top',
      skuPrefix: 'LCK-UP-CMP',
      gender: 'MEN',
      activity: 'TRAINING',
      categoryId: cats['tops'],
      collectionId: upgrade.id,
      sizeChartId: topsChart.id,
      mrpInr: 3499,
      sellingPriceInr: 2999,
      gstRatePercent: 12,
      hsnCode: '6105',
      shortDescription: 'Upgrade tier long-sleeve compression top with neon lime raglan seam accents.',
      description:
        'Part of the LOCKOFF Upgrade collection (₹2,499–₹5,999). Engineered silhouette with locked-in second-skin drape and neon lime high-visibility detailing.',
      fabricComposition: 'Pending lab verification',
      technologyDraft: 'Proposed: Technical moisture-managing compression & quick-dry concept (draft until verified)',
      specsVerified: false,
      fit: 'Second-Skin Compression',
      careInstructions: 'Cold wash gentle cycle. Do not tumble dry.',
      modelDetails: 'Illustrative presentation silhouette — update after first photoshoot.',
      isFeatured: true,
      isLimitedDrop: true,
      dropEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      imageUrl: '/assets/products/compression-top.png',
      colors: [
        { name: 'Charcoal / Neon Lime', hex: '#242424' },
        { name: 'Jet Black / Neon Lime', hex: '#080808' },
      ],
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    },
    {
      name: 'Premium Leggings',
      slug: 'premium-leggings',
      skuPrefix: 'LCK-UP-LEG',
      gender: 'WOMEN',
      activity: 'RUNNING',
      categoryId: cats['leggings'],
      collectionId: upgrade.id,
      sizeChartId: bottomsChart.id,
      mrpInr: 3999,
      sellingPriceInr: 3499,
      gstRatePercent: 12,
      hsnCode: '6104',
      shortDescription: 'Upgrade tier charcoal & neon lime technical leggings for high-output running and functional training.',
      description:
        'Built for Mumbai early-morning runs and high-intensity conditioning. Structured waistband and signature neon lime track stripe.',
      fabricComposition: 'Pending lab verification',
      technologyDraft: 'Proposed: Technical moisture-managing & quick-dry monsoon knit (draft until verified)',
      specsVerified: false,
      fit: 'Sculpted Compression',
      careInstructions: 'Machine wash cold. Line dry.',
      modelDetails: 'Illustrative presentation silhouette — update after first photoshoot.',
      isFeatured: true,
      isLimitedDrop: true,
      dropEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      imageUrl: '/assets/products/premium-leggings.png',
      colors: [
        { name: 'Charcoal / Neon Lime', hex: '#242424' },
      ],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
    },
    {
      name: 'Training Jacket',
      slug: 'training-jacket',
      skuPrefix: 'LCK-UP-JKT',
      gender: 'UNISEX',
      activity: 'EVERYDAY',
      categoryId: cats['jackets'],
      collectionId: upgrade.id,
      sizeChartId: topsChart.id,
      mrpInr: 5499,
      sellingPriceInr: 4999,
      gstRatePercent: 12,
      hsnCode: '6201',
      shortDescription: 'Upgrade tier full-zip training jacket with neon lime zip track and sleeve cuffs.',
      description:
        'Goes seamlessly from warm-ups and coastal Mumbai commutes to everyday streetwear. Bold minimal panelling with high-contrast neon lime hardware.',
      fabricComposition: 'Pending lab verification',
      technologyDraft: 'Proposed: Quick-dry monsoon outer shell & Cool-Lock ventilation (draft until verified)',
      specsVerified: false,
      fit: 'Structured Athletic Layer',
      careInstructions: 'Cold gentle wash zipped up. Hang dry.',
      modelDetails: 'Illustrative presentation silhouette — update after first photoshoot.',
      isFeatured: true,
      isLimitedDrop: true,
      dropEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      imageUrl: '/assets/products/training-jacket.png',
      colors: [
        { name: 'Charcoal / Neon Lime', hex: '#242424' },
      ],
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    },
  ];

  const createdProductIds: Record<string, string> = {};
  for (const p of productSeeds) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      createdProductIds[p.slug] = existing.id;
      continue;
    }

    const created = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        skuPrefix: p.skuPrefix,
        gender: p.gender,
        activity: p.activity,
        categoryId: p.categoryId,
        collectionId: p.collectionId,
        sizeChartId: p.sizeChartId,
        mrpInr: p.mrpInr,
        sellingPriceInr: p.sellingPriceInr,
        gstRatePercent: p.gstRatePercent,
        hsnCode: p.hsnCode,
        shortDescription: p.shortDescription,
        description: p.description,
        fabricComposition: p.fabricComposition,
        technologyDraft: p.technologyDraft,
        specsVerified: p.specsVerified,
        fit: p.fit,
        careInstructions: p.careInstructions,
        modelDetails: p.modelDetails,
        status: 'PUBLISHED',
        isFeatured: p.isFeatured,
        isNewArrival: true,
        isLimitedDrop: p.isLimitedDrop,
        dropEndsAt: p.dropEndsAt ?? null,
        seoTitle: `${p.name} | LOCKOFF Sportswear`,
        seoDescription: p.shortDescription,
        images: {
          create: [
            { url: p.imageUrl, altText: `${p.name} — LOCKOFF illustrative view`, angle: 'FRONT', sortOrder: 0 },
          ],
        },
      },
    });
    createdProductIds[p.slug] = created.id;

    for (let cIdx = 0; cIdx < p.colors.length; cIdx++) {
      const color = p.colors[cIdx];
      const colorCode = color.name.toLowerCase().includes('chalk')
        ? 'WHT'
        : color.name.toLowerCase().includes('charcoal')
          ? 'CHR'
          : color.name.toLowerCase().includes('jet')
            ? 'BLK'
            : `C${cIdx + 1}`;
      for (const size of p.sizes) {
        const sku = `${p.skuPrefix}-${colorCode}-${size}`;
        await prisma.productVariant.upsert({
          where: { sku },
          update: {},
          create: {
            productId: created.id,
            sku,
            size,
            colorName: color.name,
            colorHex: color.hex,
            stock: 0, // Blueprint Section 14: Unknown inventory starts at zero
            lowStockThreshold: 5,
            warehouse: 'Andheri West Hub, Mumbai',
          },
        });
      }
    }
  }

  // 10. Media Library Initial Assets
  const initialAssets = [
    { filename: 'lockoff-logo.png', url: '/assets/lockoff-logo.png', folder: 'brand', mimeType: 'image/png', altText: 'LOCKOFF Sportswear Original Logo' },
    { filename: 'performance-tshirt.png', url: '/assets/products/performance-tshirt.png', folder: 'products', mimeType: 'image/png', altText: 'Performance T-shirt' },
    { filename: 'sports-bra.png', url: '/assets/products/sports-bra.png', folder: 'products', mimeType: 'image/png', altText: 'Sports Bra' },
    { filename: 'gym-leggings.png', url: '/assets/products/gym-leggings.png', folder: 'products', mimeType: 'image/png', altText: 'Gym Leggings' },
    { filename: 'compression-top.png', url: '/assets/products/compression-top.png', folder: 'products', mimeType: 'image/png', altText: 'Compression Top' },
    { filename: 'premium-leggings.png', url: '/assets/products/premium-leggings.png', folder: 'products', mimeType: 'image/png', altText: 'Premium Leggings' },
    { filename: 'training-jacket.png', url: '/assets/products/training-jacket.png', folder: 'products', mimeType: 'image/png', altText: 'Training Jacket' },
  ];
  for (const a of initialAssets) {
    await prisma.mediaAsset.upsert({
      where: { url: a.url },
      update: {},
      create: a,
    });
  }

  // 11. Coupons & Bundles
  await prisma.coupon.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: {
      code: 'WELCOME10',
      description: 'Proposed 10% welcome offer on your first LOCKOFF order',
      type: 'PERCENT',
      value: 10,
      minOrderInr: 799,
      maxDiscountInr: 500,
      firstOrderOnly: true,
      active: true,
    },
  });

  await prisma.bundle.upsert({
    where: { slug: 'entry-ramp-starter-look' },
    update: {},
    create: {
      title: 'Entry Ramp Day-1 Kit',
      slug: 'entry-ramp-starter-look',
      description: 'Performance T-shirt + Gym Leggings or Sports Bra — built to look the part from Day 1.',
      discountPercent: 10,
      itemsJson: JSON.stringify([
        createdProductIds['performance-t-shirt'],
        createdProductIds['gym-leggings'],
      ]),
      imageUrl: '/assets/products/performance-tshirt.png',
      active: true,
    },
  });

  await prisma.bundle.upsert({
    where: { slug: 'upgrade-pro-monsoon-look' },
    update: {},
    create: {
      title: 'Upgrade Mumbai Hustle Kit',
      slug: 'upgrade-pro-monsoon-look',
      description: 'Compression Top + Premium Leggings + Training Jacket — full technical training stack.',
      discountPercent: 12,
      itemsJson: JSON.stringify([
        createdProductIds['compression-top'],
        createdProductIds['premium-leggings'],
        createdProductIds['training-jacket'],
      ]),
      imageUrl: '/assets/products/training-jacket.png',
      active: true,
    },
  });

  // 12. CMS Pages (Policies in DRAFT until owner confirms legal info; About & FAQ published)
  const cmsPages = [
    {
      slug: 'about',
      title: 'About LOCKOFF Sportswear',
      category: 'PAGE',
      status: 'PUBLISHED',
      contentMarkdown: `# LOCK IN. STAND OUT.

**Unlock your potential. Lock in your progress.**

Born in **Andheri West, Mumbai**, LOCKOFF Sportswear is an online-first activewear brand built for beginners taking their first step into the gym and regular athletes chasing consistent progress.

## Our Brand DNA
- **Vision:** Every body, at every stage, on the way to a better version of itself.
- **Mission:** Make performance wear that looks premium, feels good and is easy to start in.
- **Personality:** Bold. Disciplined. Inclusive. Real. Loud about effort, quiet about ego.
- **Values:** Discipline • Ambition • Inclusivity • Quality • Community

## Built for Mumbai Realities
Mumbai's heat, high humidity, and monsoon demand breathable, easy-care silhouettes that transition seamlessly from workouts to commutes and everyday wear.

*Note: Technical fabric performance claims (such as Cool-Lock mesh and quick-dry specs) are held in draft until verified by garment lab testing.*`,
    },
    {
      slug: 'faq',
      title: 'Frequently Asked Questions',
      category: 'PAGE',
      status: 'PUBLISHED',
      contentMarkdown: `# Frequently Asked Questions

### What are LOCKOFF's two collections?
- **Entry Ramp (₹799–₹1,999):** Breathable, easy-care essentials to help you look the part from Day 1.
- **Upgrade (₹2,499–₹5,999):** Technical, limited-drop silhouettes for intense training.

### Why do some items currently show Out of Stock?
Per our launch standards, unconfirmed inventory starts at zero until our first production batch is verified in our Andheri West hub. You can click **Notify Me** on any product to get a restock alert.

### How do I find my size?
Use our interactive **Fit Finder** or the product-specific Size Guide on each product page.

### Which payment methods are supported?
UPI, Cards, Net Banking, eligible wallets (via Razorpay/Cashfree), and COD where serviceable.`,
    },
    {
      slug: 'contact',
      title: 'Contact & Grievance Officer',
      category: 'PAGE',
      status: 'PUBLISHED',
      grievanceContact: 'support@lockoff.in (Confirm official Grievance Officer name & phone before Live launch)',
      contentMarkdown: `# Contact LOCKOFF

- **Base:** Andheri West, Mumbai, Maharashtra
- **Support Email:** support@lockoff.in
- **Hours:** Mon–Sat, 10:00 AM – 7:00 PM IST

Need help with an order, return, or sizing? Submit a support ticket from your Customer Account dashboard or write to us directly.`,
    },
    {
      slug: 'privacy-policy',
      title: 'Privacy Policy',
      category: 'POLICY',
      status: 'DRAFT',
      effectiveDate: 'Pending Launch Confirmation',
      grievanceContact: 'support@lockoff.in',
      contentMarkdown: `# Privacy Policy (Draft — Verify Legal Details Before Live Launch)

LOCKOFF Sportswear collects only the personal data required to process orders, manage your account, verify identity, and deliver consented updates. You may withdraw marketing consent, export your data, or request account deletion at any time from your dashboard.`,
    },
    {
      slug: 'terms-and-conditions',
      title: 'Terms & Conditions',
      category: 'POLICY',
      status: 'DRAFT',
      effectiveDate: 'Pending Launch Confirmation',
      contentMarkdown: `# Terms & Conditions (Draft — Verify Legal Details Before Live Launch)

All prices displayed are illustrative INR amounts inclusive of applicable GST unless updated by the business owner prior to launch.`,
    },
    {
      slug: 'cookie-policy',
      title: 'Cookie Policy',
      category: 'POLICY',
      status: 'DRAFT',
      contentMarkdown: `# Cookie Policy (Draft)

Essential cookies keep your shopping bag and authenticated session secure. Analytics cookies (GA4 / Meta Pixel) activate only with your consent.`,
    },
    {
      slug: 'shipping-policy',
      title: 'Shipping & Delivery Policy',
      category: 'POLICY',
      status: 'DRAFT',
      eligibilityRulesJson: JSON.stringify({ standardFeeInr: 79, freeAboveInr: 1999, codFeeInr: 49, eta: '3-7 business days' }),
      contentMarkdown: `# Shipping Policy (Draft — Owner Must Confirm Rates Before Live)

Example planning configuration: Standard shipping ₹79, free above ₹1,999, COD fee ₹49, estimated delivery 3–7 business days via Shiprocket / courier partners.`,
    },
    {
      slug: 'returns-exchanges',
      title: 'Returns & Exchanges Policy',
      category: 'POLICY',
      status: 'DRAFT',
      eligibilityRulesJson: JSON.stringify({ windowDays: 7, unwornTagsIntact: true }),
      contentMarkdown: `# Returns & Exchanges (Draft)

Unused, unwashed garments with original tags intact are eligible for return or size exchange within 7 days of delivery once live policy terms are confirmed.`,
    },
    {
      slug: 'refunds-cancellations',
      title: 'Refunds & Cancellations Policy',
      category: 'POLICY',
      status: 'DRAFT',
      contentMarkdown: `# Refunds & Cancellations (Draft)

Orders may be cancelled prior to packing/dispatch. Approved refunds are processed back to the original payment method or bank account for COD orders.`,
    },
  ];
  for (const page of cmsPages) {
    await prisma.cmsPage.upsert({
      where: { slug: page.slug },
      update: {},
      create: page,
    });
  }

  // 13. Blog Posts & Community Items
  const posts = [
    {
      slug: 'built-for-mumbai-heat-and-monsoon',
      title: 'Built for Mumbai: Training Through Heat, Humidity & Monsoon',
      excerpt: 'Why Andheri West hustle inspired our Entry Ramp and Upgrade activewear silhouettes.',
      contentMarkdown: `Mumbai doesn't pause for 90% humidity or July downpours—and neither do its runners and gym starters. When we mapped the 5 C's for LOCKOFF in Andheri West, three customer pain points stood out: intimidation on Day 1, poor fit in humid weather, and gear that feels either cheap or wildly overpriced.\n\nOur product roadmap addresses these realities with lightweight cuts and climate-conscious layering, while ensuring every fabric claim is lab-verified before we promise it.`,
      category: 'Mumbai Culture',
      coverImageUrl: '/assets/products/training-jacket.png',
      status: 'PUBLISHED',
      publishedAt: new Date(),
    },
    {
      slug: 'day-1-starter-kit-guide',
      title: 'How to Build Your First Gym Kit Without Overpaying',
      excerpt: 'A practical guide to choosing essentials in the ₹799–₹1,999 Entry Ramp tier.',
      contentMarkdown: `Starting your fitness journey shouldn't require a ₹15,000 wardrobe. Start with one breathable Performance T-shirt (₹999) and supportive Gym Leggings (₹1,799) or Sports Bra (₹1,299)—then upgrade into technical compression layers as your training volume grows.`,
      category: 'Beginner Guide',
      coverImageUrl: '/assets/products/performance-tshirt.png',
      status: 'PUBLISHED',
      publishedAt: new Date(),
    },
  ];
  for (const post of posts) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: {},
      create: post,
    });
  }

  const communityItems = [
    {
      type: 'PARTNERSHIP',
      title: 'Andheri West Gym & Studio Launchpads',
      subtitle: 'Local training sessions, fit trials, and community workouts in Mumbai.',
      location: 'Andheri West, Mumbai',
      mediaUrl: '/assets/products/performance-tshirt.png',
      linkedProductSlugsJson: JSON.stringify(['performance-t-shirt', 'gym-leggings']),
      status: 'PUBLISHED',
    },
    {
      type: 'EVENT',
      title: 'Coastal Sunday Run Club',
      subtitle: '5K beginner-friendly community pace group — Lock In. Stand Out.',
      location: 'Versova & Bandra Bandstand',
      mediaUrl: '/assets/products/premium-leggings.png',
      linkedProductSlugsJson: JSON.stringify(['premium-leggings', 'training-jacket']),
      status: 'PUBLISHED',
    },
    {
      type: 'REEL',
      title: 'Day 1 vs Day 30 Consistency Check',
      subtitle: 'Shop the Entry Ramp training rotation.',
      location: 'Mumbai',
      mediaUrl: '/assets/products/sports-bra.png',
      linkedProductSlugsJson: JSON.stringify(['sports-bra', 'gym-leggings']),
      status: 'PUBLISHED',
    },
  ];
  const existingCommunity = await prisma.communityItem.count();
  if (existingCommunity === 0) {
    await prisma.communityItem.createMany({ data: communityItems });
  }

  // 14. Super Admin & Demo Customer Accounts
  const adminEmail = 'admin@lockoff.in';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const admin = await prisma.user.create({
      data: {
        customerCode: 'LOCK-ADM-0001',
        name: 'LOCKOFF Owner (Super Admin)',
        email: adminEmail,
        emailVerified: true,
        mobile: '+919820000001',
        mobileVerified: true,
        passwordHash: hashPassword('LockoffAdmin@2026'),
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        mfaEnabled: true,
        mfaSecret: '123456', // Test-mode MFA code (also supports emailed OTP)
      },
    });
    await prisma.authIdentity.create({
      data: { userId: admin.id, provider: 'EMAIL_PASSWORD', providerAccountId: adminEmail },
    });
  }

  const demoEmail = 'aarav@lockoff.in';
  const existingDemo = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (!existingDemo) {
    const cust = await prisma.user.create({
      data: {
        customerCode: 'LOCK-CUST-1001',
        name: 'Aarav Mehta',
        email: demoEmail,
        emailVerified: true,
        mobile: '+919820001001',
        mobileVerified: true,
        passwordHash: hashPassword('LockoffUser@2026'),
        role: 'CUSTOMER',
        status: 'ACTIVE',
        gender: 'Men',
      },
    });
    await prisma.authIdentity.create({
      data: { userId: cust.id, provider: 'EMAIL_PASSWORD', providerAccountId: demoEmail },
    });
    await prisma.address.create({
      data: {
        userId: cust.id,
        recipientName: 'Aarav Mehta',
        deliveryContact: '+919820001001',
        flatHouse: '402',
        buildingSociety: 'Veera Desai Residency',
        streetRoad: 'Off Veera Desai Road',
        locality: 'Andheri West',
        city: 'Mumbai',
        district: 'Mumbai Suburban',
        stateUt: 'Maharashtra',
        pinCode: '400053',
        addressType: 'HOME',
        isDefaultShipping: true,
        isDefaultBilling: true,
      },
    });
    await prisma.customerPreference.create({
      data: {
        userId: cust.id,
        preferredCollection: 'Entry Ramp (₹799–₹1,999)',
        activity: 'Gym',
        experience: 'Starter / Day 1',
        topSize: 'M',
        bottomSize: 'M',
        fitPreference: 'Athletic Fit',
        referralCode: 'LOCKAARAV10',
      },
    });
    await prisma.loyaltyAccount.create({
      data: {
        userId: cust.id,
        pointsBalance: 150,
        lifetimeEarned: 150,
        tier: 'STARTER',
        transactions: {
          create: { delta: 150, reason: 'Welcome bonus (LOCKOFF Rewards)' },
        },
      },
    });
  }

  console.log('LOCKOFF database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
