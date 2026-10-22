import Link from 'next/link';

export default function ShippingPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <p className="mb-2 text-xs font-medium uppercase tracking-[0.3em] text-gold-400">Help</p>
      <h1 className="font-serif text-4xl font-light text-ivory">Fulfillment Info</h1>
      <div className="mx-auto mt-4 mb-10 h-px w-12 bg-gold-400/40" />

      <div className="space-y-8 text-sm text-ivory-muted leading-relaxed">
        <section>
          <h2 className="mb-3 font-serif text-xl font-light text-ivory">Secure checkout</h2>
          <p>Your bag continues to Shopify&rsquo;s secure hosted checkout, where you can review the order before payment.</p>
        </section>

        <section>
          <h2 className="mb-3 font-serif text-xl font-light text-ivory">Shipping costs and taxes</h2>
          <p>Final shipping options, costs, and applicable taxes are shown at checkout before payment. Available options depend on the delivery address and current Shopify configuration.</p>
        </section>

        <section>
          <h2 className="mb-3 font-serif text-xl font-light text-ivory">Returns and questions</h2>
          <p>Review our <Link href="/pages/returns" className="underline">returns policy</Link> before ordering. For delivery questions not answered at checkout, <Link href="/pages/contact" className="underline">contact us</Link>.</p>
        </section>

        <section>
          <h2 className="mb-3 font-serif text-xl font-light text-ivory">Order tracking</h2>
          <p>After fulfillment begins, use the tracking details sent with your order or visit <Link href="/track" className="underline">Track Order</Link>.</p>
        </section>
      </div>
    </div>
  );
}
