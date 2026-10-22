import { publicPageMetadata } from '@/lib/seo';

export const metadata = {
  ...publicPageMetadata({
    title: 'Shipping & Fulfillment',
    description: 'Learn how secure checkout, shipping costs, taxes, returns and order tracking work at Self Love.',
    path: '/pages/shipping',
  }),
};

export default function PageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
