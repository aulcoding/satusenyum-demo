/** The 8-point star tile, foreground at 5%. Only the confirmed-donation page (DESIGN.md §5). */
export function Girih() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full text-foreground opacity-[0.05]"
      aria-hidden
    >
      <defs>
        <pattern id="girih" width="48" height="48" patternUnits="userSpaceOnUse">
          <path
            d="M24 4l5 11 11-5-5 11 11 5-11 5 5 11-11-5-5 11-5-11-11 5 5-11-11-5 11-5-5-11 11 5z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#girih)" />
    </svg>
  );
}
