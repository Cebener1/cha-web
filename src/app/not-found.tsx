import Link from 'next/link';
import { Home, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <section className="bg-hero-glow">
      <div className="container-x flex min-h-[70vh] flex-col items-center justify-center py-20 text-center text-white">
        <p className="font-heading text-8xl font-extrabold text-brand-gold">404</p>
        <h1 className="mt-4 text-3xl font-bold text-white sm:text-4xl">Page not found</h1>
        <p className="mt-3 max-w-md text-sm leading-7 text-blue-100/90">
          The page you are looking for may have been moved or no longer exists. Let&apos;s get you back on track.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-gold">
            <Home className="h-4 w-4" /> Back to Home
          </Link>
          <Link href="/news" className="btn-ghost-light">
            <Search className="h-4 w-4" /> Browse News
          </Link>
        </div>
      </div>
    </section>
  );
}
