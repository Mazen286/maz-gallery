// The "opens elsewhere" arrow after a link's words. A drawn line, never the ↗ character: iPhones draw that as a blue
// boxed emoji. Its stroke draws 1.5 px at a 14 px label (2 units of 16 at 0.85em). It takes the text's colour, so it reads as part of the words on dark and light buttons alike.
export function ArrowOut({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 16 16"
      width="0.85em"
      height="0.85em"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block shrink-0 ${className}`}
    >
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  )
}
