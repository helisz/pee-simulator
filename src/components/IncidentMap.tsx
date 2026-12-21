import type { IncidentSnapshot } from '../types/game';
import { WORLD } from '../game/constants';

interface IncidentMapProps {
  incident: IncidentSnapshot;
}

/**
 * Procedural 2D Top-Down "事故现场俯视图" (GDD M3)
 */
export function IncidentMap({ incident }: IncidentMapProps) {
  const width = 320;
  const height = 160;
  const pad = 14;
  const minX = 0;
  const maxX = 4.0;
  const minZ = -1.0;
  const maxZ = 1.0;

  const mapX = (x: number) => pad + ((x - minX) / (maxX - minX)) * (width - pad * 2);
  const mapZ = (z: number) => pad + ((z - minZ) / (maxZ - minZ)) * (height - pad * 2);
  const scaleR = (r: number) => (r / (maxX - minX)) * (width - pad * 2);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-[11px] font-black text-[#435763]">
        <span>事故现场俯视图</span>
        <div className="flex items-center gap-2 text-[10px] font-semibold">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full border border-[#2B3A42] bg-[#FFD43B]" />
            积水
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full border border-[#74C0FC] bg-[#EEF9FF]" />
            冰面
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-[#2B3A42]" />
            位置
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-hidden rounded-xl border-2 border-[#2B3A42] bg-[#C1E3D6]"
      >
        {/* Floor tile grid */}
        {Array.from({ length: 8 }).map((_, i) => (
          <line
            key={`v-${i}`}
            x1={mapX(i * 0.5)}
            y1={pad}
            x2={mapX(i * 0.5)}
            y2={height - pad}
            stroke="#99C6B6"
            strokeWidth="1"
          />
        ))}
        {[-0.5, 0, 0.5].map((z) => (
          <line
            key={`h-${z}`}
            x1={pad}
            y1={mapZ(z)}
            x2={width - pad}
            y2={mapZ(z)}
            stroke="#99C6B6"
            strokeWidth="1"
          />
        ))}

        {/* Floor decals (liquid / ice) */}
        {incident.decals.map((d) => (
          <circle
            key={d.id}
            cx={mapX(d.x)}
            cy={mapZ(d.z)}
            r={Math.max(4, scaleR(d.radius))}
            fill={d.state === 'ice' ? '#EEF9FF' : '#FFD43B'}
            fillOpacity={d.state === 'ice' ? 0.92 : 0.78}
            stroke={d.state === 'ice' ? '#74C0FC' : '#D99B00'}
            strokeWidth="1.5"
          />
        ))}

        {/* Toilet top-down */}
        <rect
          x={mapX(WORLD.toiletTankX - 0.14)}
          y={mapZ(-0.28)}
          width={scaleR(0.28)}
          height={scaleR(0.56)}
          rx="4"
          fill="#FFFFFF"
          stroke="#2B3A42"
          strokeWidth="2"
        />
        <ellipse
          cx={mapX(WORLD.toiletCenterX)}
          cy={mapZ(WORLD.toiletCenterZ)}
          rx={scaleR(WORLD.toiletRimRx)}
          ry={scaleR(WORLD.toiletRimRz)}
          fill="#FFFFFF"
          stroke="#2B3A42"
          strokeWidth="2"
        />
        <ellipse
          cx={mapX(WORLD.toiletCenterX)}
          cy={mapZ(WORLD.toiletCenterZ)}
          rx={scaleR(WORLD.toiletWaterRx)}
          ry={scaleR(WORLD.toiletWaterRz)}
          fill="#74C0FC"
          stroke="#4DABF7"
          strokeWidth="1.5"
        />

        {/* Rim stains */}
        {incident.rimStains.map((s) => (
          <circle
            key={s.id}
            cx={mapX(s.x)}
            cy={mapZ(s.z)}
            r={Math.max(2.5, scaleR(s.radius))}
            fill="#EEC42B"
            stroke="#B48800"
            strokeWidth="0.8"
          />
        ))}

        {/* Final player position */}
        <circle
          cx={mapX(incident.playerX)}
          cy={mapZ(incident.playerZ)}
          r="7"
          fill="#2B3A42"
          stroke="#FFFFFF"
          strokeWidth="2"
        />
        <circle cx={mapX(incident.playerX) + 3} cy={mapZ(incident.playerZ)} r="2" fill="#FFD43B" />
      </svg>
    </div>
  );
}
