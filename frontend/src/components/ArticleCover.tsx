import { useState } from "react";
import { coverFor } from "@/lib/entries";
import type { Summary } from "@/types";

// Small, theme-aware illustrations for posts without an explicit cover.
function Diagram({ kind }: { kind: string }) {
  if (kind === "cache") {
    return (
      <>
        <text x="1" y="13">
          KV CACHE
        </text>
        <path d="M147 9h18m-5-5 5 5-5 5" className="diagram-line" />
        {["K", "V"].map((label, row) => (
          <g key={label} transform={`translate(1 ${27 + row * 30})`}>
            <text y="17">{label}</text>
            <g className={row ? "mint" : "blue"}>
              {[24, 54, 84, 114].map((x) => (
                <rect key={x} x={x} width="23" height="23" rx="4" />
              ))}
              <rect
                x="144"
                width="23"
                height="23"
                rx="4"
                fill="none"
                stroke="currentColor"
                strokeDasharray="3 2"
                strokeWidth="1.5"
              />
              <path d="M151 11.5h9m-4.5-4.5v9" className="diagram-line" />
            </g>
          </g>
        ))}
      </>
    );
  }
  if (kind === "storage") {
    return (
      <>
        <text x="1" y="13">
          STORAGE
        </text>
        <path className="diagram-line" d="M24 41v12h120V41M84 36v31" />
        {[1, 61, 121].map((x) => (
          <g key={x} transform={`translate(${x} 25)`}>
            <rect width="46" height="17" rx="4" className="blue" />
            <circle cx="36" cy="8.5" r="2.5" className="led" />
          </g>
        ))}
        <rect x="37" y="65" width="94" height="16" rx="4" className="mint" />
      </>
    );
  }
  if (kind === "distributed") {
    return (
      <>
        <text x="1" y="13">
          DISTRIBUTED
        </text>
        <path
          className="diagram-line"
          d="M29 52 H54 V32 H86 M54 52 V73 H86 M100 32 H116 V73 H100 M116 52 H140"
        />
        <rect x="1" y="41" width="31" height="22" rx="5" className="blue" />
        <rect x="70" y="22" width="30" height="20" rx="4" className="mint" />
        <rect x="70" y="62" width="30" height="20" rx="4" className="mint" />
        <rect x="138" y="41" width="31" height="22" rx="5" className="blue" />
      </>
    );
  }
  if (kind === "inference") {
    return (
      <>
        <text x="1" y="13">
          INFERENCE
        </text>
        {[29, 49, 69].map((y, i) => (
          <g key={y} transform={`translate(1 ${y})`}>
            <rect width={74 + i * 24} height="13" rx="3" className="blue" />
            <rect
              x={80 + i * 24}
              width="18"
              height="13"
              rx="3"
              className="mint"
            />
          </g>
        ))}
      </>
    );
  }
  return (
    <>
      <text x="1" y="13">
        SOURCE
      </text>
      <path
        className="diagram-line"
        d="m140 4-6 5 6 5m19-10 6 5-6 5m-7-12-5 14"
      />
      {[90, 134, 92, 63].map((len, i) => (
        <g
          key={i}
          transform={`translate(${i === 0 || i === 3 ? 1 : 18} ${27 + i * 15})`}
        >
          <rect width={i % 2 ? 36 : 25} height="8" rx="3" className="mint" />
          <rect
            x={i % 2 ? 43 : 32}
            width={len - 35}
            height="8"
            rx="3"
            className="blue"
          />
        </g>
      ))}
    </>
  );
}

export default function ArticleCover({
  entry,
  priority,
}: {
  entry: Summary;
  priority: boolean;
}) {
  const source = coverFor(entry);
  const [failed, setFailed] = useState("");
  const kind = failed === source ? "station" : source;
  const image = kind.startsWith("/");
  return (
    <div
      aria-hidden="true"
      className={
        "note-art " +
        (image
          ? "image-cover"
          : kind === "station"
            ? "station-cover"
            : "diagram-cover")
      }
    >
      {image ? (
        <img
          src={source}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          alt=""
          onError={() => setFailed(source)}
        />
      ) : kind === "station" ? (
        <div>
          PANPAN
          <span>
            STATION<b>.</b>
          </span>
        </div>
      ) : (
        <svg viewBox="0 0 170 84" focusable="false">
          <Diagram kind={kind} />
        </svg>
      )}
    </div>
  );
}
