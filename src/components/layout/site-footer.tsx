import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="bg-foreground text-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 py-12 md:flex-row md:items-end md:justify-between md:px-8">
        <div className="max-w-sm">
          <Link href="/" className="text-2xl font-extrabold tracking-tight">
            rasoi<span className="text-accent">go</span>
          </Link>
          <p className="text-background/70 mt-3 text-sm leading-relaxed">
            Your home. Your kitchen. Your cook. Made for the way Pune eats at
            home.
          </p>
        </div>
        <div className="text-background/80 flex flex-wrap gap-x-6 gap-y-3 text-sm">
          <Link href="/how-it-works" className="hover:text-background">
            How it works
          </Link>
          <Link href="/services" className="hover:text-background">
            Services
          </Link>
          <Link href="/contact" className="hover:text-background">
            Contact
          </Link>
          <Link href="/become-a-cook" className="hover:text-background">
            Become a cook
          </Link>
        </div>
        <p className="text-background/60 text-xs">
          © {new Date().getFullYear()} RasoiGo · Pune, Maharashtra
        </p>
      </div>
    </footer>
  );
}
