import logoMark from "@/assets/logo-mark.png";

/**
 * The supplied logo, exactly as delivered — a hand-drawn orange roof with a
 * curled flourish at the ridge.
 *
 * The master is a 447 px square with the mark sitting on black; the black is
 * keyed to transparency here, so one file works on paper and on the ink footer.
 * Its content measures 1.45:1 — close to square rather than a wide banner — so
 * it is sized by height and lands about 35–40 px wide beside the wordmark.
 *
 * `width`/`height` are the asset's real pixels so the header never reflows while
 * the PNG decodes; the class does the actual sizing.
 */
export function RoofMark({
  className = "h-[1.5rem] w-auto sm:h-[1.75rem]",
}: {
  className?: string;
}) {
  return (
    <img src={logoMark} alt="" width={400} height={277} decoding="async" className={className} />
  );
}

/**
 * Mark plus wordmark.
 *
 * `tone` is kept for the two call sites (header on paper, footer on ink) and
 * only labels the surface — the artwork carries itself on either one.
 */
export function BrandLockup({
  tone = "ink",
  className = "",
}: {
  tone?: "ink" | "paper";
  className?: string;
}) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`} data-tone={tone}>
      <RoofMark />
      <span className="font-display text-[1.125rem] font-semibold leading-none tracking-[-0.012em] whitespace-nowrap sm:text-[1.375rem]">
        Vanguard Roofing
      </span>
    </span>
  );
}
