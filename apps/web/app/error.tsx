"use client";

import { PageRecovery } from "@/components/page-recovery";

export default function PageError({ retry }: { retry: () => void }) {
  return <PageRecovery retry={retry} />;
}
