import { Check, Star } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand, BrandGlyph } from "@/components/ui";
import { formatStars, GITHUB } from "./github";

/**
 * Nav, footer and page frame shared by the marketing pages. `home` is the landing page's
 * own path for in-page anchors: "" on the landing itself, "/welcome" elsewhere (a
 * signed-in visitor's "/" is their workspace, not the landing).
 */
export function Nav({ home = "", stars = null }: { home?: string; stars?: number | null }) {
  return (
    <header className="sticky top-0 z-[80] border-b border-line/60 bg-white/90 px-4 backdrop-blur-xl sm:px-8">
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center gap-4 md:gap-10">
        <Link href={home || "/"} aria-label="Synapse home" className="flex items-center gap-2">
          <Brand animated />
        </Link>
        <nav className="hidden items-center gap-6 text-13 font-medium text-fg-muted md:flex">
          <a href={`${home}#tour`} className="hover:text-accent">
            Product
          </a>
          <a href={`${home}#features`} className="hover:text-fg">
            Features
          </a>
          <Link href="/trust" className="hover:text-fg">
            Trust
          </Link>
          <a href={GITHUB} className="inline-flex items-center gap-1.5 hover:text-fg">
            GitHub
            {stars !== null && (
              <span className="tabular inline-flex items-center gap-0.5 font-mono text-[12px]">
                <Star className="size-3" />
                {formatStars(stars)}
              </span>
            )}
          </a>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Link
            href="/sign-in"
            className="inline-flex h-10 items-center rounded-xl px-2 text-13 font-medium text-fg-muted hover:text-fg sm:px-4"
          >
            Sign in
          </Link>
          <Link href="/sign-up" className="btn btn-primary h-10 px-3 sm:px-4">
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="relative z-[70] bg-paper px-5 pb-10 sm:px-8">
      <div className="mx-auto max-w-[1440px] border-t border-ink/15 pt-8">
        <div className="flex flex-col gap-6 text-[14px] text-fg-muted sm:flex-row sm:items-center">
          <span className="flex items-center gap-2 text-fg">
            <BrandGlyph className="size-5" />
            <span className="font-semibold">Synapse</span>
          </span>
          <nav className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={GITHUB} className="hover:text-fg">
              GitHub
            </a>
            <a href={`${GITHUB}#readme`} className="hover:text-fg">
              Docs
            </a>
            <Link href="/trust" className="hover:text-fg">
              Trust
            </Link>
            <Link href="/trust#disclosure" className="hover:text-fg">
              Report a vulnerability
            </Link>
            <a href={`${GITHUB}/blob/main/LICENSE`} className="hover:text-fg">
              MIT License
            </a>
            <Link href="/sign-in" className="hover:text-fg">
              Sign in
            </Link>
          </nav>
          <p className="flex items-center gap-1.5 sm:ml-auto">
            <Check className="size-4 text-accent" /> Asks before it acts. Less over time.
          </p>
        </div>
      </div>
    </footer>
  );
}

export function MarketingFrame({
  children,
  home,
  stars,
}: {
  children: ReactNode;
  home?: string;
  stars?: number | null;
}) {
  return (
    <div className="landing landing-grain min-h-dvh overflow-x-clip">
      <Nav home={home} stars={stars} />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
