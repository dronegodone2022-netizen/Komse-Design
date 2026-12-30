import 'dotenv/config';
import express from 'express';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { countryCodeFor, shippingCostEur } from './supabase/functions/_shared/shipping.ts';
import { discountedUnitCents, discountEurFor, normalizePromoCode, promoPercentFor } from './supabase/functions/_shared/promo.ts';
import { artworkFromDataUrl, customDesignSummary, CUSTOM_ORDER_PRICES_EUR, normalizeCustomDesignDetails } from './supabase/functions/_shared/custom-order.ts';

const app = express();
const port = Number(process.env.PORT || process.env.SERVER_PORT || process.env.MAIL_PORT || 3001);

type PaidOrderItem = {
  productId?: string;
  name?: string;
  quantity?: number;
  selectedSize?: string;
  selectedColor?: string;
  customDesignDetails?: {
    garmentType: string;
    garmentColor: string;
    garmentColorHex: string;
    size: string;
    customText?: string;
    textColor?: string;
    fontStyle?: string;
    patternName?: string;
    notes?: string;
  };
  uploadedLogoPath?: string;
};

const customItemSummary = (item: PaidOrderItem) => {
  const details = item.customDesignDetails;
  if (!details) return '';
  return [
    details.garmentType,
    details.garmentColor,
    `size ${details.size}`,
    details.customText ? `text "${details.customText}"` : '',
    details.patternName ? `pattern ${details.patternName}` : '',
    details.fontStyle ? `font ${details.fontStyle}` : '',
    details.notes ? `notes: ${details.notes}` : '',
    item.uploadedLogoPath ? 'uploaded artwork attached' : '',
  ].filter(Boolean).join('; ');
};

const getPaidOrderItems = async (stripe: Stripe, session: Stripe.Checkout.Session): Promise<PaidOrderItem[]> => {
  if (session.metadata?.itemsData) {
    const items: unknown = JSON.parse(session.metadata.itemsData);
    if (!Array.isArray(items) || items.some((item) => !item || typeof item !== 'object' || Array.isArray(item))) {
      throw new Error('Checkout session contains invalid item metadata.');
    }
    return items as PaidOrderItem[];
  }
  const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100, expand: ['data.price.product'] });
  return lineItems.data.flatMap((line) => {
    const product = line.price?.product;
    const metadata = product && typeof product === 'object' ? (product as Stripe.Product).metadata || {} : {};
    if (metadata.kind === 'shipping') return [];
    return [{
      productId: metadata.productId || '',
      name: metadata.itemName || line.description || 'Product',
      quantity: line.quantity || 1,
      selectedSize: metadata.selectedSize || '',
      selectedColor: metadata.selectedColor || '',
      ...(metadata.customGarmentType ? {
        customDesignDetails: {
          garmentType: metadata.customGarmentType,
          garmentColor: metadata.customGarmentColor || '',
          garmentColorHex: metadata.customGarmentColorHex || '',
          size: metadata.selectedSize || '',
          customText: metadata.customText || '',
          textColor: metadata.customTextColor || '',
          fontStyle: metadata.customFontStyle || '',
          patternName: metadata.customPatternName || '',
          notes: metadata.customNotes || '',
        },
      } : {}),
      ...(metadata.uploadedLogoPath ? { uploadedLogoPath: metadata.uploadedLogoPath } : {}),
    }];
  });
};

const getOrderFromSession = async (session: Stripe.Checkout.Session, stripe: Stripe) => {
  const items = await getPaidOrderItems(stripe, session);
  const totalAmountEur = (session.amount_total || 0) / 100;
  const subtotalEur = Number(session.metadata?.subtotalEur || totalAmountEur);
  const shippingEur = Number(session.metadata?.shippingEur || Math.max(0, totalAmountEur - subtotalEur));
  return {
    user_id: session.metadata?.userId || null,
    order_id: session.metadata?.orderId || `KOMSE-${session.id.slice(-8).toUpperCase()}`,
    stripe_session_id: session.id,
    customer_name: session.metadata?.customerName || session.customer_details?.name || 'Customer',
    customer_email: session.customer_details?.email || session.customer_email || '',
    subtotal_eur: subtotalEur,
    shipping_eur: shippingEur,
    total_amount_eur: totalAmountEur,
    items_count: Number(session.metadata?.itemsCount || 0),
    items_summary: items.length
      ? items.map((item) => `${item.quantity || 1}x ${item.name || 'Product'}${customItemSummary(item) ? ` (${customItemSummary(item)})` : ''}`).join(', ')
      : session.metadata?.itemsSummary || 'KOMSE DESIGN order',
    items_data: items,
    status: 'Processing',
    tracking_number: 'Pending assignment',
  };
};

const persistPaidCheckout = async (session: Stripe.Checkout.Session, stripe: Stripe) => {
  const client = getSupabaseAdmin();
  if (!client) throw new Error('Supabase order persistence is not configured.');
  const order = await getOrderFromSession(session, stripe);
  if (!order.user_id) throw new Error('Checkout session is missing its user ID.');
  // Insert once; retries must not reset status or tracking set by an admin.
  const { error } = await client.from('orders').upsert(order, { onConflict: 'stripe_session_id', ignoreDuplicates: true });
  if (error) throw error;

  const { data: emailClaim, error: claimError } = await client
    .from('orders')
    .update({ email_sent_at: new Date().toISOString() })
    .eq('stripe_session_id', order.stripe_session_id)
    .is('email_sent_at', null)
    .select('stripe_session_id')
    .maybeSingle();
  if (claimError) {
    console.error('Payment email claim failed; order was recorded:', claimError);
    return;
  }
  if (emailClaim) {
    try {
      await sendPaidOrderEmail(order, client);
    } catch (error) {
      console.error('Payment email delivery failed; order was recorded:', error);
      await client
        .from('orders')
        .update({ email_sent_at: null })
        .eq('stripe_session_id', order.stripe_session_id);
    }
  }
};

app.post('/api/stripe-webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers['stripe-signature'];
  if (!stripe || !webhookSecret || typeof signature !== 'string') {
    return res.status(503).json({ error: 'Stripe webhook is not configured.' });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
  } catch (error) {
    console.error('Stripe webhook signature verification failed:', error);
    return res.status(400).json({ error: 'Invalid Stripe webhook signature.' });
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status === 'paid') {
      try {
        await persistPaidCheckout(session, stripe);
      } catch (error) {
        console.error('Paid checkout persistence failed:', error);
        return res.status(500).json({ error: 'Unable to persist paid checkout.' });
      }
    }
  }

  return res.json({ received: true });
});

app.use((req, res, next) =>
  express.json({ limit: req.path === '/api/create-checkout-session' ? '5mb' : '32kb' })(req, res, next)
);
app.use((req, res, next) => {
  const allowedOrigins = [
    process.env.FRONTEND_URL,
    'https://dronegodone2022-netizen.github.io',
    'http://localhost:3000',
  ].filter(Boolean);
  const requestOrigin = req.headers.origin;
  if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', requestOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'komse-design-api' });
});

const getStripe = () => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  return secretKey ? new Stripe(secretKey) : null;
};

const getAppUrl = () => {
  const configuredUrl = String(process.env.APP_URL || '').trim().replace(/\/$/, '');
  if (process.env.NODE_ENV === 'production' && /^https?:\/\/localhost(?::\d+)?$/i.test(configuredUrl)) {
    return 'https://dronegodone2022-netizen.github.io/Komse-Design';
  }
  return configuredUrl || 'http://localhost:3000';
};

const getSupabaseAdmin = () => {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && serviceRoleKey ? createClient(url, serviceRoleKey) : null;
};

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

const requireUser = async (req: express.Request, res: express.Response) => {
  const client = getSupabaseAdmin();
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!client) {
    res.status(503).json({ error: 'Customer authentication is not configured on the server. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.' });
    return null;
  }
  if (!token) {
    res.status(401).json({ error: 'A valid customer session is required.' });
    return null;
  }

  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user?.email_confirmed_at) {
    res.status(401).json({ error: 'A valid customer session is required.' });
    return null;
  }
  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('status')
    .eq('id', data.user.id)
    .maybeSingle();
  if (profileError) {
    console.error('Unable to verify customer account status:', profileError);
    res.status(503).json({ error: 'Unable to verify customer account status.' });
    return null;
  }
  if (profile?.status !== 'Active') {
    res.status(403).json({ error: 'This account is not active.' });
    return null;
  }
  return { client, user: data.user };
};

const getCatalog = async (client: ReturnType<typeof getSupabaseAdmin>) => {
  const catalog = new Map(Object.entries(builtInCatalog));
  if (!client) return catalog;
  const { data } = await client.from('products').select('product_data');
  for (const row of data || []) {
    const product = row.product_data as { id?: string; name?: string; price?: number; inStock?: boolean } | null;
    if (product?.id && typeof product.name === 'string' && typeof product.price === 'number') {
      catalog.set(product.id, { name: product.name, priceEur: product.price, inStock: product.inStock !== false });
    }
  }
  return catalog;
};

// Order references are interpolated into PostgREST filters, so only allow ID-safe characters.
const isOrderReference = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{1,255}$/.test(value);

const requireAdmin = async (req: express.Request, res: express.Response) => {
  const client = getSupabaseAdmin();
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!client || !token) {
    res.status(503).json({ error: 'Admin backend authentication is not configured.' });
    return null;
  }

  const { data: userData, error: userError } = await client.auth.getUser(token);
  if (userError || !userData.user) {
    res.status(401).json({ error: 'A valid administrator session is required.' });
    return null;
  }

  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('role, status')
    .eq('id', userData.user.id)
    .maybeSingle();
  if (profileError || profile?.role !== 'Admin' || profile.status !== 'Active') {
    res.status(403).json({ error: 'Administrator access is required.' });
    return null;
  }

  return client;
};

app.post('/api/admin/products', async (req, res) => {
  const client = await requireAdmin(req, res);
  if (!client) return;
  const product = req.body?.product as { id?: string; [key: string]: unknown } | undefined;
  if (!product?.id) return res.status(400).json({ error: 'A product with an ID is required.' });

  const { error } = await client.from('products').upsert({ id: product.id, product_data: product });
  if (error) return res.status(502).json({ error: error.message });
  return res.json({ product });
});

app.delete('/api/admin/products/:id', async (req, res) => {
  const client = await requireAdmin(req, res);
  if (!client) return;
  const { error } = await client.from('products').delete().eq('id', req.params.id);
  if (error) return res.status(502).json({ error: error.message });
  return res.json({ deleted: true });
});

app.patch('/api/admin/orders/:id', async (req, res) => {
  const client = await requireAdmin(req, res);
  if (!client) return;
  const orderReference = req.params.id;
  if (!isOrderReference(orderReference)) return res.status(400).json({ error: 'A valid order reference is required.' });
  const updates = {
    status: req.body?.status,
    tracking_number: req.body?.trackingNumber,
  };
  if (!['Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(updates.status)) {
    return res.status(400).json({ error: 'A valid order status is required.' });
  }
  const { data: order, error: lookupError } = await client
    .from('orders')
    .select('id, order_id, customer_name, customer_email, items_summary, total_amount_eur')
    .or(`order_id.eq.${orderReference},stripe_session_id.eq.${orderReference}`)
    .maybeSingle();
  if (lookupError) return res.status(502).json({ error: lookupError.message });
  if (!order) return res.status(404).json({ error: 'Order was not found.' });

  const { error } = await client.from('orders').update(updates).eq('id', order.id);
  if (error) return res.status(502).json({ error: error.message });

  let emailSent = false;
  if (order.customer_email && process.env.RESEND_API_KEY && process.env.MAIL_FROM) {
    try {
      emailSent = await sendResendEmail({
        to: order.customer_email,
        subject: `KOMSE DESIGN order ${order.order_id || orderReference} update`,
        text: [
          `Hello ${order.customer_name || 'Customer'},`,
          '',
          `Your KOMSE DESIGN order ${order.order_id || orderReference} is now ${updates.status}.`,
          `Tracking number: ${updates.tracking_number || 'Pending assignment'}`,
          `Products: ${order.items_summary || 'KOMSE DESIGN order'}`,
          `Total paid: EUR ${order.total_amount_eur ?? 'N/A'}`,
          '',
          'Thank you for shopping with KOMSE DESIGN.',
        ].join('\n'),
      });
    } catch (emailError) {
      console.error('Order status email failed:', emailError);
    }
  }
  return res.json({ updated: true, emailSent });
});

app.delete('/api/admin/orders/:id', async (req, res) => {
  const client = await requireAdmin(req, res);
  if (!client) return;
  const orderReference = req.params.id;
  if (!isOrderReference(orderReference)) return res.status(400).json({ error: 'A valid order reference is required.' });
  const { error } = await client
    .from('orders')
    .delete()
    .or(`order_id.eq.${orderReference},stripe_session_id.eq.${orderReference}`);
  if (error) return res.status(502).json({ error: error.message });
  return res.json({ deleted: true });
});

app.post('/api/create-checkout-session', async (req, res) => {
  const stripe = getStripe();
  if (!stripe) return res.status(503).json({ error: 'Stripe payments are not configured on the server. Add STRIPE_SECRET_KEY.' });
  const authenticated = await requireUser(req, res);
  if (!authenticated) return;
  const { items, customer, orderId, promoCode: requestedPromoCode } = req.body as {
    items?: Array<{ productId?: string; quantity?: number; selectedSize?: string; selectedColor?: string; customDesignDetails?: unknown }>;
    customer?: { name?: string; email?: string; phone?: string; address?: string; city?: string; postalCode?: string; country?: string };
    orderId?: string;
    promoCode?: string;
  };

  if (!Array.isArray(items) || items.length === 0 || !customer?.email || !orderId) {
    return res.status(400).json({ error: 'A valid cart, customer email, and order ID are required.' });
  }
  if (items.some((item) => !item || typeof item !== 'object' || Array.isArray(item))) {
    return res.status(400).json({ error: 'The cart contains an invalid item.' });
  }

  const catalog = await getCatalog(authenticated.client);
  const normalizedItems = items.map((item) => {
    const customDetails = item.customDesignDetails == null
      ? null
      : normalizeCustomDesignDetails(item.customDesignDetails);
    const isCustom = item.customDesignDetails != null;
    const product = !isCustom && item.productId ? catalog.get(item.productId) : undefined;
    return {
      productId: item.productId || '',
      name: customDetails ? `Custom ${customDetails.garmentType}` : product?.name || '',
      quantity: Number.isSafeInteger(item.quantity) && Number(item.quantity) > 0 ? Number(item.quantity) : 0,
      priceEur: customDetails ? CUSTOM_ORDER_PRICES_EUR[customDetails.garmentType as keyof typeof CUSTOM_ORDER_PRICES_EUR] : product?.priceEur || 0,
      inStock: customDetails ? true : product?.inStock === true,
      selectedSize: customDetails?.size || item.selectedSize || '',
      selectedColor: customDetails?.garmentColor || item.selectedColor || '',
      isCustom,
      customDetails,
      uploadedLogoPath: '',
    };
  });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email) || normalizedItems.some((item) =>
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
  )) {
    return res.status(400).json({ error: 'The cart contains an invalid or unavailable product.' });
  }
  const promoCode = normalizePromoCode(requestedPromoCode);
  const promoPercent = promoPercentFor(promoCode);
  if (promoCode && !promoPercent) {
    return res.status(400).json({ error: 'This promo code is not valid.' });
  }
  if (normalizedItems.some((item) => discountedUnitCents(item.priceEur, promoPercent) <= 0)) {
    return res.status(400).json({ error: 'Cart contains an invalid item price.' });
  }

  const subtotalEur = normalizedItems.reduce((total, item) => total + item.priceEur * item.quantity, 0);
  const discountEur = discountEurFor(normalizedItems, promoPercent);
  const countryCode = countryCodeFor(customer.country);
  if (!countryCode) {
    return res.status(400).json({ error: 'Please choose a delivery country.' });
  }
  const shippingEur = shippingCostEur(subtotalEur, customer.country);
  const uploadedArtworkPaths: string[] = [];

  try {
    for (const item of normalizedItems) {
      const dataUrl = item.customDetails?.uploadedLogoUrl;
      if (!dataUrl) continue;
      const artwork = artworkFromDataUrl(dataUrl);
      if (!artwork) throw new Error('Custom artwork must be a PNG, JPG, WEBP, or SVG image no larger than 1 MB.');
      const path = `${authenticated.user.id}/${crypto.randomUUID()}.${artwork.extension}`;
      const { error } = await authenticated.client.storage.from('custom-artwork').upload(path, artwork.bytes, {
        contentType: artwork.contentType,
        upsert: false,
      });
      if (error) throw new Error(`Unable to save custom artwork: ${error.message}`);
      uploadedArtworkPaths.push(path);
      item.uploadedLogoPath = path;
      item.customDetails = { ...item.customDetails, uploadedLogoUrl: path };
    }
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = normalizedItems.map((item) => ({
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
            customGarmentType: item.customDetails?.garmentType || '',
            customGarmentColor: item.customDetails?.garmentColor || '',
            customGarmentColorHex: item.customDetails?.garmentColorHex || '',
            customText: item.customDetails?.customText || '',
            customTextColor: item.customDetails?.textColor || '',
            customFontStyle: item.customDetails?.fontStyle || '',
            customPatternName: item.customDetails?.patternName || '',
            customNotes: item.customDetails?.notes || '',
            uploadedLogoPath: item.uploadedLogoPath,
          },
        },
      },
    }));
    if (shippingEur) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: Math.round(shippingEur * 100),
          product_data: { name: 'Shipping' },
        },
      });
    }
    const customerName = customer.name || 'Customer';
    const address = {
      line1: customer.address || undefined,
      city: customer.city || undefined,
      postal_code: customer.postalCode || undefined,
      country: countryCode,
    };
    const stripeCustomer = await stripe.customers.create({
      name: customerName,
      email: customer.email,
      phone: customer.phone || undefined,
      address,
      shipping: { name: customerName, address },
    });

    const itemsSummary = normalizedItems.map((item) =>
      `${item.quantity}x ${item.name}${item.customDetails ? ` (${customDesignSummary(item.customDetails)})` : ''}`
    ).join(', ');
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
      customer: stripeCustomer.id,
      billing_address_collection: 'required',
      phone_number_collection: { enabled: true },
      shipping_address_collection: { allowed_countries: [countryCode as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry] },
      success_url: `${getAppUrl()}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${getAppUrl()}/?payment=cancelled`,
      metadata: {
        orderId,
        userId: authenticated.user.id,
        customerName: customer.name || 'Customer',
        subtotalEur: subtotalEur.toFixed(2),
        discountEur: discountEur.toFixed(2),
        promoCode: promoPercent ? promoCode : '',
        shippingEur: shippingEur.toFixed(2),
        itemsCount: String(items.reduce((count, item) => count + Math.max(1, Math.floor(item.quantity || 0)), 0)),
        // Stripe rejects metadata values over 500 characters.
        itemsSummary: itemsSummary.length > 500 ? `${itemsSummary.slice(0, 497)}...` : itemsSummary,
      },
    });
    return res.json({ url: session.url });
  } catch (error) {
    console.error('Stripe checkout session failed:', error);
    for (const path of uploadedArtworkPaths) {
      const { error: removeError } = await authenticated.client.storage.from('custom-artwork').remove([path]);
      if (removeError) console.error(`Unable to remove unused custom artwork ${path}:`, removeError);
    }
    return res.status(502).json({ error: 'Unable to start secure checkout.' });
  }
});

app.get('/api/verify-checkout-session', async (req, res) => {
  const stripe = getStripe();
  if (!stripe) return res.status(503).json({ error: 'Stripe payments are not configured on the server. Add STRIPE_SECRET_KEY.' });
  const authenticated = await requireUser(req, res);
  if (!authenticated) return;
  const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id : '';
  if (!sessionId) return res.status(400).json({ error: 'A checkout session ID is required.' });

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') return res.status(402).json({ error: 'Payment has not been completed.' });
    if (session.metadata?.userId !== authenticated.user.id) {
      return res.status(403).json({ error: 'This payment does not belong to the signed-in customer.' });
    }
    if (getSupabaseAdmin() && session.metadata?.userId) {
      try {
        await persistPaidCheckout(session, stripe);
      } catch (error) {
        console.error('Completed checkout persistence failed:', error);
        return res.status(502).json({ error: 'Unable to record completed order.' });
      }
    }
    return res.json({
      order: {
        id: session.metadata?.orderId || `KOMSE-${session.id.slice(-8).toUpperCase()}`,
        customerName: session.metadata?.customerName || 'Customer',
        customerEmail: session.customer_details?.email || session.customer_email || '',
        date: new Date().toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric' }),
        itemsCount: Number(session.metadata?.itemsCount || 0),
        totalAmountEur: (session.amount_total || 0) / 100,
        status: 'Processing',
        trackingNumber: 'Pending assignment',
        itemsSummary: session.metadata?.itemsSummary || 'KOMSE DESIGN order',
      },
    });
  } catch (error) {
    console.error('Stripe checkout verification failed:', error);
    return res.status(502).json({ error: 'Unable to verify payment.' });
  }
});

const sendResendEmail = async (message: { to: string | string[]; subject: string; text: string; from?: string; reply_to?: string }) => {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!apiKey || !from) return false;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, ...message }),
  });
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Resend rejected email: ${response.status} ${details}`);
  }
  return true;
};

const senderAddress = (from: string) => from.match(/<([^>]+)>/)?.[1] || from;

const sendPaidOrderEmail = async (
  order: Awaited<ReturnType<typeof getOrderFromSession>>,
  client: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
) => {
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) {
    console.warn('Payment email skipped: RESEND_API_KEY or MAIL_FROM is not configured.');
    return;
  }
  if (!order.customer_email) {
    console.warn(`Payment email skipped: checkout ${order.stripe_session_id} has no customer email.`);
    return;
  }

  const artworkUrls = new Map<string, string>();
  for (const path of new Set(order.items_data.map((item) => item.uploadedLogoPath).filter((value): value is string => Boolean(value)))) {
    const { data, error } = await client.storage.from('custom-artwork').createSignedUrl(path, 60 * 60 * 24 * 7, { download: true });
    if (error || !data?.signedUrl) throw new Error(`Unable to create a custom artwork link for ${path}: ${error?.message || 'No signed URL returned.'}`);
    artworkUrls.set(path, data.signedUrl);
  }
  const products = order.items_data.length
    ? order.items_data.map((item) => `${item.quantity || 1}x ${item.name || 'Product'}${item.selectedSize ? ` (${item.selectedSize}${item.selectedColor ? `, ${item.selectedColor}` : ''})` : ''}${item.customDesignDetails ? `\n  Custom design: ${customItemSummary(item)}` : ''}${item.uploadedLogoPath ? `\n  Uploaded artwork: ${artworkUrls.get(item.uploadedLogoPath) || ''}` : ''}`).join('\n')
    : order.items_summary;
  const message = {
    subject: `KOMSE DESIGN payment confirmation: ${order.stripe_session_id}`,
    text: [
      'Thank you for your KOMSE DESIGN order.',
      '',
      `Order: ${order.stripe_session_id}`,
      `Customer: ${order.customer_name}`,
      `Items: ${order.items_count}`,
      `Products:\n${products}`,
      `Total paid: EUR ${order.total_amount_eur}`,
      '',
      'Your payment was received successfully. We will send further updates as your order progresses.',
    ].join('\n'),
  };
  await sendResendEmail({ ...message, to: order.customer_email });

  const adminEmail = process.env.ADMIN_EMAIL;
  if (adminEmail) {
    await sendResendEmail({
      ...message,
      to: adminEmail,
      from: `${order.customer_name} <${senderAddress(process.env.MAIL_FROM || '')}>`,
      reply_to: order.customer_email,
      subject: `New KOMSE DESIGN order: ${order.stripe_session_id}`,
    });
  }
};

app.post('/api/product-notification', async (req, res) => {
  const client = await requireAdmin(req, res);
  if (!client) return;
  const { action, product, recipients } = req.body as {
    action?: 'added' | 'updated';
    product?: { name?: string; category?: string; price?: number; image?: string };
    recipients?: string[];
  };

  const validRecipients = Array.isArray(recipients)
    ? [...new Set(recipients.filter((email) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)))]
    : [];
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) {
    console.warn('Product email skipped: RESEND_API_KEY or MAIL_FROM is not configured.');
    return res.status(202).json({ sent: false, reason: 'resend-not-configured' });
  }

  if (!product?.name || !action || validRecipients.length === 0) {
    return res.status(400).json({ error: 'A product, action, and at least one valid recipient are required.' });
  }

  const subject = action === 'added' ? `New product: ${product.name}` : `Product updated: ${product.name}`;
  const text = [
    `KOMSE DESIGN product ${action}.`,
    '',
    `Name: ${product.name}`,
    `Category: ${product.category || 'Collection'}`,
    `Price: EUR ${product.price ?? 'N/A'}`,
    '',
    'Visit the KOMSE DESIGN website to view the latest details.',
  ].join('\n');

  try {
    await sendResendEmail({ to: validRecipients, subject, text });
    return res.json({ sent: true, recipients: validRecipients.length });
  } catch (error) {
    console.error('Product email failed:', error);
    return res.status(502).json({ error: 'Email delivery failed.' });
  }
});

app.post('/api/order-notification', async (req, res) => {
  const client = await requireAdmin(req, res);
  if (!client) return;
  const { order } = req.body as {
    order?: {
      id?: string;
      customerName?: string;
      customerEmail?: string;
      itemsCount?: number;
      totalAmountEur?: number;
      itemsSummary?: string;
    };
  };
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM || !adminEmail) {
    console.warn('Order email skipped: Resend or ADMIN_EMAIL environment variables are not configured.');
    return res.status(202).json({ sent: false, reason: 'mail-not-configured' });
  }

  if (!order?.id || !order.customerEmail || !order.itemsSummary) {
    return res.status(400).json({ error: 'A valid completed order is required.' });
  }

  try {
    const message = {
      subject: `KOMSE DESIGN payment confirmation: ${order.id}`,
      text: [
        'Thank you for your KOMSE DESIGN order.',
        '',
        `Order: ${order.id}`,
        `Customer: ${order.customerName || 'Customer'}`,
        `Items: ${order.itemsCount ?? 'N/A'}`,
        `Products: ${order.itemsSummary}`,
        `Total paid: EUR ${order.totalAmountEur ?? 'N/A'}`,
        '',
        'Your payment was received successfully. We will send further updates as your order progresses.',
      ].join('\n'),
    };
    await sendResendEmail({
      ...message,
      to: order.customerEmail,
    });
    await sendResendEmail({
      ...message,
      to: adminEmail,
      from: `${order.customerName || 'Customer'} <${senderAddress(process.env.MAIL_FROM || '')}>`,
      reply_to: order.customerEmail,
      subject: `New KOMSE DESIGN order: ${order.id}`,
      text: [
        'A new customer order has been completed.',
        '',
        `Order: ${order.id}`,
        `Customer: ${order.customerName || 'Customer'}`,
        `Email: ${order.customerEmail}`,
        `Items: ${order.itemsCount ?? 'N/A'}`,
        `Products: ${order.itemsSummary}`,
        `Total: EUR ${order.totalAmountEur ?? 'N/A'}`,
      ].join('\n'),
    });
    return res.json({ sent: true });
  } catch (error) {
    console.error('Order email failed:', error);
    return res.status(502).json({ error: 'Email delivery failed.' });
  }
});

const server = app.listen(port, () => {
  console.log(`Mail server listening on http://localhost:${port}`);
});

const shutdown = (signal: string) => {
  console.log(`${signal} received; shutting down.`);
  server.close(() => process.exit(0));
};

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
