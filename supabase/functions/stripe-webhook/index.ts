import Stripe from 'npm:stripe@22.6.1';
import { createClient } from 'npm:@supabase/supabase-js@2.115.0';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const publicAppUrl = () => {
  const configured = (Deno.env.get('APP_URL') || '')
    .trim()
    .replace(/^APP_URL\s*=\s*/i, '')
    .replace(/^['"]|['"]$/g, '')
    .replace(/\/$/, '');
  try {
    const parsed = new URL(configured);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.toString().replace(/\/$/, '');
  } catch {
    console.warn('Invalid APP_URL secret; using the Hostinger production URL.');
  }
  return 'https://komsedesign.com';
};

const senderAddress = (from: string) => from.match(/<([^>]+)>/)?.[1] || from;

const formatAddress = (address?: Stripe.Address | null, name?: string | null) => {
  if (!address) return 'Shipping address was not provided.';
  return [name, address.line1, address.line2, [address.postal_code, address.city].filter(Boolean).join(' '), address.state, address.country]
    .filter(Boolean)
    .join(', ');
};

type OrderItem = {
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

const customItemSummary = (item: OrderItem) => {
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

// Item details live on each line item's product metadata (session metadata is capped at 500 characters).
const loadSessionItems = async (stripe: Stripe, session: Stripe.Checkout.Session): Promise<OrderItem[]> => {
  // Sessions created before this change kept the cart in session metadata.
  if (session.metadata?.itemsData) {
    const items: unknown = JSON.parse(session.metadata.itemsData);
    if (!Array.isArray(items) || items.some((item) => !item || typeof item !== 'object' || Array.isArray(item))) {
      throw new Error('Checkout session contains invalid item metadata.');
    }
    return items as OrderItem[];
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

const getOrderFromSession = (session: Stripe.Checkout.Session, items: OrderItem[]) => {
  const totalAmountEur = (session.amount_total || 0) / 100;
  const subtotalEur = Number(session.metadata?.subtotalEur || totalAmountEur);
  const shippingAddress = session.shipping_details?.address || session.customer_details?.address;
  return {
    user_id: session.metadata?.userId || null,
    order_id: session.metadata?.orderId || `KOMSE-${session.id.slice(-8).toUpperCase()}`,
    stripe_session_id: session.id,
    customer_name: session.metadata?.customerName || session.customer_details?.name || 'Customer',
    customer_email: session.customer_details?.email || session.customer_email || '',
    subtotal_eur: subtotalEur,
    shipping_eur: Number(session.metadata?.shippingEur || Math.max(0, totalAmountEur - subtotalEur)),
    total_amount_eur: totalAmountEur,
    items_count: Number(session.metadata?.itemsCount || 0),
    items_summary: items.length
      ? items.map((item) => `${item.quantity || 1}x ${item.name || 'Product'}${customItemSummary(item) ? ` (${customItemSummary(item)})` : ''}`).join(', ')
      : session.metadata?.itemsSummary || 'KOMSE DESIGN order',
    items_data: items,
    shipping_address: formatAddress(shippingAddress, session.shipping_details?.name || session.customer_details?.name),
    status: 'Processing',
    tracking_number: 'Pending assignment',
  };
};

const sendPaidOrderEmail = async (order: ReturnType<typeof getOrderFromSession>, admin: ReturnType<typeof createClient>) => {
  const hook = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('MAIL_FROM');
  if (!hook || !from || !order.customer_email) {
    console.warn('Payment email skipped: RESEND_API_KEY, MAIL_FROM, or customer email is missing.');
    return;
  }
  const orderReference = order.order_id;
  const items = order.items_data;
  const artworkUrls = new Map<string, string>();
  for (const path of new Set(items.map((item) => item.uploadedLogoPath).filter((value): value is string => Boolean(value)))) {
    const { data, error } = await admin.storage.from('custom-artwork').createSignedUrl(path, 60 * 60 * 24 * 7, { download: true });
    if (error || !data?.signedUrl) throw new Error(`Unable to create a custom artwork link for ${path}: ${error?.message || 'No signed URL returned.'}`);
    artworkUrls.set(path, data.signedUrl);
  }
  const productLines = items.length
    ? items.map((item) => `${item.quantity || 1}x ${item.name || 'Product'}${item.productId && !item.productId.startsWith('custom-') ? `\n  ${publicAppUrl()}/?product=${encodeURIComponent(item.productId)}` : ''}${item.selectedSize ? `\n  Size: ${item.selectedSize}${item.selectedColor ? `, Color: ${item.selectedColor}` : ''}` : ''}${item.customDesignDetails ? `\n  Custom design: ${customItemSummary(item)}` : ''}${item.uploadedLogoPath ? `\n  Uploaded artwork: ${artworkUrls.get(item.uploadedLogoPath) || ''}` : ''}`).join('\n')
    : order.items_summary;
  const orderDetails = [`Order: ${orderReference}`, `Customer name: ${order.customer_name}`, `Customer email: ${order.customer_email}`, `Items: ${order.items_count}`, '', 'Products:', productLines, '', `Shipping address: ${order.shipping_address}`, `Total paid: EUR ${order.total_amount_eur}`].join('\n');
  const emails = [
    { to: order.customer_email, subject: `KOMSE DESIGN payment confirmation: ${orderReference}`, text: ['Thank you for your KOMSE DESIGN order.', '', orderDetails, '', 'Your payment was received successfully.'].join('\n') },
    Deno.env.get('ADMIN_EMAIL')
      ? { to: Deno.env.get('ADMIN_EMAIL')!, from: `${order.customer_name} <${senderAddress(from)}>`, reply_to: order.customer_email, subject: `New KOMSE DESIGN order: ${orderReference}`, text: ['New customer order received.', '', orderDetails].join('\n') }
      : null,
  ].filter((email): email is { to: string; from?: string; subject: string; text: string; reply_to?: string } => Boolean(email));
  for (const email of emails) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${hook}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'from' in email ? email.from : from,
        to: email.to,
        reply_to: 'reply_to' in email ? email.reply_to : undefined,
        subject: email.subject,
        text: email.text,
      }),
    });
    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Resend rejected ${email.to}: ${response.status} ${details}`);
    }
  }
};

Deno.serve(async (request) => {
  if (request.method !== 'POST') return json({ error: 'POST is required.' }, 405);
  const signature = request.headers.get('stripe-signature');
  // Live (komsedesign.com) and test (GitHub Pages, localhost) endpoints share this function, each with its own signing secret.
  const modes = [
    { secret: Deno.env.get('STRIPE_WEBHOOK_SECRET'), key: Deno.env.get('STRIPE_SECRET_KEY') },
    { secret: Deno.env.get('STRIPE_TEST_WEBHOOK_SECRET'), key: Deno.env.get('STRIPE_TEST_SECRET_KEY') },
  ].filter((mode): mode is { secret: string; key: string } => Boolean(mode.secret && mode.key));
  if (!signature || !modes.length) return json({ error: 'Stripe webhook is not configured.' }, 503);
  const payload = await request.text();
  let event: Stripe.Event | null = null;
  let stripe: Stripe | null = null;
  for (const mode of modes) {
    const client = new Stripe(mode.key);
    try {
      event = await client.webhooks.constructEventAsync(payload, signature, mode.secret);
      stripe = client;
      break;
    } catch {
      // Try the next signing secret.
    }
  }
  if (!event || !stripe) {
    console.error('Stripe webhook signature verification failed for every configured secret.');
    return json({ error: 'Invalid Stripe webhook signature.' }, 400);
  }
  if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.async_payment_succeeded') return json({ received: true });
  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== 'paid') return json({ received: true });
  if (!session.metadata?.userId) return json({ error: 'Checkout session is missing its user ID.' }, 500);
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  let items: OrderItem[];
  try {
    items = await loadSessionItems(stripe, session);
  } catch (error) {
    console.error('Unable to reconstruct paid checkout items:', error);
    return json({ error: 'Unable to load paid checkout items.' }, 500);
  }
  const order = getOrderFromSession(session, items);
  const { shipping_address: _shippingAddress, ...orderForDatabase } = order;
  // Insert once; retries must not reset status or tracking set by an admin.
  const { error } = await admin.from('orders').upsert(orderForDatabase, { onConflict: 'stripe_session_id', ignoreDuplicates: true });
  if (error) return json({ error: 'Unable to persist paid checkout.' }, 500);

  // Stripe retries and sends both completed/async events, so claim the email once per order.
  const { data: emailClaim, error: claimError } = await admin
    .from('orders')
    .update({ email_sent_at: new Date().toISOString() })
    .eq('stripe_session_id', order.stripe_session_id)
    .is('email_sent_at', null)
    .select('stripe_session_id')
    .maybeSingle();
  if (claimError) {
    console.error('Payment email claim failed; order was recorded:', claimError);
    return json({ received: true });
  }
  if (!emailClaim) return json({ received: true });

  try {
    await sendPaidOrderEmail(order, admin);
  } catch (error) {
    console.error('Payment email delivery failed; order was recorded:', error);
    await admin.from('orders').update({ email_sent_at: null }).eq('stripe_session_id', order.stripe_session_id);
  }
  return json({ received: true });
});
