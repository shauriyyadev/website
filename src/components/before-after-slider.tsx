import { useRef, useState } from "react";
import heroRoof from "@/assets/hero-roof.jpg";
import { siteConfig } from "@/config/site.config";

export function BeforeAfterSlider() {
  const [position, setPosition] = useState(52);
  const [dragging, setDragging] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  function move(clientX: number) {
    const node = frame.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, next)));
  }

  return (
    <div>
      <div
        ref={frame}
        className="relative aspect-[16/10] touch-none overflow-hidden rounded-xl border border-border/80 bg-ink"
        onPointerDown={(event) => {
          setDragging(true);
          event.currentTarget.setPointerCapture(event.pointerId);
          move(event.clientX);
        }}
        onPointerMove={(event) => {
          if (dragging) move(event.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <img
          src={heroRoof}
          alt="Roof after replacement"
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />
        <img
          src={heroRoof}
          alt="Roof before replacement"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          style={{
            filter: "grayscale(0.9) brightness(0.55) contrast(1.15) sepia(0.15)",
            clipPath: `inset(0 ${100 - position}% 0 0)`,
          }}
          draggable={false}
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 w-0.5 bg-paper shadow-[0_0_20px_oklch(0_0_0/55%)]"
          style={{ left: `${position}%` }}
        >
          <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-paper bg-ink/80 text-[0.625rem] font-extrabold text-paper backdrop-blur">
            ↔
          </span>
        </div>
        <span className="absolute left-3 top-3 rounded-full bg-ink/75 px-2.5 py-1 text-[0.625rem] font-bold uppercase tracking-[0.12em] text-paper/90 backdrop-blur">
          Before
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-copper px-2.5 py-1 text-[0.625rem] font-bold uppercase tracking-[0.12em] text-primary-foreground">
          After
        </span>
        <input
          aria-label="Before and after comparison position"
          type="range"
          min={4}
          max={96}
          value={Math.round(position)}
          onChange={(event) => setPosition(Number(event.target.value))}
          className="absolute inset-x-0 bottom-3 mx-auto w-[70%] cursor-ew-resize accent-[var(--copper)]"
        />
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {siteConfig.beforeAfter.map((project) => (
          <div key={`${project.city}-${project.material}`} className="rounded-lg border border-border/70 bg-card p-3">
            <p className="text-[0.625rem] font-bold uppercase tracking-[0.12em] text-copper">
              {project.city}
            </p>
            <p className="mt-1 text-[0.75rem] font-bold leading-snug">{project.material}</p>
            <p className="mt-1 text-[0.6875rem] leading-relaxed text-muted-foreground">
              {project.summary}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
