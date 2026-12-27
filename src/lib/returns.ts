import crypto from 'crypto';
import { createAdminClient } from '@/lib/supabase/server';
import { syncReturnRequestToShopify } from '@/lib/shopify/admin';
import { sendReturnRequestConfirmation, sendReturnRequestNotification } from '@/lib/email';
import { enqueueNotification } from '@/lib/notification-jobs';
import type { OrderItem, OrderWithShipments } from '@/lib/logistics';

export type ReturnRequestOrderSummary = {
  id: string;
  shopify_order_id: string;
  shopify_order_number: string;
  fulfillment_status: string | null;
  total_amount: number | null;
  currency: string;
  processed_at: string | null;
  created_at: string;
};

export type SignedReturnMedia = {
  path: string;
  signedUrl: string;
};

export type ReturnReason =
  | 'quality_issue'
  | 'wrong_item'
  | 'missing_item'
  | 'damaged_in_transit'
  | 'not_as_expected'
  | 'changed_mind'
  | 'size_fit'
  | 'privacy_packaging'
  | 'other';

export type DesiredResolution =
  | 'cancel_order'
  | 'refund'
  | 'return_refund'
  | 'exchange'
  | 'reship'
  | 'partial_refund';

export type ItemCondition =
  | 'unopened_tags_attached'
  | 'opened_unused'
  | 'used'
  | 'damaged'
  | 'defective';

export type ReturnRequestWithDetails = {
  id: string;
  request_number: string;
  desired_resolution: DesiredResolution;
  reason: ReturnReason;
  status: string;
  eligibility_status: 'eligible' | 'ineligible' | 'review_required';
  policy_notes: string[];
  customer_note: string | null;
  media_urls: string[];
  return_carrier: string | null;
  return_tracking_number: string | null;
  return_tracking_url: string | null;
  shopify_sync_status: string;
  shopify_sync_error: string | null;
  submitted_at: string;
  created_at: string;
  orders?: ReturnRequestOrderSummary | null;
  return_request_items: Array<{
    id: string;
    quantity: number;
    item_condition: ItemCondition;
    reason_detail: string | null;
    order_items: OrderItem;
  }>;
  return_request_events: Array<{
    id: string;
    event_type: string;
    title: string;
    description: string | null;
    created_at: string;
  }>;
};

type CreateReturnRequestInput = {
  userId: string;
  orderId: string;
  desiredResolution: DesiredResolution;
  reason: ReturnReason;
  customerNote?: string | null;
  mediaUrls?: string[];
  items: Array<{
    orderItemId: string;
    quantity: number;
    itemCondition: ItemCondition;
    reasonDetail?: string | null;
  }>;
};

const RETURN_REASONS: readonly ReturnReason[] = [
  'quality_issue', 'wrong_item', 'missing_item', 'damaged_in_transit', 'not_as_expected',
  'changed_mind', 'size_fit', 'privacy_packaging', 'other',
];
const DESIRED_RESOLUTIONS: readonly DesiredResolution[] = [
  'cancel_order', 'refund', 'return_refund', 'exchange', 'reship', 'partial_refund',
];
const ITEM_CONDITIONS: readonly ItemCondition[] = [
  'unopened_tags_attached', 'opened_unused', 'used', 'damaged', 'defective',
];
// Requests in these states no longer hold the items they listed.
const INACTIVE_REQUEST_STATUSES = ['rejected', 'closed'];

type RequestHold = {
  status: string;
  items: Array<{ orderItemId: string; quantity: number }>;
  events: Array<{ event_type: string; title: string }>;
};

/**
 * How many of each order item can still be requested. Rejected and cancelled requests release
 * their items; a request closed after its refund does not, because those items were returned.
 */
export function remainingReturnQuantities(
  orderItems: Array<{ id: string; quantity: number }>,
  requests: RequestHold[],
): Map<string, number> {
  const remaining = new Map(orderItems.map((item) => [item.id, item.quantity]));
  for (const request of requests) {
    // update_return_request_admin records each merchant step as "Request <status>".
    const refunded = request.events.some((event) =>
      event.event_type === 'merchant_update' && event.title === 'Request refunded');
    if (INACTIVE_REQUEST_STATUSES.includes(request.status) && !refunded) continue;
    for (const item of request.items) {
      const current = remaining.get(item.orderItemId);
      if (current !== undefined) remaining.set(item.orderItemId, Math.max(0, current - item.quantity));
    }
  }
  return remaining;
}
const MAX_MEDIA = 6;

function oneOf<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) throw new Error(`Choose a valid ${label}.`);
  return value as T;
}

function optionalText(value: unknown, max: number, label: string): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw new Error(`Invalid ${label}.`);
  const text = value.trim();
  if (text.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return text || null;
}

function httpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function requestNumber() {
  return `RMA-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function getReturnRequestsForOrder(orderId: string, userId: string): Promise<ReturnRequestWithDetails[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('return_requests')
    .select('*, orders(id, shopify_order_id, shopify_order_number, fulfillment_status, total_amount, currency, processed_at, created_at), return_request_items(*, order_items(*)), return_request_events(*)')
    .eq('order_id', orderId)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(sortReturnRequest) as ReturnRequestWithDetails[];
}

export async function getReturnRequestsForUser(userId: string): Promise<ReturnRequestWithDetails[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('return_requests')
    .select('*, orders(id, shopify_order_id, shopify_order_number, fulfillment_status, total_amount, currency, processed_at, created_at), return_request_items(*, order_items(*)), return_request_events(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(sortReturnRequest) as ReturnRequestWithDetails[];
}

export async function getReturnRequestForUser(returnRequestId: string, userId: string): Promise<ReturnRequestWithDetails | null> {
  return getReturnRequestById(returnRequestId, userId);
}

/** Signs return photos for display. Only paths inside `userId`'s own folder are signed. */
export async function getSignedReturnMediaUrls(paths: string[], userId: string, expiresInSeconds = 60 * 30): Promise<SignedReturnMedia[]> {
  paths = paths.filter((path) => path.startsWith(`${userId}/`) && !path.includes('..'));
  if (paths.length === 0) return [];

  const supabase = createAdminClient();
  const signed = await Promise.all(
    paths.map(async (path) => {
      const { data, error } = await supabase.storage
        .from('returns')
        .createSignedUrl(path, expiresInSeconds);

      if (error || !data?.signedUrl) return null;
      return { path, signedUrl: data.signedUrl };
    }),
  );

  return signed.filter((item): item is SignedReturnMedia => Boolean(item));
}

/** Return tracking links are customer-entered; only http(s) links may be rendered. */
export function isSafeTrackingUrl(value: string | null): value is string {
  return Boolean(value) && httpUrl(value!);
}

export function canCancelReturnRequest(status: string) {
  return ['submitted', 'needs_more_info', 'approved', 'awaiting_customer_shipment'].includes(status);
}

export async function createReturnRequest(input: CreateReturnRequestInput): Promise<ReturnRequestWithDetails> {
  if (input.items.length === 0) {
    throw new Error('Select at least one item for the request.');
  }
  const desiredResolution = oneOf(input.desiredResolution, DESIRED_RESOLUTIONS, 'resolution');
  const reason = oneOf(input.reason, RETURN_REASONS, 'reason');
  const customerNote = optionalText(input.customerNote, 1000, 'Note');
  const requestedItems = input.items.map((item) => {
    if (typeof item?.orderItemId !== 'string') throw new Error('One or more selected items are not part of this order.');
    if (!Number.isInteger(item.quantity) || item.quantity < 1) throw new Error('Each item quantity must be a whole number of at least 1.');
    return {
      orderItemId: item.orderItemId,
      quantity: item.quantity,
      itemCondition: oneOf(item.itemCondition, ITEM_CONDITIONS, 'item condition'),
      reasonDetail: optionalText(item.reasonDetail, 300, 'Item detail'),
    };
  });
  if (new Set(requestedItems.map((item) => item.orderItemId)).size !== requestedItems.length) {
    throw new Error('Each item can only be listed once per request.');
  }
  // Photos must be files this user uploaded to their own folder in the private bucket;
  // the server signs these paths with the service role.
  const mediaUrls = input.mediaUrls ?? [];
  if (mediaUrls.length > MAX_MEDIA) throw new Error(`Upload up to ${MAX_MEDIA} photos.`);
  for (const path of mediaUrls) {
    if (typeof path !== 'string' || !path.startsWith(`${input.userId}/`) || path.includes('..')) {
      throw new Error('Invalid photo upload. Please upload your photos again.');
    }
  }
  if (['quality_issue', 'damaged_in_transit'].includes(reason) && mediaUrls.length === 0) {
    throw new Error('Add at least one photo for quality or transit damage review.');
  }

  const supabase = createAdminClient();
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select('*, order_items(*), shipments(*, shipment_events(*))')
    .eq('id', input.orderId)
    .eq('user_id', input.userId)
    .single();

  if (orderError || !order) throw new Error('Order not found.');

  const orderWithItems = order as OrderWithShipments;
  const itemMap = new Map((orderWithItems.order_items ?? []).map((item) => [item.id, item]));

  // Quantities not already held by this order's other requests.
  const { data: activeRequests, error: activeError } = await supabase
    .from('return_requests')
    .select('status, return_request_items(order_item_id, quantity), return_request_events(event_type, title)')
    .eq('order_id', input.orderId);
  if (activeError) throw new Error(activeError.message);
  const remainingQuantities = remainingReturnQuantities(orderWithItems.order_items ?? [], (activeRequests ?? []).map((request) => ({
    status: request.status,
    items: (request.return_request_items ?? []).map((item) => ({ orderItemId: item.order_item_id, quantity: item.quantity })),
    events: request.return_request_events ?? [],
  })));

  for (const item of requestedItems) {
    const orderItem = itemMap.get(item.orderItemId);
    if (!orderItem) throw new Error('One or more selected items are not part of this order.');
    const remaining = remainingQuantities.get(item.orderItemId) ?? 0;
    if (item.quantity > remaining) {
      throw new Error(remaining > 0
        ? `${orderItem.title}: only ${remaining} more can be requested (some are already in another request).`
        : `${orderItem.title} is already part of an open request.`);
    }
  }

  // The customer reports the issue; the merchant makes the eligibility and remedy decision.
  // Keep the legacy columns populated for schema compatibility without presenting an
  // automated approval or rejection as a business decision.
  const eligibilityStatus = 'review_required' as const;
  const notes = ['Your request will be reviewed by our support team. Please do not ship anything until you receive instructions.'];

  const requestData = {
      user_id: input.userId,
      order_id: input.orderId,
      request_number: requestNumber(),
      desired_resolution: desiredResolution,
      reason,
      eligibility_status: eligibilityStatus,
      status: 'submitted',
      policy_notes: notes,
      customer_note: customerNote,
      media_urls: mediaUrls,
  };
  const rpcItems = requestedItems.map((item) => ({
    order_item_id: item.orderItemId,
    quantity: item.quantity,
    item_condition: item.itemCondition,
    reason_detail: item.reasonDetail,
  }));
  const atomic = await supabase.rpc('create_return_request_atomic', {
    p_user_id: input.userId,
    p_order_id: input.orderId,
    p_request_number: requestData.request_number,
    p_desired_resolution: desiredResolution,
    p_reason: reason,
    p_policy_notes: notes,
    p_customer_note: customerNote,
    p_media_urls: mediaUrls,
    p_items: rpcItems,
  });

  let requestId = typeof atomic.data === 'string' ? atomic.data : null;
  if (atomic.error && ['PGRST202', '42883'].includes(atomic.error.code)) {
    // Compatibility release for the current production schema. Once the atomic
    // migration is applied this branch is no longer used.
    const { data: request, error: requestError } = await supabase
      .from('return_requests').insert(requestData).select('id').single();
    if (requestError) throw new Error(requestError.message);
    requestId = request.id;
    const rows = rpcItems.map((item) => ({ ...item, return_request_id: requestId! }));
    const { error: itemsError } = await supabase.from('return_request_items').insert(rows);
    if (itemsError) {
      await supabase.from('return_requests').delete().eq('id', requestId);
      throw new Error(itemsError.message);
    }
    const { error: eventError } = await supabase.from('return_request_events').insert({
      return_request_id: requestId,
      event_type: 'submitted',
      title: 'Return request submitted',
      description: notes.join(' '),
      metadata: { eligibility_status: eligibilityStatus },
    });
    if (eventError) {
      await supabase.from('return_requests').delete().eq('id', requestId);
      throw new Error(eventError.message);
    }
  } else if (atomic.error) {
    throw new Error(atomic.error.message);
  }
  if (!requestId) throw new Error('Return request could not be created.');

  await syncRequestToShopify(requestId, orderWithItems.shopify_order_id);
  const created = await getReturnRequestById(requestId, input.userId);
  if (!created) throw new Error('Return request could not be loaded.');
  try {
    await sendReturnNotifications(created, input.userId);
  } catch (error) {
    // The request is saved: a notification problem must not be reported as a failed submission.
    console.error('Return request notifications failed:', { requestNumber: created.request_number, error });
  }
  return created;
}

async function sendReturnNotifications(request: ReturnRequestWithDetails, userId: string) {
  const supabase = createAdminClient();
  const { data: userData } = await supabase.auth.admin.getUserById(userId);
  const customerEmail = userData.user?.email?.trim().toLowerCase() || null;
  const orderNumber = request.orders?.shopify_order_number;
  if (!customerEmail || !orderNumber) return;

  // The merchant opens these from an email, often hours later or after a queued retry.
  const signedPhotos = await getSignedReturnMediaUrls(request.media_urls, userId, 7 * 24 * 60 * 60);
  const messages = [
    {
      eventType: 'return_request_customer_confirmation',
      recipient: customerEmail,
      kind: 'return_customer' as const,
      payload: { to: customerEmail, requestNumber: request.request_number, orderNumber },
      send: () => sendReturnRequestConfirmation({ to: customerEmail, requestNumber: request.request_number, orderNumber }),
    },
    {
      eventType: 'return_request_merchant_notification',
      recipient: process.env.CONTACT_RECIPIENT_EMAIL ?? 'ykj2018720@gmail.com',
      kind: 'return_merchant' as const,
      payload: {
        requestNumber: request.request_number, orderNumber, customerEmail, reason: request.reason,
        note: request.customer_note,
        items: request.return_request_items.map((item) => ({ title: item.order_items.title, quantity: item.quantity })),
        photoUrls: signedPhotos.map((photo) => photo.signedUrl),
      },
      send: () => sendReturnRequestNotification({
        requestNumber: request.request_number,
        orderNumber,
        customerEmail,
        reason: request.reason,
        note: request.customer_note,
        items: request.return_request_items.map((item) => ({ title: item.order_items.title, quantity: item.quantity })),
        photoUrls: signedPhotos.map((photo) => photo.signedUrl),
      }),
    },
  ];

  for (const message of messages) {
    const identity = `${message.kind}:${request.request_number}`;
    try {
      await enqueueNotification(message.kind, identity, message.payload);
    } catch (error) {
      // Compatibility release: notification_jobs is created by the later migration.
      console.warn('Durable notification queue is not available yet:', error);
    }
    try {
      const result = await message.send();
      await supabase.from('notification_jobs' as never).update({
        status: 'sent', provider_message_id: result.id, sent_at: new Date().toISOString(), last_error: null,
      } as never).eq('identity', identity);
      await supabase.from('notification_logs').insert({
        order_id: request.orders?.id ?? null,
        channel: 'email',
        event_type: `${message.eventType}:${request.request_number}`,
        recipient: message.recipient,
        provider_message_id: result.id,
      });
    } catch (error) {
      console.error('Return request email failed:', { requestNumber: request.request_number, eventType: message.eventType, error });
      await supabase.from('return_request_events').insert({
        return_request_id: request.id,
        event_type: 'notification_pending',
        title: 'Email notification pending',
        description: 'The return request was saved successfully. Our team can still review it and resend the email notification.',
      });
    }
  }
}

export async function updateReturnTracking(input: {
  userId: string;
  returnRequestId: string;
  carrier?: unknown;
  trackingNumber: unknown;
  trackingUrl?: unknown;
}) {
  const trackingNumber = optionalText(input.trackingNumber, 64, 'Tracking number');
  if (!trackingNumber) throw new Error('Enter the return tracking number.');
  const carrier = optionalText(input.carrier, 64, 'Carrier');
  const trackingUrl = optionalText(input.trackingUrl, 500, 'Tracking link');
  if (trackingUrl && !httpUrl(trackingUrl)) throw new Error('Tracking link must start with http:// or https://.');

  const supabase = createAdminClient();
  const { data: request, error: requestError } = await supabase
    .from('return_requests')
    .select('id, status')
    .eq('id', input.returnRequestId)
    .eq('user_id', input.userId)
    .single();

  if (requestError || !request) throw new Error('Return request not found.');

  if (!['approved', 'awaiting_customer_shipment', 'customer_shipped'].includes(request.status)) {
    throw new Error('Tracking can be added after the return is approved.');
  }

  const { error } = await supabase
    .from('return_requests')
    .update({
      status: 'customer_shipped',
      return_carrier: carrier,
      return_tracking_number: trackingNumber,
      return_tracking_url: trackingUrl,
    })
    .eq('id', input.returnRequestId)
    .eq('user_id', input.userId);

  if (error) throw new Error(error.message);

  await supabase.from('return_request_events').insert({
    return_request_id: input.returnRequestId,
    event_type: 'customer_shipped',
    title: 'Return tracking added',
    description: trackingNumber,
  });

  return getReturnRequestById(input.returnRequestId, input.userId);
}

export async function cancelReturnRequest(input: {
  userId: string;
  returnRequestId: string;
}) {
  const supabase = createAdminClient();
  const request = await getReturnRequestById(input.returnRequestId, input.userId);

  if (!request) throw new Error('Return request not found.');
  if (!canCancelReturnRequest(request.status)) {
    throw new Error('This return request can no longer be cancelled online.');
  }

  const { error } = await supabase
    .from('return_requests')
    .update({
      status: 'closed',
      admin_notes: 'Customer cancelled this return request.',
    })
    .eq('id', input.returnRequestId)
    .eq('user_id', input.userId);

  if (error) throw new Error(error.message);

  await supabase.from('return_request_events').insert({
    return_request_id: input.returnRequestId,
    event_type: 'customer_cancelled',
    title: 'Return request cancelled',
    description: 'The customer cancelled this return request before return processing was completed.',
  });

  if (request.orders?.shopify_order_id) {
    await syncRequestToShopify(input.returnRequestId, request.orders.shopify_order_id);
  }

  return getReturnRequestById(input.returnRequestId, input.userId);
}

/** Best effort: the request is already committed, so a Shopify outage must never fail the caller. */
async function syncRequestToShopify(returnRequestId: string, shopifyOrderId: string) {
  try {
    await pushRequestToShopify(returnRequestId, shopifyOrderId);
  } catch (error) {
    console.error('Return request Shopify sync failed:', { returnRequestId, error });
  }
}

async function pushRequestToShopify(returnRequestId: string, shopifyOrderId: string) {
  const supabase = createAdminClient();
  const request = await getReturnRequestById(returnRequestId);
  if (!request) return;

  const result = await syncReturnRequestToShopify({
    orderId: shopifyOrderId,
    requestNumber: request.request_number,
    status: request.status,
    eligibilityStatus: request.eligibility_status,
    reason: request.reason,
    desiredResolution: request.desired_resolution,
    itemTitles: request.return_request_items.map((item) => item.order_items.title),
  }).catch((error: unknown) => ({
    // Timeouts and network errors are thrown; record them like any other failed sync.
    skipped: false,
    error: error instanceof Error ? error.message : 'Shopify request failed',
  }));

  await supabase
    .from('return_requests')
    .update({
      shopify_sync_status: result.skipped ? 'skipped' : result.error ? 'failed' : 'synced',
      shopify_sync_error: result.error,
      shopify_synced_at: result.error || result.skipped ? null : new Date().toISOString(),
    })
    .eq('id', returnRequestId);
}

async function getReturnRequestById(returnRequestId: string, userId?: string): Promise<ReturnRequestWithDetails | null> {
  const supabase = createAdminClient();
  let query = supabase
    .from('return_requests')
    .select('*, orders(id, shopify_order_id, shopify_order_number, fulfillment_status, total_amount, currency, processed_at, created_at), return_request_items(*, order_items(*)), return_request_events(*)')
    .eq('id', returnRequestId);

  if (userId) query = query.eq('user_id', userId);

  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  return data ? sortReturnRequest(data) as ReturnRequestWithDetails : null;
}

function sortReturnRequest(request: unknown) {
  const typed = request as ReturnRequestWithDetails;
  return {
    ...typed,
    return_request_events: (typed.return_request_events ?? [])
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
  };
}
