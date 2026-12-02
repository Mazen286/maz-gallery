// Content shows at once, for everyone (owner, 26 Nov 2026: fading sections in as they scrolled into view
// felt like the page loading). `immediate` is for content that is on screen when the page opens (a room's
// title): it rises once, with a CSS animation that starts on first paint, so it never waits for the page's
// JavaScript; `delay` staggers those. Anything else is simply shown.
export function FadeIn({
  children,
  delay = 0,
  className = "",
  immediate = false,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
  immediate?: boolean
}) {
  if (immediate) {
    return (
      <div className={`animate-rise-in ${className}`} style={delay ? { animationDelay: `${delay}ms` } : undefined}>
        {children}
      </div>
    )
  }
  return <div className={className || undefined}>{children}</div>
}
