import { useId } from "react";

// The same relief, cropped into the workspace greeting and the account pages.
// Contour lines reuse each ridge so the SVG stays small at any screen density.
const ridges = [
  "M-80 85 Q-5 42 68 94 T196 120 Q253 84 310 131 T436 183 Q486 165 567 212 T707 243 Q778 211 836 211 T1002 157 Q1049 108 1108 144 T1212 124 Q1292 54 1370 82 T1520 54",
  "M-80 120 C66 14 130 216 268 156 S436 250 594 238 S728 274 849 244 S991 198 1075 192 S1224 38 1345 111 S1464 107 1520 87",
  "M-80 80 C50 92 96 120 166 184 S308 246 402 212 S523 302 682 288 S913 299 1012 229 S1175 230 1271 161 S1438 105 1520 125",
  "M-80 178 C54 261 148 111 300 224 S475 277 603 299 S781 343 894 313 S1012 201 1162 234 S1396 60 1520 123",
  "M-80 124 C20 100 68 255 238 251 S396 325 568 325 S789 381 977 318 S1168 289 1275 223 S1430 163 1520 193",
  "M-80 224 C56 202 136 313 279 297 S448 355 602 354 S759 412 922 375 S1140 283 1224 298 S1404 196 1520 203",
  "M-80 227 C12 197 110 356 270 336 C407 315 512 431 711 398 S953 403 1164 340 S1334 358 1520 239",
];

const birds = [
  [1172, 58, 1.1],
  [1132, 36, 0.78],
  [1206, 29, 0.6],
  [1107, 79, 0.52],
  [263, 86, 0.73],
  [237, 67, 0.5],
] as const;

export function Horizon({ compact = false }: { compact?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <div aria-hidden="true" className={compact ? "horizon horizon-compact" : "horizon"}>
      <svg
        aria-hidden="true"
        viewBox={compact ? "864 -16 576 302" : "0 0 1440 420"}
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        height="100%"
      >
        <defs>
          <linearGradient id={`${id}sun`} x2="0" y2="1">
            <stop stopColor="#ffb05c" />
            <stop offset="1" stopColor="#ffdf98" />
          </linearGradient>
          <linearGradient id={`${id}fade`} x2="0" y2="1">
            <stop stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity=".32" />
          </linearGradient>
          {ridges.map((d, i) => (
            <path key={d} d={d} id={id + i} />
          ))}
        </defs>
        <g className="daylight">
          <circle cx="1246" cy="108" r="70" fill="#ffce80" opacity=".12" />
          <circle cx="1246" cy="108" r="50" fill={`url(#${id}sun)`} />
        </g>
        {compact ? (
          <g className="moonlight">
            <path fill="#fff1c3" d="M1254 57a49 49 0 1 0 35 77 47 47 0 0 1-35-77Z" />
            {[
              [1175, 49],
              [1111, 100],
              [1345, 37],
              [1400, 59],
              [1037, 48],
              [1224, 13],
              [1190, 91],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="2.3" fill="#cde4ff" />
            ))}
          </g>
        ) : null}
        <g className="flight" stroke="#35538b" strokeWidth="2" fill="none" strokeLinecap="round">
          {birds.map(([x, y, s]) => (
            <path
              key={x}
              transform={`translate(${x} ${y}) scale(${s}) rotate(-9)`}
              d="M-9 -3Q-3 -4 0 2Q3 -3 9 -3"
            />
          ))}
        </g>
        {ridges.map((d, i) => (
          <g key={d} className={`ridge ridge-${i}`}>
            <path
              d={`${d} V490 H-80Z`}
              fill={
                ["#e4efff", "#d3e4ff", "#b7d4ff", "#91b9fc", "#6995ef", "#4476df", "#254fb7"][i]
              }
            />
            <path d={`${d} V490 H-80Z`} fill={`url(#${id}fade)`} />
            <g
              stroke={i > 3 ? "#f2f8ff" : "#577ac5"}
              strokeWidth=".9"
              opacity={i > 3 ? ".48" : ".26"}
              fill="none"
            >
              {Array.from({ length: 24 }, (_, j) => (j + 1) * 4).map((y) => (
                <use key={y} href={`#${id}${i}`} transform={`translate(0 ${y})`} />
              ))}
            </g>
            <use
              href={`#${id}${i}`}
              className="ridge-light"
              stroke="#fff"
              strokeWidth="1.6"
              fill="none"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
