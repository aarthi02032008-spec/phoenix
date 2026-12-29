interface FeatherSpec {
  /** Base attachment point (x, y) on the wing bone/arc */
  bx: number;
  by: number;
  /** Feather tip point (x, y) */
  tx: number;
  ty: number;
  /** Half-width of the feather vane */
  width: number;
  /** Curve bend offset perpendicular to the shaft */
  bend: number;
  /** Gradient fill id */
  fill: string;
  /** Optional small notch position (0..1 along feather) */
  notch?: number;
}

/**
 * Generates an asymmetrical, curved realistic bird feather path with central shaft.
 */
function buildFeatherGeometry(f: FeatherSpec) {
  const dx = f.tx - f.bx;
  const dy = f.ty - f.by;
  const len = Math.hypot(dx, dy) || 1;
  // Unit perpendicular vector (pointing roughly upward/outward on left wing)
  const nx = -dy / len;
  const ny = dx / len;

  const midX = (f.bx + f.tx) * 0.5 + nx * f.bend;
  const midY = (f.by + f.ty) * 0.5 + ny * f.bend;

  // Leading vane is narrower (~0.42x), trailing vane is fuller (~0.72x)
  const leadW = f.width * 0.42;
  const trailW = f.width * 0.72;

  // Control points along shaft
  const c1x = f.bx + dx * 0.32 + nx * (f.bend * 0.65);
  const c1y = f.by + dy * 0.32 + ny * (f.bend * 0.65);
  const c2x = f.bx + dx * 0.74 + nx * (f.bend * 0.65);
  const c2y = f.by + dy * 0.74 + ny * (f.bend * 0.65);

  // Leading edge (upper/outer edge)
  const l1x = c1x + nx * leadW;
  const l1y = c1y + ny * leadW;
  const l2x = c2x + nx * (leadW * 0.78);
  const l2y = c2y + ny * (leadW * 0.78);

  // Rounded natural feather tip
  const tipOffsetX = (dx / len) * 4;
  const tipOffsetY = (dy / len) * 4;
  const tipLX = f.tx + nx * (leadW * 0.28);
  const tipLY = f.ty + ny * (leadW * 0.28);
  const tipRX = f.tx - nx * (trailW * 0.28);
  const tipRY = f.ty - ny * (trailW * 0.28);

  // Trailing edge (lower/inner edge), optional realistic barb split/notch
  const r2x = c2x - nx * (trailW * 0.86);
  const r2y = c2y - ny * (trailW * 0.86);
  const r1x = c1x - nx * trailW;
  const r1y = c1y - ny * trailW;

  let trailingSegment = `C ${r2x.toFixed(1)} ${r2y.toFixed(1)}, ${r1x.toFixed(1)} ${r1y.toFixed(1)}, ${f.bx.toFixed(1)} ${f.by.toFixed(1)}`;

  if (f.notch) {
    const t = f.notch;
    const nBaseX = f.bx + dx * t + nx * (f.bend * 0.75 - trailW * 0.88);
    const nBaseY = f.by + dy * t + ny * (f.bend * 0.75 - trailW * 0.88);
    const nInX = f.bx + dx * (t - 0.03) + nx * (f.bend * 0.75 - trailW * 0.42);
    const nInY = f.by + dy * (t - 0.03) + ny * (f.bend * 0.75 - trailW * 0.42);
    const nAfterX =
      f.bx + dx * (t - 0.05) + nx * (f.bend * 0.75 - trailW * 0.9);
    const nAfterY =
      f.by + dy * (t - 0.05) + ny * (f.bend * 0.75 - trailW * 0.9);

    trailingSegment = [
      `Q ${r2x.toFixed(1)} ${r2y.toFixed(1)}, ${nBaseX.toFixed(1)} ${nBaseY.toFixed(1)}`,
      `L ${nInX.toFixed(1)} ${nInY.toFixed(1)}`,
      `L ${nAfterX.toFixed(1)} ${nAfterY.toFixed(1)}`,
      `Q ${r1x.toFixed(1)} ${r1y.toFixed(1)}, ${f.bx.toFixed(1)} ${f.by.toFixed(1)}`,
    ].join(" ");
  }

  const vanePath = [
    `M ${f.bx.toFixed(1)} ${f.by.toFixed(1)}`,
    `C ${l1x.toFixed(1)} ${l1y.toFixed(1)}, ${l2x.toFixed(1)} ${l2y.toFixed(1)}, ${tipLX.toFixed(1)} ${tipLY.toFixed(1)}`,
    `Q ${(f.tx + tipOffsetX).toFixed(1)} ${(f.ty + tipOffsetY).toFixed(1)}, ${tipRX.toFixed(1)} ${tipRY.toFixed(1)}`,
    trailingSegment,
    "Z",
  ].join(" ");

  const shaftPath = `M ${f.bx.toFixed(1)} ${f.by.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)}, ${(f.tx - (dx / len) * 6).toFixed(1)} ${(f.ty - (dy / len) * 6).toFixed(1)}`;

  // Fine barb striations for plumage realism
  const barbs: string[] = [];
  for (const frac of [0.28, 0.46, 0.64, 0.8]) {
    const sx = f.bx + dx * frac + nx * (f.bend * (1 - Math.abs(frac - 0.5) * 1.4));
    const sy = f.by + dy * frac + ny * (f.bend * (1 - Math.abs(frac - 0.5) * 1.4));
    const taper = 1 - Math.pow(frac, 1.8) * 0.65;
    const ex1 = sx + (dx / len) * 10 + nx * (leadW * 0.68 * taper);
    const ey1 = sy + (dy / len) * 10 + ny * (leadW * 0.68 * taper);
    const ex2 = sx + (dx / len) * 12 - nx * (trailW * 0.72 * taper);
    const ey2 = sy + (dy / len) * 12 - ny * (trailW * 0.72 * taper);
    barbs.push(
      `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex1.toFixed(1)} ${ey1.toFixed(1)}`,
      `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex2.toFixed(1)} ${ey2.toFixed(1)}`,
    );
  }

  return { vanePath, shaftPath, barbPath: barbs.join(" ") };
}

// Anatomical feather tiers for the left wing (mirrored cleanly for right wing)
const PRIMARY_FEATHERS: FeatherSpec[] = [
  { bx: 245, by: 162, tx: 34, ty: 38, width: 22, bend: -14, fill: "url(#plumageScarletGold)", notch: 0.7 },
  { bx: 248, by: 174, tx: 18, ty: 78, width: 23, bend: -13, fill: "url(#plumageCrimsonOrange)", notch: 0.62 },
  { bx: 254, by: 186, tx: 22, ty: 122, width: 24, bend: -11, fill: "url(#plumageFireAmber)", notch: 0.74 },
  { bx: 262, by: 198, tx: 34, ty: 164, width: 24, bend: -9, fill: "url(#plumageIridescentMagenta)" },
  { bx: 270, by: 210, tx: 52, ty: 204, width: 25, bend: -8, fill: "url(#plumageScarletGold)", notch: 0.66 },
  { bx: 278, by: 222, tx: 76, ty: 240, width: 25, bend: -7, fill: "url(#plumageTealFlame)" },
  { bx: 288, by: 234, tx: 102, ty: 274, width: 25, bend: -6, fill: "url(#plumageCrimsonOrange)" },
  { bx: 298, by: 246, tx: 132, ty: 304, width: 25, bend: -5, fill: "url(#plumageFireAmber)", notch: 0.58 },
  { bx: 310, by: 258, tx: 164, ty: 330, width: 24, bend: -4, fill: "url(#plumageIridescentViolet)" },
];

const SECONDARY_FEATHERS: FeatherSpec[] = [
  { bx: 282, by: 194, tx: 136, ty: 156, width: 24, bend: -9, fill: "url(#plumageFireAmber)" },
  { bx: 292, by: 206, tx: 148, ty: 196, width: 25, bend: -8, fill: "url(#plumageTealEmerald)" },
  { bx: 302, by: 218, tx: 166, ty: 234, width: 25, bend: -7, fill: "url(#plumageScarletGold)" },
  { bx: 312, by: 230, tx: 188, ty: 270, width: 25, bend: -6, fill: "url(#plumageIridescentMagenta)" },
  { bx: 322, by: 244, tx: 212, ty: 302, width: 25, bend: -5, fill: "url(#plumageCrimsonOrange)" },
  { bx: 334, by: 258, tx: 238, ty: 332, width: 24, bend: -4, fill: "url(#plumageTealFlame)" },
  { bx: 346, by: 272, tx: 266, ty: 356, width: 24, bend: -3, fill: "url(#plumageFireAmber)" },
  { bx: 358, by: 286, tx: 296, ty: 374, width: 23, bend: -3, fill: "url(#plumageCrimsonOrange)" },
];

const GREATER_COVERTS: FeatherSpec[] = [
  { bx: 272, by: 174, tx: 168, ty: 120, width: 20, bend: -8, fill: "url(#plumageSunGold)" },
  { bx: 282, by: 186, tx: 180, ty: 156, width: 21, bend: -7, fill: "url(#plumageScarletGold)" },
  { bx: 292, by: 198, tx: 194, ty: 192, width: 22, bend: -6, fill: "url(#plumageIridescentViolet)" },
  { bx: 304, by: 212, tx: 212, ty: 228, width: 22, bend: -6, fill: "url(#plumageTealEmerald)" },
  { bx: 316, by: 226, tx: 232, ty: 262, width: 22, bend: -5, fill: "url(#plumageSunGold)" },
  { bx: 328, by: 240, tx: 254, ty: 292, width: 22, bend: -4, fill: "url(#plumageIridescentMagenta)" },
  { bx: 342, by: 256, tx: 278, ty: 320, width: 21, bend: -4, fill: "url(#plumageScarletGold)" },
  { bx: 356, by: 272, tx: 304, ty: 342, width: 20, bend: -3, fill: "url(#plumageTealFlame)" },
];

const MEDIAN_COVERTS: FeatherSpec[] = [
  { bx: 300, by: 190, tx: 214, ty: 150, width: 18, bend: -6, fill: "url(#plumageIridescentMagenta)" },
  { bx: 310, by: 204, tx: 226, ty: 182, width: 19, bend: -5, fill: "url(#plumageSunGold)" },
  { bx: 320, by: 218, tx: 240, ty: 216, width: 19, bend: -5, fill: "url(#plumageTealEmerald)" },
  { bx: 332, by: 234, tx: 258, ty: 250, width: 19, bend: -4, fill: "url(#plumageScarletGold)" },
  { bx: 344, by: 250, tx: 278, ty: 282, width: 19, bend: -4, fill: "url(#plumageIridescentViolet)" },
  { bx: 356, by: 266, tx: 302, ty: 310, width: 18, bend: -3, fill: "url(#plumageSunGold)" },
];

const SHOULDER_PLUMES: FeatherSpec[] = [
  { bx: 334, by: 210, tx: 262, ty: 180, width: 16, bend: -5, fill: "url(#plumageSunGold)" },
  { bx: 342, by: 226, tx: 274, ty: 210, width: 17, bend: -4, fill: "url(#plumageCrimsonOrange)" },
  { bx: 350, by: 242, tx: 288, ty: 242, width: 17, bend: -4, fill: "url(#plumageTealEmerald)" },
  { bx: 360, by: 260, tx: 304, ty: 272, width: 17, bend: -3, fill: "url(#plumageSunGold)" },
  { bx: 370, by: 278, tx: 322, ty: 302, width: 16, bend: -3, fill: "url(#plumageIridescentMagenta)" },
];

function FeatherLayer({
  feathers,
  filterId,
}: {
  feathers: FeatherSpec[];
  filterId?: string;
}) {
  return (
    <g filter={filterId}>
      {feathers.map((feather, idx) => {
        const { vanePath, shaftPath, barbPath } = buildFeatherGeometry(feather);
        return (
          <g key={idx}>
            <path
              d={vanePath}
              fill={feather.fill}
              stroke="rgba(68, 18, 6, 0.34)"
              strokeWidth="0.9"
            />
            <path
              d={barbPath}
              fill="none"
              stroke="rgba(255, 245, 214, 0.22)"
              strokeWidth="0.65"
              strokeLinecap="round"
            />
            <path
              d={shaftPath}
              fill="none"
              stroke="url(#featherShaft)"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </g>
  );
}

export function PhoenixArtwork() {
  return (
    <svg
      className="golden-egg-svg"
      viewBox="0 0 960 520"
      role="img"
      aria-label="Golden Phoenix Egg surrounded by realistic colorful phoenix wings"
    >
      <defs>
        {/* Golden Egg shading */}
        <radialGradient
          id="eggGoldBody"
          cx="36%"
          cy="28%"
          r="72%"
          fx="32%"
          fy="24%"
        >
          <stop offset="0%" stopColor="#FFFBE0" />
          <stop offset="18%" stopColor="#FFE680" />
          <stop offset="46%" stopColor="#E6AC27" />
          <stop offset="76%" stopColor="#B87A14" />
          <stop offset="100%" stopColor="#7C4E07" />
        </radialGradient>

        <linearGradient id="eggGoldRim" x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#FFF3B0" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#D4941E" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#6D4304" stopOpacity="0.85" />
        </linearGradient>

        <radialGradient id="eggSpecular" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="55%" stopColor="#FFF5B8" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFE169" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="eggGroundShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#7C4E07" stopOpacity="0.28" />
          <stop offset="65%" stopColor="#7C4E07" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#7C4E07" stopOpacity="0" />
        </radialGradient>

        {/* Realistic Feather Shaft */}
        <linearGradient id="featherShaft" x1="100%" y1="50%" x2="0%" y2="50%">
          <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.9" />
          <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#991B1B" stopOpacity="0.45" />
        </linearGradient>

        {/* Multi-hue realistic phoenix plumage gradients */}
        <linearGradient
          id="plumageScarletGold"
          x1="100%"
          y1="80%"
          x2="0%"
          y2="10%"
        >
          <stop offset="0%" stopColor="#5C0B16" />
          <stop offset="30%" stopColor="#B91C1C" />
          <stop offset="68%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#FACC15" />
        </linearGradient>

        <linearGradient
          id="plumageCrimsonOrange"
          x1="100%"
          y1="75%"
          x2="0%"
          y2="15%"
        >
          <stop offset="0%" stopColor="#450A0A" />
          <stop offset="35%" stopColor="#991B1B" />
          <stop offset="72%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#FB923C" />
        </linearGradient>

        <linearGradient
          id="plumageFireAmber"
          x1="100%"
          y1="70%"
          x2="0%"
          y2="20%"
        >
          <stop offset="0%" stopColor="#7C2D12" />
          <stop offset="36%" stopColor="#D97706" />
          <stop offset="75%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>

        <linearGradient
          id="plumageSunGold"
          x1="100%"
          y1="75%"
          x2="0%"
          y2="20%"
        >
          <stop offset="0%" stopColor="#9A3412" />
          <stop offset="42%" stopColor="#EA580C" />
          <stop offset="78%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#FEF9C3" />
        </linearGradient>

        <linearGradient
          id="plumageIridescentMagenta"
          x1="100%"
          y1="75%"
          x2="0%"
          y2="15%"
        >
          <stop offset="0%" stopColor="#4C0519" />
          <stop offset="35%" stopColor="#BE185D" />
          <stop offset="72%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>

        <linearGradient
          id="plumageIridescentViolet"
          x1="100%"
          y1="75%"
          x2="0%"
          y2="15%"
        >
          <stop offset="0%" stopColor="#2E1065" />
          <stop offset="38%" stopColor="#6D28D9" />
          <stop offset="74%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#FB923C" />
        </linearGradient>

        <linearGradient
          id="plumageTealFlame"
          x1="100%"
          y1="75%"
          x2="0%"
          y2="15%"
        >
          <stop offset="0%" stopColor="#083344" />
          <stop offset="36%" stopColor="#0E7490" />
          <stop offset="72%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#FDE047" />
        </linearGradient>

        <linearGradient
          id="plumageTealEmerald"
          x1="100%"
          y1="75%"
          x2="0%"
          y2="15%"
        >
          <stop offset="0%" stopColor="#064E3B" />
          <stop offset="38%" stopColor="#0D9488" />
          <stop offset="76%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#A7F3D0" />
        </linearGradient>

        {/* Soft drop shadow between overlapping feather tiers */}
        <filter id="tierShadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow
            dx="-2"
            dy="4"
            stdDeviation="3.5"
            floodColor="#3B0712"
            floodOpacity="0.28"
          />
        </filter>

        <filter id="eggShadow" x="-20%" y="-15%" width="140%" height="135%">
          <feDropShadow
            dx="0"
            dy="8"
            stdDeviation="10"
            floodColor="#6D2808"
            floodOpacity="0.22"
          />
        </filter>

        <g id="realistic-phoenix-wing">
          {/* Leading-edge wing shoulder / bone structure */}
          <path
            d="M 366 266 C 324 226, 286 190, 244 162 C 254 198, 290 250, 356 294 Z"
            fill="url(#plumageCrimsonOrange)"
            opacity="0.9"
          />

          {/* Layered plumage from bottom flight feathers up to shoulder coverts */}
          <FeatherLayer feathers={PRIMARY_FEATHERS} />
          <FeatherLayer
            feathers={SECONDARY_FEATHERS}
            filterId="url(#tierShadow)"
          />
          <FeatherLayer
            feathers={GREATER_COVERTS}
            filterId="url(#tierShadow)"
          />
          <FeatherLayer
            feathers={MEDIAN_COVERTS}
            filterId="url(#tierShadow)"
          />
          <FeatherLayer
            feathers={SHOULDER_PLUMES}
            filterId="url(#tierShadow)"
          />
        </g>
      </defs>

      {/* Soft ground shadow under the egg */}
      <ellipse
        cx="480"
        cy="446"
        rx="116"
        ry="18"
        fill="url(#eggGroundShadow)"
      />

      {/* Symmetrical left and right realistic colorful phoenix wings */}
      <use href="#realistic-phoenix-wing" />
      <use
        href="#realistic-phoenix-wing"
        transform="translate(960, 0) scale(-1, 1)"
      />

      {/* Golden Egg centered between the wings */}
      <path
        d="M480 76
           C538 76, 602 198, 602 296
           C602 378, 550 434, 480 434
           C410 434, 358 378, 358 296
           C358 198, 422 76, 480 76 Z"
        fill="url(#eggGoldBody)"
        stroke="url(#eggGoldRim)"
        strokeWidth="3.2"
        filter="url(#eggShadow)"
      />

      {/* Specular highlight on the golden egg */}
      <ellipse
        cx="438"
        cy="186"
        rx="36"
        ry="62"
        transform="rotate(-22 438 186)"
        fill="url(#eggSpecular)"
      />
    </svg>
  );
}
