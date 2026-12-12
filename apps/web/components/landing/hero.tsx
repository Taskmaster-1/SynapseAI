import { ArrowRight, Star } from "lucide-react";
import Link from "next/link";
import { Horizon } from "@/components/horizon";
import { ActionDemo } from "./action-demo";
import { formatStars, GITHUB } from "./github";
import { Magnetic } from "./motion";

export const SELF_HOST_LINES = [
  "git clone https://github.com/Taskmaster-1/SynapseAI",
  "cd SynapseAI && cp .env.example .env",
  "# add SYNAPSE_SECRET and a model key to .env",
  "docker compose up -d",
];

export function GitHubButton({ stars, size = "md" }: { stars: number | null; size?: "md" | "lg" }) {
  return (
    <Magnetic>
      <a
        href={GITHUB}
        className={`group inline-flex items-center gap-2 rounded-xl border border-fg/15 bg-white/70 font-medium text-fg transition-colors hover:border-fg/40 ${size === "lg" ? "h-14 px-6 text-[16px]" : "h-12 px-5 text-[15px]"}`}
      >
        <Star className="size-4 transition-[rotate,color] duration-500 group-hover:rotate-[144deg] group-hover:text-attention" />
        Star on GitHub
        {stars !== null && (
          <span className="tabular -mr-1 rounded-full bg-ink/[0.07] px-2 py-0.5 font-mono text-[12px]">
            {formatStars(stars)}
          </span>
        )}
      </a>
    </Magnetic>
  );
}

export function Hero({ stars }: { stars: number | null }) {
  return (
    <section className="welcome-hero relative isolate overflow-hidden px-4 text-center">
      <Horizon />
      <div className="relative mx-auto max-w-[990px]">
        <a
          href="#self-host"
          className="landing-rise inline-flex items-center gap-2 rounded-full border border-accent/15 bg-white/70 px-3.5 py-1.5 text-12 font-medium text-accent transition-colors hover:bg-accent-soft"
        >
          <span className="signal size-1.5 rounded-full bg-accent" /> Open source · Self-hosted{" "}
          <ArrowRight className="size-3.5" />
        </a>
        <h1 className="hero-title">
          <span className="landing-line">
            <span>Hand off the work.</span>
          </span>
          <span className="landing-line font-serif font-normal text-accent italic">
            <span>Keep the last word.</span>
          </span>
        </h1>
        <p className="landing-rise mx-auto max-w-[550px] text-[16px] leading-[1.55] text-fg-muted sm:text-[18px]">
          Synapse drafts replies, schedules meetings and works across your apps. You decide what
          goes out.
        </p>
        <div className="hero-actions landing-rise flex flex-wrap items-center justify-center gap-3">
          <Magnetic>
            <Link href="/sign-up" className="btn btn-primary h-12 rounded-xl px-5 text-[15px]">
              Get started <ArrowRight className="size-4" />
            </Link>
          </Magnetic>
          <GitHubButton stars={stars} />
        </div>
        <ActionDemo />
      </div>
    </section>
  );
}
