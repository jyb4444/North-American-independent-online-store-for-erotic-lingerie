import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/admin-access';
import { createAdminClient } from '@/lib/supabase/server';
import { getSignedReturnMediaUrls } from '@/lib/returns';
import ModerationActions from '@/components/admin/ModerationActions';

const ACTIONS = [
  { value: 'needs_more_info', label: 'Need info' },
  { value: 'approved', label: 'Approve' },
  { value: 'rejected', label: 'Reject' },
  { value: 'received', label: 'Received' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'closed', label: 'Close' },
];

export default async function AdminReturnsPage() {
  if (!await currentAdmin()) redirect('/account');
  const { data } = await createAdminClient()
    .from('return_requests')
    .select('id,user_id,request_number,status,reason,customer_note,media_urls,created_at,orders(shopify_order_number)')
    .order('created_at', { ascending: false })
    .limit(100);
  const requests = await Promise.all((data ?? []).map(async (request) => ({
    ...request,
    photos: request.user_id ? await getSignedReturnMediaUrls(request.media_urls ?? [], request.user_id) : [],
  })));

  return (
    <main className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="font-serif text-3xl">Return Requests</h1>
      <div className="mt-8 space-y-4">
        {requests.map((request) => (
          <article key={request.id} className="border border-gold-600/20 p-5">
            <p className="text-xs text-ivory-dim">{request.request_number} · {request.status} · {request.reason}</p>
            <p className="mt-2">{request.customer_note || 'No customer note.'}</p>
            {request.photos.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {request.photos.map((photo, index) => (
                  <a key={photo.path} href={photo.signedUrl} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, must not be cached by the image optimizer */}
                    <img src={photo.signedUrl} alt={`Return photo ${index + 1}`} className="h-24 w-20 border border-wine-700 object-cover" />
                  </a>
                ))}
              </div>
            )}
            <ModerationActions endpoint={`/api/admin/returns/${request.id}`} actions={ACTIONS} />
          </article>
        ))}
      </div>
    </main>
  );
}
