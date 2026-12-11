import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <div className="font-display text-7xl italic text-gold">404</div>
      <h1 className="mt-4 text-2xl font-semibold">This square is empty.</h1>
      <p className="mt-2 text-muted">The page you were looking for doesn&apos;t exist.</p>
      <Link href="/" className="mt-8 inline-block rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-black">
        Back to search
      </Link>
    </div>
  );
}
