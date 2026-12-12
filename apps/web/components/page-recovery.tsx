import { ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Horizon } from "@/components/horizon";
import { Brand } from "@/components/ui";

export function PageRecovery({ retry }: { retry?: () => void }) {
  return (
    <main className="landing relative isolate flex min-h-dvh flex-col items-center overflow-hidden bg-paper px-5 pt-10 pb-[clamp(150px,28vh,310px)] text-center">
      <Horizon />
      <Link href="/" className="relative" aria-label="Synapse home">
        <Brand animated />
      </Link>
      <section className="relative my-auto py-14">
        <p className="eyebrow text-accent">{retry ? "Page error" : "404"}</p>
        <h1 className="mt-4 text-[clamp(40px,6vw,78px)] font-medium leading-[1.04] tracking-[-0.055em] text-ink">
          {retry ? "Couldn’t load " : "Page "}
          <span className="font-serif text-[1.12em] font-normal tracking-[-0.03em] text-accent italic">
            {retry ? "this page." : "not found."}
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-[38ch] text-[15px] text-fg-muted">
          {retry
            ? "Try again or return to your Synapse home."
            : "Check the link or head back to Synapse."}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          {retry && (
            <button type="button" className="btn btn-primary" onClick={retry}>
              <RefreshCw className="size-4" /> Try again
            </button>
          )}
          <Link href="/" className={retry ? "btn bg-surface" : "btn btn-primary"}>
            <ArrowLeft className="size-4" /> Back home
          </Link>
        </div>
      </section>
    </main>
  );
}
