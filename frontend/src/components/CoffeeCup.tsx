const BEANS: [number, number, number][] = [
  [78, 150, -30], [64, 205, 20], [92, 262, 60], [118, 98, 15], [330, 92, 40],
  [352, 262, -20], [300, 330, 70], [150, 335, 10], [48, 300, -45],
];

export function BeanMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <ellipse cx="16" cy="16" rx="11" ry="14" transform="rotate(30 16 16)" fill="#c98e5a" />
      <path d="M9 24c6-4 8-12 14-16" stroke="#06151f" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export default function CoffeeCup({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label="Cup of coffee on a saucer with coffee beans">
      <defs>
        <radialGradient id="cc-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#7dd3f0" stopOpacity="0.35" />
          <stop offset="1" stopColor="#7dd3f0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cc-saucer" cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#b6ecfb" />
          <stop offset="1" stopColor="#5bbfe0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="198" fill="url(#cc-glow)" />
      <circle cx="206" cy="212" r="150" fill="#000" opacity="0.28" />
      <circle cx="200" cy="200" r="150" fill="url(#cc-saucer)" />
      <circle cx="200" cy="200" r="126" fill="none" stroke="#e4f8fe" strokeOpacity="0.55" strokeWidth="2" />
      {BEANS.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <ellipse rx="15" ry="10" fill="#5a3320" />
          <path d="M-13 0Q0-5 13 0" stroke="#24120a" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <rect x="268" y="184" width="44" height="34" rx="16" fill="#3fb0d6" />
      <circle cx="200" cy="200" r="92" fill="#f4fbfd" />
      <circle cx="200" cy="200" r="76" fill="#dcecf2" />
      <circle cx="200" cy="200" r="66" fill="#2a1710" />
      <circle cx="200" cy="200" r="61" fill="none" stroke="#9c6a45" strokeWidth="5" opacity="0.7" />
      <path d="M156 178a52 52 0 0 1 36-24" stroke="#fff" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}
