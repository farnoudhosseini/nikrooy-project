// farnoudhosseini */ Decorative activity wave for the hero: no axes, no numbers, no interaction. It sits above
// the hero background and behind every card, so the tiles and the dial stay readable.

const series = [5, 8, 6, 10, 8, 12, 10, 14, 12, 16, 14, 18, 16, 20, 18, 22];
const WIDTH = 120;
const HEIGHT = 48;

const points = series.map((value, index) => {
  const x = (index / (series.length - 1)) * WIDTH;
  // farnoudhosseini */ Newest on the left keeps the wave in step with the panel's reading direction.
  const flipped = WIDTH - x;
  const y = HEIGHT - 4 - (value / 24) * (HEIGHT - 8);
  return [flipped, y] as const;
});

// farnoudhosseini */ Catmull-Rom to cubic Bézier, so the wave is soft rather than polygonal.
const linePath = points.reduce((path, point, index) => {
  if (index === 0) return `M${point[0].toFixed(2)} ${point[1].toFixed(2)}`;

  const previous = points[index - 1] ?? point;
  const beforePrevious = points[index - 2] ?? previous;
  const next = points[index + 1] ?? point;

  const c1x = previous[0] + (point[0] - beforePrevious[0]) / 6;
  const c1y = previous[1] + (point[1] - beforePrevious[1]) / 6;
  const c2x = point[0] - (next[0] - previous[0]) / 6;
  const c2y = point[1] - (next[1] - previous[1]) / 6;

  return `${path} C${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${point[0].toFixed(2)} ${point[1].toFixed(2)}`;
}, "");

const areaPath = `${linePath} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z`;

export function HeroActivityChart() {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    >
      <defs>
        <linearGradient id="hero-activity-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="white" stopOpacity="0.16" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>

      <path d={areaPath} fill="url(#hero-activity-fill)" className="hero-chart-fill" />
      <path
        d={linePath}
        fill="none"
        stroke="white"
        strokeOpacity="0.3"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        pathLength={1}
        className="hero-chart-line"
      />
    </svg>
  );
}
