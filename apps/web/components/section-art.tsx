import {
  BookOpen,
  ChartNoAxesCombined,
  Check,
  Clock3,
  FolderOpen,
  Layers3,
  Link2,
  Plug,
  Settings2,
  Sparkles,
  Star,
  UserRound,
  Zap,
} from "lucide-react";

const art = {
  activity: [ChartNoAxesCombined, Layers3, "#007e83", "#1dc6ae", "#395ee7"],
  automations: [Clock3, Zap, "#2e48d0", "#718bff", "#fb8a2d"],
  skills: [BookOpen, Sparkles, "#7637d8", "#af83fa", "#ff8363"],
  knowledge: [FolderOpen, Star, "#dd650b", "#ffb236", "#4a77ef"],
  connections: [Plug, Link2, "#1857d4", "#40acf5", "#724de4"],
  settings: [Settings2, UserRound, "#3950bb", "#7c93ef", "#159f91"],
  inbox: [Check, Star, "#127874", "#22b89f", "#f28a26"],
} as const;

export type SectionKind = keyof typeof art;

// The small badge lands after the main illustration on page entry.
export function SectionArt({ kind }: { kind: SectionKind }) {
  const [Main, Small, from, to, accent] = art[kind];
  return (
    <span aria-hidden="true" className="section-art">
      <span className="art-page" style={{ background: to }} />
      <span className="art-front" style={{ background: `linear-gradient(145deg,${to},${from})` }}>
        <Main strokeWidth={1.9} className="size-[57%]" />
      </span>
      <span className="art-badge" style={{ background: accent }}>
        <Small strokeWidth={2.4} className="size-[58%]" />
      </span>
    </span>
  );
}
