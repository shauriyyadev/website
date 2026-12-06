import { useRef, useState } from "react";
import { ChevronsLeftRight, Clock, MapPin } from "lucide-react";
import heroRoof from "@/assets/hero-roof.jpg";
import { siteConfig, type ProjectConfig } from "@/config/site.config";

const FILTERS = ["All", "Storm / Hail", "Full Replacement", "Metal", "Repair"] as const;

const BEFORE_FILTER = "grayscale(0.85) brightness(0.6) contrast(1.14) sepia(0.14)";
const AFTER_FILTER = "saturate(1.06) contrast(1.04) brightness(1.02)";

export function ProjectGallery() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [activeId, setActiveId] = useState(siteConfig.projects[0]?.id ?? "");

  const filtered =
    filter === "All"
      ? siteConfig.projects
      : siteConfig.projects.filter((project) => project.tags.includes(filter));
  const active =
    filtered.find((project) => project.id === activeId) ?? filtered[0] ?? siteConfig.projects[0]!;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter projects">
        {FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => setFilter(option)}
            className={`rounded-full border px-3.5 py-1.5 text-[0.75rem] font-bold transition ${
              filter === option
                ? "border-ink bg-ink text-paper"
                : "border-border bg-card text-foreground/75 hover:border-copper hover:text-copper"
            }`}
          >
            {option}
          </button>
        ))}
        <span className="ml-auto text-[0.6875rem] font-semibold text-muted-foreground">
          {filtered.length} local {filtered.length === 1 ? "project" : "projects"}
        </span>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <ProjectComparison project={active} />

        <div className="grid gap-2.5">
          {filtered.map((project) => (
            <button
              key={project.id}
              type="button"
              onClick={() => setActiveId(project.id)}
              aria-pressed={active.id === project.id}
              className={`group grid grid-cols-[5.5rem_1fr] items-stretch gap-3 rounded-lg border p-2 text-left transition ${
                active.id === project.id
                  ? "border-copper bg-copper-soft/40"
                  : "border-border/80 bg-card hover:border-copper/60"
              }`}
            >
              <span className="relative block h-[4.25rem] overflow-hidden rounded-[0.3rem] bg-ink">
                <img
                  src={heroRoof}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ filter: BEFORE_FILTER }}
                />
                <img
                  src={heroRoof}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ filter: AFTER_FILTER, clipPath: "inset(0 0 0 52%)" }}
                />
                <span className="absolute inset-y-0 left-1/2 w-px bg-paper/80" aria-hidden="true" />
              </span>
              <span className="min-w-0 py-0.5">
                <span className="flex items-center gap-1.5 text-[0.625rem] font-bold uppercase tracking-[0.08em] text-copper">
                  <MapPin className="h-3 w-3" /> {project.city} · {project.neighborhood}
                </span>
                <span className="mt-0.5 block truncate text-[0.8125rem] font-extrabold">
                  {project.material}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[0.625rem] text-muted-foreground">
                  <Clock className="h-3 w-3" /> {project.timeline} · {project.duration}
                </span>
              </span>
            </button>
          ))}
          {filtered.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-card px-4 py-6 text-center text-[0.8125rem] text-muted-foreground">
              No projects in that category yet. Pick another filter or ask for recent work nearby.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ProjectComparison({ project }: { project: ProjectConfig }) {
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  function move(clientX: number) {
    const node = frame.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(3, Math.min(97, next)));
  }

  return (
    <figure className="overflow-hidden rounded-xl border border-border/90 bg-card">
      <div
        ref={frame}
        className="relative aspect-[16/10] touch-none overflow-hidden bg-ink"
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
          alt={`Finished ${project.material.toLowerCase()} roof in ${project.neighborhood}, ${project.city}`}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: AFTER_FILTER }}
          draggable={false}
        />
        <img
          src={heroRoof}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: BEFORE_FILTER, clipPath: `inset(0 ${100 - position}% 0 0)` }}
          draggable={false}
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 w-[2px] bg-paper shadow-[0_0_18px_oklch(0_0_0/55%)]"
          style={{ left: `${position}%` }}
        >
          <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-paper bg-ink/85 text-paper">
            <ChevronsLeftRight className="h-4 w-4" />
          </span>
        </div>
        <span className="absolute left-3 top-3 rounded-[0.25rem] bg-ink/80 px-2 py-1 text-[0.5625rem] font-bold uppercase tracking-[0.12em] text-paper/90">
          Before
        </span>
        <span className="absolute right-3 top-3 rounded-[0.25rem] bg-copper px-2 py-1 text-[0.5625rem] font-bold uppercase tracking-[0.12em] text-primary-foreground">
          After
        </span>
        <input
          aria-label={`Before and after slider for ${project.neighborhood}, ${project.city}`}
          type="range"
          min={3}
          max={97}
          value={Math.round(position)}
          onChange={(event) => setPosition(Number(event.target.value))}
          className="absolute inset-x-0 bottom-3 mx-auto w-[70%] cursor-ew-resize accent-[var(--copper)]"
        />
      </div>
      <figcaption className="p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-[0.625rem] font-extrabold uppercase tracking-[0.1em] text-copper">
            <MapPin className="h-3 w-3" /> {project.city} · {project.neighborhood}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[0.625rem] font-semibold text-muted-foreground">
            <Clock className="h-3 w-3" /> {project.timeline} · {project.duration}
          </span>
        </div>
        <p className="mt-1.5 font-display text-[1rem] font-extrabold leading-snug">
          {project.material}
        </p>
        <p className="mt-1 text-[0.8125rem] leading-[1.65] text-muted-foreground">
          {project.summary}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-border bg-background px-2 py-0.5 text-[0.5625rem] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
