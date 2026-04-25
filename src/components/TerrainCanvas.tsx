import { useRef, useEffect, useCallback, useState } from "react";

interface ZoneInfo {
  name: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  description: string;
  type: "peak" | "valley" | "river" | "basin" | "reservoir";
}

interface TerrainCanvasProps {
  temp: number;
  snow: number;
  rain: number;
  days: number;
  riskScore: number;
  onZoneClick: (zone: ZoneInfo) => void;
}

const W = 660;
const H = 380;

const ZONES: ZoneInfo[] = [
  {
    name: "Šar Peak (2747m)",
    x: 330,
    y: 95,
    rx: 60,
    ry: 40,
    description:
      "Highest point in the basin. Snow depth and temperature drive all downstream meltwater flow.",
    type: "peak",
  },
  {
    name: "Polog Valley",
    x: 222,
    y: 334,
    rx: 70,
    ry: 25,
    description:
      "Lowland flood zone with highest accumulation risk. Critical when risk score exceeds 80.",
    type: "valley",
  },
  {
    name: "Tetovska River",
    x: 208,
    y: 200,
    rx: 55,
    ry: 35,
    description:
      "Primary drainage channel from west slopes. Rapid level rise during melt events.",
    type: "river",
  },
  {
    name: "Vardar Basin",
    x: 455,
    y: 198,
    rx: 60,
    ry: 35,
    description:
      "Upper Vardar catchment. Receives meltwater from east-facing slopes and north passes.",
    type: "basin",
  },
  {
    name: "Mavrovo",
    x: 445,
    y: 318,
    rx: 55,
    ry: 22,
    description:
      "Reservoir inflow zone. Water management actions recommended when risk exceeds 35.",
    type: "reservoir",
  },
  {
    name: "Radika River",
    x: 390,
    y: 265,
    rx: 50,
    ry: 30,
    description:
      "Southern drainage channel feeding into the main valley system.",
    type: "river",
  },
];

interface Particle {
  x: number;
  y: number;
  speed: number;
  path: number;
  offset: number;
  life: number;
  maxLife: number;
}

const RIVER_PATHS = [
  [
    [330, 105],
    [315, 150],
    [295, 195],
    [272, 235],
    [252, 268],
    [234, 302],
    [215, 340],
  ],
  [
    [195, 113],
    [208, 155],
    [225, 198],
    [244, 230],
    [248, 264],
    [240, 300],
  ],
  [
    [485, 95],
    [472, 138],
    [455, 180],
    [438, 218],
    [416, 258],
    [395, 292],
    [374, 318],
  ],
  [
    [240, 302],
    [305, 315],
    [374, 318],
    [440, 316],
    [510, 310],
    [580, 305],
  ],
];

export default function TerrainCanvas({
  temp,
  snow,
  rain,
  days,
  riskScore,
  onZoneClick,
}: TerrainCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animRef = useRef<number>(0);
  const [hoveredZone, setHoveredZone] = useState<ZoneInfo | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(
    null
  );
  const stateRef = useRef({ temp, snow, rain, days, riskScore });

  useEffect(() => {
    stateRef.current = { temp, snow, rain, days, riskScore };
  }, [temp, snow, rain, days, riskScore]);

  const initParticles = useCallback(() => {
    const particles: Particle[] = [];
    for (let i = 0; i < 80; i++) {
      const pathIdx = Math.floor(Math.random() * RIVER_PATHS.length);
      particles.push({
        x: 0,
        y: 0,
        speed: 0.3 + Math.random() * 0.7,
        path: pathIdx,
        offset: Math.random(),
        life: 0,
        maxLife: 200 + Math.random() * 300,
      });
    }
    particlesRef.current = particles;
  }, []);

  useEffect(() => {
    initParticles();
  }, [initParticles]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = W;
    canvas.height = H;

    const getPointOnPath = (path: number[][], t: number) => {
      const total = path.length - 1;
      const idx = Math.floor(t * total);
      const frac = t * total - idx;
      const i = Math.min(idx, total - 1);
      const p1 = path[i];
      const p2 = path[i + 1] || p1;
      return {
        x: p1[0] + (p2[0] - p1[0]) * frac,
        y: p1[1] + (p2[1] - p1[1]) * frac,
      };
    };

    const hill = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      col: string,
      alpha = 1
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.restore();
    };

    const drawRiver = (
      pts: number[][],
      w: number,
      col: string,
      alpha = 1
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const mx = (pts[i - 1][0] + pts[i][0]) / 2;
        const my = (pts[i - 1][1] + pts[i][1]) / 2;
        ctx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], mx, my);
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.restore();
    };

    let frame = 0;

    const animate = () => {
      const { temp: t, snow: s, riskScore: r } = stateRef.current;
      const meltIntensity = Math.min(1, Math.max(0, t / 15));
      const snowRadius = Math.max(20, 130 * (s / 300));

      ctx.clearRect(0, 0, W, H);

      // Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, "#0d170d");
      bgGrad.addColorStop(1, "#111d11");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Grid
      ctx.strokeStyle = "rgba(255,255,255,0.03)";
      ctx.lineWidth = 0.5;
      for (let x = 0; x < W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Mountains
      hill(330, 130, 280, 170, "#1a2e1a");
      hill(200, 140, 170, 130, "#1a2e1a");
      hill(480, 115, 200, 140, "#1a2e1a");
      hill(330, 105, 200, 115, "#243824");
      hill(195, 112, 130, 95, "#243824");
      hill(485, 95, 155, 105, "#243824");

      // Snow caps
      hill(330, 95, snowRadius * 1.5, snowRadius * 0.95, "#85B7EB", 0.85);
      hill(195, 105, snowRadius * 1.05, snowRadius * 0.72, "#85B7EB", 0.8);
      hill(485, 88, snowRadius * 1.15, snowRadius * 0.78, "#85B7EB", 0.8);

      // Active melt zones with pulsing glow
      if (meltIntensity > 0.08) {
        const pulse = 0.5 + Math.sin(frame * 0.03) * 0.15;
        const mR = snowRadius * meltIntensity * 0.9;
        hill(
          330,
          95,
          mR * 1.1,
          mR * 0.7,
          "#F09595",
          pulse + meltIntensity * 0.3
        );
        hill(
          195,
          105,
          mR * 0.8,
          mR * 0.55,
          "#F09595",
          pulse * 0.9 + meltIntensity * 0.25
        );
        hill(
          485,
          88,
          mR * 0.9,
          mR * 0.6,
          "#F09595",
          pulse * 0.9 + meltIntensity * 0.25
        );
      }

      // Rivers
      drawRiver(
        [
          [330, 105],
          [315, 150],
          [295, 195],
          [272, 235],
          [252, 268],
          [234, 302],
          [215, 340],
        ],
        3,
        "#1D9E75"
      );
      drawRiver(
        [
          [195, 113],
          [208, 155],
          [225, 198],
          [244, 230],
          [248, 264],
          [240, 300],
        ],
        2,
        "#1D9E75"
      );
      drawRiver(
        [
          [485, 95],
          [472, 138],
          [455, 180],
          [438, 218],
          [416, 258],
          [395, 292],
          [374, 318],
        ],
        2.5,
        "#1D9E75"
      );
      drawRiver(
        [
          [240, 302],
          [305, 315],
          [374, 318],
          [440, 316],
          [510, 310],
          [580, 305],
        ],
        4.5,
        "#1D9E75"
      );

      // Flow paths
      if (meltIntensity > 0.12) {
        const fw = 2 + r * 0.045;
        const fa = 0.5 + meltIntensity * 0.35;
        drawRiver(
          [
            [330, 105],
            [312, 152],
            [292, 198],
            [270, 238],
            [250, 270],
            [235, 305],
          ],
          fw,
          "#378ADD",
          fa
        );
        drawRiver(
          [
            [195, 113],
            [206, 157],
            [223, 200],
            [242, 232],
            [246, 267],
            [238, 303],
          ],
          fw * 0.8,
          "#378ADD",
          fa * 0.85
        );
        drawRiver(
          [
            [485, 95],
            [470, 140],
            [453, 182],
            [436, 220],
            [414, 260],
            [393, 294],
            [376, 320],
          ],
          fw * 0.85,
          "#378ADD",
          fa * 0.9
        );
      }

      // Particles along rivers
      const particles = particlesRef.current;
      for (const p of particles) {
        p.life += p.speed;
        if (p.life > p.maxLife) {
          p.life = 0;
          p.path = Math.floor(Math.random() * RIVER_PATHS.length);
          p.speed = 0.3 + Math.random() * 0.7;
        }
        const t = p.life / p.maxLife;
        const path = RIVER_PATHS[p.path];
        const pt = getPointOnPath(path, t);
        const alpha = Math.sin(t * Math.PI) * (0.4 + meltIntensity * 0.4);
        const size = 1.5 + meltIntensity * 1.5;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, size, 0, Math.PI * 2);
        ctx.fillStyle = meltIntensity > 0.2 ? "#85B7EB" : "#1D9E75";
        ctx.fill();
        ctx.restore();
      }

      // Flood zones
      const floodAlpha = Math.min(0.7, 0.15 + r * 0.0055);
      const valleyCol =
        r > 55 ? "#E24B4A" : r > 35 ? "#EF9F27" : "#97C459";
      const mavrCol = r > 40 ? "#EF9F27" : "#97C459";
      hill(218, 330, 120, 26, valleyCol, floodAlpha);
      hill(445, 316, 95, 20, mavrCol, floodAlpha * 0.9);

      // Clickable zone highlights
      for (const zone of ZONES) {
        const isHovered = hoveredZone?.name === zone.name;
        if (isHovered) {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(zone.x, zone.y, zone.rx, zone.ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(255,255,255,0.5)";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.restore();

          // Glow
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(zone.x, zone.y, zone.rx + 4, zone.ry + 4, 0, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(74,222,128,0.2)";
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Location dots
      ctx.beginPath();
      ctx.arc(222, 334, 5, 0, Math.PI * 2);
      ctx.fillStyle = r > 55 ? "#E24B4A" : "#1D9E75";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(445, 318, 4, 0, Math.PI * 2);
      ctx.fillStyle = r > 40 ? "#EF9F27" : "#1D9E75";
      ctx.fill();

      // Pulsing dots for high risk
      if (r > 55) {
        const pulseR = 5 + Math.sin(frame * 0.05) * 3;
        ctx.save();
        ctx.globalAlpha = 0.3 + Math.sin(frame * 0.05) * 0.2;
        ctx.beginPath();
        ctx.arc(222, 334, pulseR + 3, 0, Math.PI * 2);
        ctx.fillStyle = "#E24B4A";
        ctx.fill();
        ctx.restore();
      }

      // Labels
      ctx.font = '11px "Space Mono", monospace';
      ctx.textAlign = "center";

      const drawLabel = (text: string, x: number, y: number) => {
        const m = ctx.measureText(text);
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(x - m.width / 2 - 5, y - 12, m.width + 10, 17);
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.fillText(text, x, y);
      };

      drawLabel("Šar Peak (2747m)", 330, 78);
      drawLabel("Tetovska R.", 202, 208);
      drawLabel("Vardar Basin", 455, 198);
      drawLabel("Polog Valley", 222, 342);
      drawLabel("Mavrovo", 445, 330);
      drawLabel("Radika R.", 390, 265);

      // Compass rose
      ctx.save();
      ctx.translate(W - 30, 30);
      ctx.font = '10px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fillText("N", 0, -12);
      ctx.fillText("S", 0, 18);
      ctx.fillText("W", -14, 5);
      ctx.fillText("E", 14, 5);
      ctx.strokeStyle = "rgba(255,255,255,0.15)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, 2);
      ctx.lineTo(8, 2);
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = "left";

      frame++;
      animRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, [hoveredZone]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (W / rect.width);
      const y = (e.clientY - rect.top) * (H / rect.height);
      setMousePos({ x, y });

      const found = ZONES.find((z) => {
        const dx = (x - z.x) / z.rx;
        const dy = (y - z.y) / z.ry;
        return dx * dx + dy * dy <= 1;
      });
      setHoveredZone(found || null);
    },
    []
  );

  const handleMouseLeave = useCallback(() => {
    setHoveredZone(null);
    setMousePos(null);
  }, []);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (W / rect.width);
      const y = (e.clientY - rect.top) * (H / rect.height);

      const found = ZONES.find((z) => {
        const dx = (x - z.x) / z.rx;
        const dy = (y - z.y) / z.ry;
        return dx * dx + dy * dy <= 1;
      });
      if (found) {
        onZoneClick(found);
      }
    },
    [onZoneClick]
  );

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        className="w-full block rounded-lg cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
      />
      {hoveredZone && mousePos && (
        <div
          className="absolute pointer-events-none bg-[#111d11]/95 border border-white/10 rounded-lg p-3 shadow-xl z-20"
          style={{
            left: `${(mousePos.x / W) * 100}%`,
            top: `${(mousePos.y / H) * 100}%`,
            transform: "translate(-50%, -120%)",
            maxWidth: 220,
          }}
        >
          <div className="text-xs font-semibold text-[#e8f0e2] mb-1">
            {hoveredZone.name}
          </div>
          <div className="text-[10px] text-[#8fa88a] leading-relaxed">
            {hoveredZone.description}
          </div>
          <div className="text-[10px] text-[#4ade80] mt-1.5 font-mono">
            Click for details
          </div>
        </div>
      )}
    </div>
  );
}
