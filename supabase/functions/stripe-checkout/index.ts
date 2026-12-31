import Stripe from 'npm:stripe@22.6.1';
import { createClient } from 'npm:@supabase/supabase-js@2.115.0';
import { countryCodeFor, shippingCostEur, shippingZoneFor } from '../_shared/shipping.ts';
import { discountEurFor, discountedUnitCents, normalizePromoCode, promoPercentFor } from '../_shared/promo.ts';
import { artworkFromDataUrl, customDesignSummary, CUSTOM_ORDER_PRICES_EUR, normalizeCustomDesignDetails } from '../_shared/custom-order.ts';
import { corsHeadersFor, isAllowedCorsOrigin } from '../_shared/cors.ts';

const builtInCatalog: Record<string, { name: string; priceEur: number; inStock: boolean }> = {
  'p-1': { name: 'Love & Loyalty Jersey', priceEur: 50, inStock: true },
  'p-2': { name: 'OverSize Mesh Baseball Shirt', priceEur: 50, inStock: true },
  'p-3': { name: 'Unisex Mesh Basketball Cap', priceEur: 25, inStock: true },
  'p-4': { name: 'Unisex Denim Jacket & Pants Set', priceEur: 100, inStock: false },
  'p-5': { name: 'Sierra Leone 66 Independence Jersey', priceEur: 50, inStock: true },
  'p-6': { name: 'Unisex Taffeta Tracksuit', priceEur: 100, inStock: true },
  'p-8': { name: 'Unisex Green White Blue Overall', priceEur: 50, inStock: false },
  'p-9': { name: '+232 Baseball Jersey', priceEur: 50, inStock: false },
  'p-10': { name: 'Unisex Visor Cap', priceEur: 25, inStock: false },
  'p-11': { name: 'Unisex Turtleneck Sweater', priceEur: 50, inStock: false },
};

// Stripe rejects metadata values over 500 characters, so per-item details live on the line items instead.
const clipMetadata = (value: string) => (value.length > 500 ? `${value.slice(0, 497)}...` : value);

const getClients = () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  return { admin: createClient(supabaseUrl, serviceRoleKey) };
};

// The GitHub Pages copy and localhost are for testing, so they charge through Stripe test mode.
// komsedesign.com uses the live key. There is no fallback to live, so a test site can never take real money.
const testOrigins = ['https://dronegodone2022-netizen.github.io', 'http://localhost:3000', 'http://localhost:5173'];

const isTestReturnUrl = (requested: unknown) => {
  if (typeof requested !== 'string') return false;
  try { return testOrigins.includes(new URL(requested).origin); } catch { return false; }
};

const stripeFor = (testMode: boolean) => {
  const key = Deno.env.get(testMode ? 'STRIPE_TEST_SECRET_KEY' : 'STRIPE_SECRET_KEY');
  return key ? new Stripe(key) : null;
};

const requireUser = async (request: Request) => {
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { admin } = getClients();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user?.email_confirmed_at) return null;
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('status')
    .eq('id', data.user.id)
    .maybeSingle();
  if (profileError) {
    console.error('Unable to verify checkout account status:', profileError);
    return null;
  }
  return profile?.status === 'Active' ? data.user : null;
};

const getCatalog = async (admin: ReturnType<typeof createClient>) => {
  const catalog = new Map(Object.entries(builtInCatalog));
  const { data } = await admin.from('products').select('product_data');
  for (const row of data || []) {
    const product = row.product_data as { id?: string; name?: string; price?: number; inStock?: boolean } | null;
    if (product?.id && typeof product.name === 'string' && typeof product.price === 'number') {
      catalog.set(product.id, { name: product.name, priceEur: product.price, inStock: product.inStock !== false });
    }
  }
  return catalog;
};

const appUrl = () => {
  const configured = (Deno.env.get('APP_URL') || '').trim().replace(/^APP_URL\s*=\s*/i, '').replace(/^['"]|['"]$/g, '').replace(/\/$/, '');
  try {
    const parsed = new URL(configured);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.toString().replace(/\/$/, '');
  } catch {
    console.warn('Invalid APP_URL secret; using the Hostinger production URL.');
  }
  return 'https://komsedesign.com';
};

// Each site address keeps its own sign-in, so send customers back to the one they started on.
const allowedReturnOrigins = [
  'https://komsedesign.com',
  'https://www.komsedesign.com',
  'https://dronegodone2022-netizen.github.io',
  'http://localhost:3000',
  'http://localhost:5173',
];

const returnUrl = (requested: unknown) => {
  if (typeof requested === 'string') {
    try {
      const parsed = new URL(requested);
      if (allowedReturnOrigins.includes(parsed.origin)) return `${parsed.origin}${parsed.pathname}`.replace(/\/$/, '');
    } catch {
      // Fall back to APP_URL below.
    }
  }
  return appUrl();
};

Deno.serve(async (request) => {
  const corsHeaders = corsHeadersFor(request, 'POST, OPTIONS');
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  if (!isAllowedCorsOrigin(request.headers.get('Origin'))) return json({ error: 'Origin is not allowed.' }, 403);
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'POST is required.' }, 405);

  const user = await requireUser(request);
  if (!user) return json({ error: 'A valid customer session is required.' }, 401);
  const { admin } = getClients();
  const uploadedArtworkPaths: string[] = [];
  let body;
  try { body = await request.json(); } catch { return json({ error: 'A valid JSON body is required.' }, 400); }

  try {
    if (body.action === 'verify') {
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId : '';
      if (!sessionId) return json({ error: 'A checkout session ID is required.' }, 400);
      const stripe = stripeFor(sessionId.startsWith('cs_test_'));
      if (!stripe) return json({ error: 'Payments are not configured on the server.' }, 503);
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status !== 'paid') return json({ error: 'Payment has not been completed.' }, 402);
      if (session.metadata?.userId !== user.id) return json({ error: 'This payment does not belong to the signed-in customer.' }, 403);
      return json({ order: {
        id: session.metadata?.orderId || `KOMSE-${session.id.slice(-8).toUpperCase()}`,
        customerName: session.metadata?.customerName || 'Customer',
        customerEmail: session.customer_details?.email || session.customer_email || '',
        date: new Date().toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric' }),
        itemsCount: Number(session.metadata?.itemsCount || 0),
        totalAmountEur: (session.amount_total || 0) / 100,
        status: 'Processing',
        trackingNumber: 'Pending assignment',
        itemsSummary: session.metadata?.itemsSummary || 'KOMSE DESIGN order',
      } });
    }

    const items = Array.isArray(body.items) ? body.items : [];
    const customer = body.customer;
    if (!items.length || !customer?.email || !body.orderId) return json({ error: 'A valid cart, customer email, and order ID are required.' }, 400);
    if (items.some((item: unknown) => !item || typeof item !== 'object' || Array.isArray(item))) {
      return json({ error: 'The cart contains an invalid item.' }, 400);
    }
    const catalog = await getCatalog(admin);
    const normalizedItems = items.map((item: {
      productId?: string;
      quantity?: number;
      selectedSize?: string;
      selectedColor?: string;
      customDesignDetails?: unknown;
    }) => {
      const customDetails = item.customDesignDetails == null
        ? null
        : normalizeCustomDesignDetails(item.customDesignDetails);
      const isCustom = item.customDesignDetails != null;
      const product = !isCustom && item.productId ? catalog.get(item.productId) : undefined;
      const quantity = Number.isSafeInteger(item.quantity) && Number(item.quantity) > 0 ? Number(item.quantity) : 0;
      return {
        productId: item.productId || '',
        name: customDetails ? `Custom ${customDetails.garmentType}` : product?.name || '',
        quantity,
        priceEur: customDetails ? CUSTOM_ORDER_PRICES_EUR[customDetails.garmentType as keyof typeof CUSTOM_ORDER_PRICES_EUR] : product?.priceEur || 0,
        inStock: customDetails ? true : product?.inStock === true,
        selectedSize: customDetails?.size || item.selectedSize || '',
        selectedColor: customDetails?.garmentColor || item.selectedColor || '',
        isCustom,
        customDetails,
        uploadedLogoPath: '',
      };
    });
    if (normalizedItems.some((item) =>
      !item.name ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity <= 0 ||
      item.priceEur <= 0 ||
      !item.inStock ||
      (item.isCustom && !item.customDetails) ||
      (item.isCustom && !item.productId.startsWith('custom-')) ||
      (item.customDetails?.uploadedLogoUrl
        ? !item.customDetails.uploadedLogoUrl.startsWith('data:image/') ||
          !artworkFromDataUrl(item.customDetails.uploadedLogoUrl)
        : false)
    ) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email)) {
      return json({ error: 'The cart contains an invalid or unavailable product.' }, 400);
    }
    const subtotalEur = normalizedItems.reduce((total, item) => total + item.priceEur * item.quantity, 0);
    const promoCode = normalizePromoCode(body.promoCode);
    const promoPercent = promoPercentFor(promoCode);
    if (promoCode && !promoPercent) return json({ error: 'This promo code is not valid.' }, 400);
    const discountEur = discountEurFor(normalizedItems, promoPercent);
    const countryCode = countryCodeFor(customer.country);
    if (!countryCode) return json({ error: 'Please choose a delivery country.' }, 400);
    const shippingEur = shippingCostEur(subtotalEur, countryCode);
    const testMode = isTestReturnUrl(body.returnUrl);
    const stripe = stripeFor(testMode);
    if (!stripe) return json({ error: testMode ? 'Test payments are not configured on the server.' : 'Payments are not configured on the server.' }, 503);
    // Label test orders so they are easy to tell apart from real ones in the admin panel.
    const orderId = testMode ? `TEST-${body.orderId}` : body.orderId;
    for (const item of normalizedItems) {
      const dataUrl = item.customDetails?.uploadedLogoUrl;
      if (!dataUrl) continue;
      const artwork = artworkFromDataUrl(dataUrl);
      if (!artwork) throw new Error('Custom artwork must be a PNG, JPG, WEBP, or SVG image no larger than 1 MB.');
      const path = `${user.id}/${crypto.randomUUID()}.${artwork.extension}`;
      const { error } = await admin.storage.from('custom-artwork').upload(path, artwork.bytes, {
        contentType: artwork.contentType,
        upsert: false,
      });
      if (error) throw new Error(`Unable to save custom artwork: ${error.message}`);
      uploadedArtworkPaths.push(path);
      item.uploadedLogoPath = path;
      item.customDetails = { ...item.customDetails, uploadedLogoUrl: path };
    }
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = normalizedItems.map((item) => {
      const customDetails = item.customDetails;
      return {
        quantity: item.quantity,
        price_data: {
          currency: 'eur',
          unit_amount: discountedUnitCents(item.priceEur, promoPercent),
          product_data: {
            name: `${item.name}${item.selectedSize ? ` (${item.selectedSize}, ${item.selectedColor})` : ''}`,
            metadata: {
              productId: item.productId,
              itemName: item.name,
              selectedSize: item.selectedSize,
              selectedColor: item.selectedColor,
              customGarmentType: customDetails?.garmentType || '',
              customGarmentColor: customDetails?.garmentColor || '',
              customGarmentColorHex: customDetails?.garmentColorHex || '',
              customText: customDetails?.customText || '',
              customTextColor: customDetails?.textColor || '',
              customFontStyle: customDetails?.fontStyle || '',
              customPatternName: customDetails?.patternName || '',
              customNotes: customDetails?.notes || '',
              uploadedLogoPath: item.uploadedLogoPath,
            },
          },
        },
      };
    });
    if (shippingEur) lineItems.push({ quantity: 1, price_data: { currency: 'eur', unit_amount: Math.round(shippingEur * 100), product_data: { name: `Shipping (${shippingZoneFor(countryCode)})`, metadata: { kind: 'shipping' } } } });
    const stripeCustomer = await stripe.customers.create({ name: customer.name || 'Customer', email: customer.email, phone: customer.phone || undefined });
    const itemsSummary = normalizedItems.map((item) =>
      `${item.quantity}x ${item.name}${item.customDetails ? ` (${customDesignSummary(item.customDetails)})` : ''}`
    ).join(', ');
    const session = await stripe.checkout.sessions.create({ mode: 'payment', line_items: lineItems, customer: stripeCustomer.id, billing_address_collection: 'required', phone_number_collection: { enabled: true }, shipping_address_collection: { allowed_countries: [countryCode as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry] }, success_url: `${returnUrl(body.returnUrl)}/?payment=success&session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${returnUrl(body.returnUrl)}/?payment=cancelled`, metadata: { orderId, userId: user.id, customerName: clipMetadata(customer.name || 'Customer'), subtotalEur: subtotalEur.toFixed(2), discountEur: discountEur.toFixed(2), promoCode: promoPercent ? promoCode : '', shippingEur: shippingEur.toFixed(2), itemsCount: String(normalizedItems.reduce((count, item) => count + item.quantity, 0)), itemsSummary: clipMetadata(itemsSummary) } });
    return json({ url: session.url });
  } catch (error) {
    console.error('Stripe checkout function failed:', error);
    for (const path of uploadedArtworkPaths) {
      const { error: removeError } = await admin.storage.from('custom-artwork').remove([path]);
      if (removeError) console.error(`Unable to remove unused custom artwork ${path}:`, removeError);
    }
    return json({ error: `Unable to start secure checkout: ${error instanceof Error ? error.message : 'Payment provider request failed.'}` }, 502);
  }
});
