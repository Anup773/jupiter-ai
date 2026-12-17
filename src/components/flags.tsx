// Simple, dependency-free SVG flags (emoji flags do not show on Windows).
// All flags are drawn in a 60 x 30 box.

type FlagProps = { code: string; className?: string };

function starPoints(cx: number, cy: number, outer: number, points: number, innerRatio: number) {
  const inner = outer * innerRatio;
  const out: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = ((-90 + (i * 180) / points) * Math.PI) / 180;
    out.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return out.join(" ");
}

function Star({ cx, cy, r, points = 5, fill = "#fff", stroke, strokeWidth }: {
  cx: number; cy: number; r: number; points?: number; fill?: string; stroke?: string; strokeWidth?: number;
}) {
  return (
    <polygon
      points={starPoints(cx, cy, r, points, points === 5 ? 0.382 : 0.5)}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  );
}

function UnionJack({ id }: { id: string }) {
  return (
    <g>
      <clipPath id={`${id}-s`}>
        <path d="M0,0 v30 h60 v-30 z" />
      </clipPath>
      <clipPath id={`${id}-t`}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <g clipPath={`url(#${id}-s)`}>
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${id}-t)`} stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </g>
  );
}

function UnitedKingdom() {
  return <UnionJack id="flag-gb" />;
}

function Australia() {
  return (
    <>
      <rect width="60" height="30" fill="#012169" />
      <g transform="scale(0.5)">
        <UnionJack id="flag-au" />
      </g>
      <Star cx={15} cy={22.5} r={4.6} points={7} />
      <Star cx={45} cy={4.8} r={2.4} points={7} />
      <Star cx={36.5} cy={14} r={2.4} points={7} />
      <Star cx={53.5} cy={11.5} r={2.4} points={7} />
      <Star cx={45} cy={25.2} r={2.4} points={7} />
      <Star cx={50} cy={17.5} r={1.2} points={5} />
    </>
  );
}

function NewZealand() {
  const red = "#CC142B";
  return (
    <>
      <rect width="60" height="30" fill="#012169" />
      <g transform="scale(0.5)">
        <UnionJack id="flag-nz" />
      </g>
      <Star cx={45} cy={5.5} r={2.6} fill={red} stroke="#fff" strokeWidth={0.5} />
      <Star cx={37.5} cy={14.5} r={2.6} fill={red} stroke="#fff" strokeWidth={0.5} />
      <Star cx={52.5} cy={11.5} r={2.6} fill={red} stroke="#fff" strokeWidth={0.5} />
      <Star cx={45} cy={25} r={2.6} fill={red} stroke="#fff" strokeWidth={0.5} />
    </>
  );
}

function Canada() {
  return (
    <>
      <rect width="60" height="30" fill="#fff" />
      <rect width="15" height="30" fill="#D52B1E" />
      <rect x="45" width="15" height="30" fill="#D52B1E" />
      <polygon
        fill="#D52B1E"
        points="30,4 32,8.5 34.5,7 33.8,12.5 38.5,10.5 37.5,14 41,15 36,19 36.8,21.2 31,20 31,25.5 29,25.5 29,20 23.2,21.2 24,19 19,15 22.5,14 21.5,10.5 26.2,12.5 25.5,7 28,8.5"
      />
    </>
  );
}

function UnitedStates() {
  const stars: React.ReactNode[] = [];
  for (let row = 0; row < 9; row++) {
    const count = row % 2 === 0 ? 6 : 5;
    const startX = row % 2 === 0 ? 2 : 4;
    for (let i = 0; i < count; i++) {
      stars.push(<Star key={`${row}-${i}`} cx={startX + i * 4} cy={1.7 + row * 1.65} r={0.75} />);
    }
  }
  return (
    <>
      <rect width="60" height="30" fill="#fff" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} y={(i * 2 * 30) / 13} width="60" height={30 / 13} fill="#B22234" />
      ))}
      <rect width="24" height={(7 * 30) / 13} fill="#3C3B6E" />
      {stars}
    </>
  );
}

const NAMES: Record<string, string> = {
  GB: "United Kingdom", AU: "Australia", CA: "Canada", US: "United States", NZ: "New Zealand",
};

export default function Flag({ code, className }: FlagProps) {
  const key = code.toUpperCase();
  let art: React.ReactNode;
  switch (key) {
    case "GB": art = <UnitedKingdom />; break;
    case "AU": art = <Australia />; break;
    case "NZ": art = <NewZealand />; break;
    case "CA": art = <Canada />; break;
    case "US": art = <UnitedStates />; break;
    default:
      art = (
        <>
          <rect width="60" height="30" fill="#e2e8f0" />
          <text x="30" y="19" textAnchor="middle" fontSize="12" fill="#475569" fontFamily="sans-serif">{key}</text>
        </>
      );
  }
  return (
    <svg
      viewBox="0 0 60 30"
      role="img"
      aria-label={`Flag of ${NAMES[key] ?? key}`}
      className={className}
      preserveAspectRatio="xMidYMid slice"
    >
      {art}
    </svg>
  );
}