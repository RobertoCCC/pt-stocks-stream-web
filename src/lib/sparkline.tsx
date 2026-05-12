import type { SparklinePoint } from "./useStocksWs";

interface SparklineProps {
  points: SparklinePoint[];
  width?: number;
  height?: number;
  /**
   * Tailwind-friendly stroke colour. Defaults to currentColor so the
   * parent's text colour cascades — useful for green/red coloring based
   * on the price change.
   */
  className?: string;
}

/**
 * Minimal SVG sparkline. Renders nothing if we don't have at least two
 * points (a single dot doesn't communicate a trend).
 *
 * Y-axis is auto-scaled per call — the chart shows relative movement, not
 * absolute price. That's the right choice for a wall of 20 sparklines
 * with wildly different price ranges (PHR at 0.08 vs JMT at 18.91).
 */
export function Sparkline({
  points,
  width = 96,
  height = 28,
  className = "text-zinc-400",
}: SparklineProps) {
  if (points.length < 2) {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden
      />
    );
  }
  const prices = points.map((p) => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const step = width / (points.length - 1);

  const d = points
    .map((p, i) => {
      const x = i * step;
      const y = height - ((p.price - min) / range) * height;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      aria-hidden
    >
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
