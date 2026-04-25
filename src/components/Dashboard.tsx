import { useState, useCallback } from "react";
import {
  Thermometer,
  Snowflake,
  Droplets,
  AlertTriangle,
  Play,
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import TerrainCanvas from "./TerrainCanvas";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ZoneInfo {
  name: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  description: string;
  type: string;
}

interface SimulationState {
  temp: number;
  snow: number;
  rain: number;
  days: number;
  riskScore: number;
}

const LOCATIONS = [
  { name: "Polog Valley", type: "Lowland", factor: 1.0 },
  { name: "Tetovska River", type: "River", factor: 0.92 },
  { name: "Vardar Upper", type: "River", factor: 0.88 },
  { name: "Mavrovo Lake", type: "Reservoir", factor: 0.7 },
  { name: "Radika River", type: "River", factor: 0.63 },
  { name: "Debar Plains", type: "Lowland", factor: 0.45 },
];

const ZONES_DATA = [
  { name: "Šar Peak", factor: 0.88, col: "#E24B4A" },
  { name: "West Slopes", factor: 0.72, col: "#EF9F27" },
  { name: "East Valleys", factor: 0.65, col: "#EF9F27" },
  { name: "North Passes", factor: 0.45, col: "#97C459" },
  { name: "South Basin", factor: 0.38, col: "#97C459" },
];

function calcRisk(state: SimulationState) {
  const { temp, snow, rain, days } = state;
  const meltRate = Math.max(0, temp * 2.5 + rain * 0.3);
  const totalMelt = meltRate * days * (snow / 100);
  const risk = Math.min(
    100,
    Math.round(totalMelt * 0.8 + (temp > 0 ? temp * 2 : 0) + rain * 0.5)
  );
  const snowCover = Math.round(Math.max(5, 100 - risk * 0.3));
  return {
    risk: Math.min(100, Math.max(0, risk)),
    meltRate: Math.round(meltRate * 10) / 10,
    snowCover,
  };
}

function getRiskLevel(score: number, threshold: number) {
  if (score >= threshold * 0.85) return "critical";
  if (score >= threshold * 0.65) return "high";
  if (score >= threshold * 0.4) return "medium";
  return "low";
}

function getRiskLabel(level: string) {
  const labels: Record<string, string> = {
    critical: "Critical",
    high: "High",
    medium: "Medium",
    low: "Low",
  };
  return labels[level] || "Low";
}

function getRiskBadgeClass(level: string) {
  const classes: Record<string, string> = {
    critical: "bg-[#E24B4A]/15 text-[#F09595] border-[#E24B4A]/40",
    high: "bg-[#EF9F27]/15 text-[#EF9F27] border-[#EF9F27]/40",
    medium: "bg-[#378ADD]/15 text-[#85B7EB] border-[#378ADD]/40",
    low: "bg-[#97C459]/15 text-[#97C459] border-[#97C459]/40",
  };
  return classes[level] || classes.low;
}

function buildAlerts(risk: number, temp: number, days: number) {
  const alerts: {
    level: "critical" | "high" | "medium";
    title: string;
    desc: string;
  }[] = [];
  if (risk >= 80) {
    alerts.push({
      level: "critical",
      title: "Critical flood risk in Polog Valley",
      desc: "Meltwater accumulation exceeds safe thresholds. Immediate monitoring required.",
    });
  }
  if (risk >= 55) {
    alerts.push({
      level: "high",
      title: "Tetovska River rising rapidly",
      desc: `Predicted +${Math.round(risk * 0.4)}cm above normal level within ${days} days.`,
    });
  }
  if (temp > 8) {
    alerts.push({
      level: "high",
      title: "Accelerated snowmelt detected",
      desc: `Temperature +${temp.toFixed(1)}°C well above melt threshold. SAR confirms rapid surface change.`,
    });
  }
  if (risk >= 35 && risk < 55) {
    alerts.push({
      level: "medium",
      title: "Elevated inflow to Mavrovo Lake",
      desc: "Reservoir inflow rates increasing. Water management action recommended.",
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      level: "medium",
      title: "Conditions within normal range",
      desc: "No immediate flood risk detected. Continue standard monitoring protocol.",
    });
  }
  return alerts;
}

interface DashboardProps {
  onZoneClick: (zone: ZoneInfo) => void;
}

export default function Dashboard({ onZoneClick }: DashboardProps) {
  const [state, setState] = useState<SimulationState>({
    temp: 4,
    snow: 140,
    rain: 12,
    days: 5,
    riskScore: 74,
  });

  const [lastUpdate, setLastUpdate] = useState(
    "Last update: " +
      new Date().toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }) +
      " UTC"
  );

  const { risk, meltRate, snowCover } = calcRisk(state);

  const handleRun = useCallback(() => {
    setState((s) => ({ ...s, riskScore: risk }));
    setLastUpdate(
      "Last update: " +
        new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }) +
        " UTC"
    );
  }, [risk]);

  const alerts = buildAlerts(risk, state.temp, state.days);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-[1280px] mx-auto p-6">
        {/* Hero */}
        <div className="mb-6">
          <h1 className="font-mono text-3xl font-bold text-[#e8f0e2] tracking-tight">
            Šar Planina Basin
          </h1>
          <p className="text-sm text-[#8fa88a] mt-1 mb-4">
            North Macedonia — Real-time snow melt & flood risk assessment
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-[#378ADD]/10 text-[#85B7EB] border border-[#378ADD]/30">
              Sentinel-2 Optical
            </span>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-[#1D9E75]/10 text-[#5DCAA5] border border-[#1D9E75]/30">
              Sentinel-1 SAR
            </span>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-[#EF9F27]/10 text-[#EF9F27] border border-[#EF9F27]/30">
              Copernicus DEM 30m
            </span>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-[#7F77DD]/10 text-[#AFA9EC] border border-[#7F77DD]/30">
              Temperature Driven
            </span>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <div className="bg-[#161d16] border border-white/[0.07] rounded-xl p-4 flex items-center gap-3.5 hover:border-white/[0.12] transition-colors">
            <div className="w-10 h-10 rounded-lg bg-[#EF9F27]/10 flex items-center justify-center text-[#EF9F27]">
              <Thermometer size={20} />
            </div>
            <div>
              <div className="text-[10px] text-[#5a705a] uppercase tracking-wider font-medium">
                Avg Temperature
              </div>
              <div className="font-mono text-xl font-bold text-[#e8f0e2]">
                {(state.temp >= 0 ? "+" : "") + state.temp.toFixed(1)}°C
              </div>
              <div className="text-[10px] text-[#EF9F27]">
                Above melt threshold
              </div>
            </div>
          </div>

          <div className="bg-[#161d16] border border-white/[0.07] rounded-xl p-4 flex items-center gap-3.5 hover:border-white/[0.12] transition-colors">
            <div className="w-10 h-10 rounded-lg bg-[#85B7EB]/10 flex items-center justify-center text-[#85B7EB]">
              <Snowflake size={20} />
            </div>
            <div>
              <div className="text-[10px] text-[#5a705a] uppercase tracking-wider font-medium">
                Snow Cover
              </div>
              <div className="font-mono text-xl font-bold text-[#e8f0e2]">
                {snowCover}%
              </div>
              <div className="text-[10px] text-[#5a705a]">Basin area</div>
            </div>
          </div>

          <div className="bg-[#161d16] border border-white/[0.07] rounded-xl p-4 flex items-center gap-3.5 hover:border-white/[0.12] transition-colors">
            <div className="w-10 h-10 rounded-lg bg-[#1D9E75]/10 flex items-center justify-center text-[#1D9E75]">
              <Droplets size={20} />
            </div>
            <div>
              <div className="text-[10px] text-[#5a705a] uppercase tracking-wider font-medium">
                Melt Rate
              </div>
              <div className="font-mono text-xl font-bold text-[#e8f0e2]">
                {meltRate} mm/d
              </div>
              <div className="text-[10px] text-[#5a705a]">
                Snow water equiv.
              </div>
            </div>
          </div>

          <div
            className="bg-[#161d16] border rounded-xl p-4 flex items-center gap-3.5 hover:border-white/[0.12] transition-colors"
            style={{
              borderColor:
                risk >= 80
                  ? "#E24B4A40"
                  : risk >= 55
                    ? "#EF9F2740"
                    : "#22c55e30",
            }}
          >
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{
                background:
                  risk >= 80
                    ? "#E24B4A15"
                    : risk >= 55
                      ? "#EF9F2715"
                      : "#22c55e15",
                color:
                  risk >= 80 ? "#E24B4A" : risk >= 55 ? "#EF9F27" : "#4ade80",
              }}
            >
              <AlertTriangle size={20} />
            </div>
            <div>
              <div className="text-[10px] text-[#5a705a] uppercase tracking-wider font-medium">
                Flood Risk Score
              </div>
              <div
                className="font-mono text-xl font-bold"
                style={{
                  color:
                    risk >= 80
                      ? "#E24B4A"
                      : risk >= 55
                        ? "#EF9F27"
                        : "#4ade80",
                }}
              >
                {risk}
              </div>
              <div className="text-[10px] text-[#5a705a]">out of 100</div>
            </div>
          </div>
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4">
          {/* Left column */}
          <div className="flex flex-col gap-4">
            {/* Map card */}
            <div className="bg-[#161d16] border border-white/[0.07] rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
                <span className="text-xs font-semibold text-[#8fa88a] uppercase tracking-wider">
                  Terrain Flow Map
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#22c55e]/10 text-[#4ade80] border border-[#22c55e]/20">
                  Live Simulation
                </span>
              </div>
              <div className="relative p-3">
                <TerrainCanvas
                  temp={state.temp}
                  snow={state.snow}
                  rain={state.rain}
                  days={state.days}
                  riskScore={state.riskScore}
                  onZoneClick={onZoneClick}
                />
                <div className="absolute bottom-5 right-5 text-right">
                  <div className="font-mono text-[10px] text-white/40">
                    41.8°N 20.9°E
                  </div>
                  <div className="font-mono text-[10px] text-white/25">
                    {new Date().toISOString().slice(0, 19).replace("T", " ")} UTC
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2 px-4 py-3 border-t border-white/[0.07]">
                {[
                  { col: "#85B7EB", label: "Snowpack" },
                  { col: "#F09595", label: "Active melt" },
                  { col: "#378ADD", label: "Flow path" },
                  { col: "#E24B4A", label: "Flood risk" },
                  { col: "#97C459", label: "Safe zone" },
                  { col: "#1D9E75", label: "Waterway" },
                ].map((l) => (
                  <div key={l.label} className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm"
                      style={{ background: l.col }}
                    />
                    <span className="text-[11px] text-[#5a705a]">{l.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Controls */}
            <div className="bg-[#161d16] border border-white/[0.07] rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
                <span className="text-xs font-semibold text-[#8fa88a] uppercase tracking-wider">
                  Simulation Parameters
                </span>
                <span className="text-[11px] text-[#5a705a]">Adjust & Run</span>
              </div>
              <div className="p-4 space-y-5">
                {/* Temperature */}
                <div>
                  <div className="flex justify-between items-baseline mb-2">
                    <label className="text-xs text-[#8fa88a] font-medium">
                      Temperature
                    </label>
                    <span className="font-mono text-[13px] text-[#4ade80] font-bold">
                      {(state.temp >= 0 ? "+" : "") + state.temp.toFixed(1)}°C
                    </span>
                  </div>
                  <Slider
                    value={[state.temp]}
                    onValueChange={([v]) =>
                      setState((s) => ({ ...s, temp: v }))
                    }
                    min={-5}
                    max={15}
                    step={0.5}
                    className="w-full"
                  />
                  <div className="flex justify-between mt-1 text-[10px] text-[#5a705a]">
                    <span>-5°C</span>
                    <span>+15°C</span>
                  </div>
                </div>

                {/* Snow Depth */}
                <div>
                  <div className="flex justify-between items-baseline mb-2">
                    <label className="text-xs text-[#8fa88a] font-medium">
                      Snow Depth
                    </label>
                    <span className="font-mono text-[13px] text-[#4ade80] font-bold">
                      {state.snow} cm
                    </span>
                  </div>
                  <Slider
                    value={[state.snow]}
                    onValueChange={([v]) =>
                      setState((s) => ({ ...s, snow: v }))
                    }
                    min={0}
                    max={300}
                    step={5}
                    className="w-full"
                  />
                  <div className="flex justify-between mt-1 text-[10px] text-[#5a705a]">
                    <span>0 cm</span>
                    <span>300 cm</span>
                  </div>
                </div>

                {/* Precipitation */}
                <div>
                  <div className="flex justify-between items-baseline mb-2">
                    <label className="text-xs text-[#8fa88a] font-medium">
                      Precipitation
                    </label>
                    <span className="font-mono text-[13px] text-[#4ade80] font-bold">
                      {state.rain} mm
                    </span>
                  </div>
                  <Slider
                    value={[state.rain]}
                    onValueChange={([v]) =>
                      setState((s) => ({ ...s, rain: v }))
                    }
                    min={0}
                    max={80}
                    step={1}
                    className="w-full"
                  />
                  <div className="flex justify-between mt-1 text-[10px] text-[#5a705a]">
                    <span>0 mm</span>
                    <span>80 mm</span>
                  </div>
                </div>

                {/* Forecast Window */}
                <div>
                  <div className="flex justify-between items-baseline mb-2">
                    <label className="text-xs text-[#8fa88a] font-medium">
                      Forecast Window
                    </label>
                    <span className="font-mono text-[13px] text-[#4ade80] font-bold">
                      {state.days} day{state.days > 1 ? "s" : ""}
                    </span>
                  </div>
                  <Slider
                    value={[state.days]}
                    onValueChange={([v]) =>
                      setState((s) => ({ ...s, days: v }))
                    }
                    min={1}
                    max={14}
                    step={1}
                    className="w-full"
                  />
                  <div className="flex justify-between mt-1 text-[10px] text-[#5a705a]">
                    <span>1 day</span>
                    <span>14 days</span>
                  </div>
                </div>
              </div>
              <button
                onClick={handleRun}
                className="flex items-center justify-center gap-2 w-[calc(100%-32px)] mx-4 mb-1 py-2.5 bg-[#22c55e]/10 border border-[#22c55e]/40 text-[#4ade80] text-[13px] font-semibold rounded-lg hover:bg-[#22c55e]/20 hover:shadow-[0_0_16px_rgba(34,197,94,0.15)] active:scale-[0.98] transition-all"
              >
                <Play size={14} fill="currentColor" />
                Run Simulation
              </button>
              <div className="text-center py-1.5 pb-3 text-[10px] text-[#5a705a] font-mono">
                {lastUpdate}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-4">
            {/* Risk table */}
            <div className="bg-[#161d16] border border-white/[0.07] rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.07]">
                <span className="text-xs font-semibold text-[#8fa88a] uppercase tracking-wider">
                  Water Body Risk Assessment
                </span>
              </div>
              <Table>
                <TableHeader>
                  <TableRow className="border-white/[0.07] hover:bg-transparent">
                    <TableHead className="text-[10px] text-[#5a705a] uppercase tracking-wider font-medium">
                      Location
                    </TableHead>
                    <TableHead className="text-[10px] text-[#5a705a] uppercase tracking-wider font-medium">
                      Type
                    </TableHead>
                    <TableHead className="text-[10px] text-[#5a705a] uppercase tracking-wider font-medium">
                      Risk Level
                    </TableHead>
                    <TableHead className="text-[10px] text-[#5a705a] uppercase tracking-wider font-medium text-right">
                      Volume (Mm³)
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {LOCATIONS.map((loc) => {
                    const vol = Math.round(risk * loc.factor * 1.8);
                    const cls = getRiskLevel(risk * loc.factor, 100);
                    return (
                      <TableRow
                        key={loc.name}
                        className="border-white/[0.07] hover:bg-[#1c251c]"
                      >
                        <TableCell className="text-[13px] text-[#e8f0e2]">
                          {loc.name}
                        </TableCell>
                        <TableCell className="text-[13px] text-[#5a705a]">
                          {loc.type}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${getRiskBadgeClass(cls)}`}
                          >
                            {getRiskLabel(cls)}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-[12px] text-[#8fa88a] text-right">
                          {vol}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Flow bars */}
            <div className="bg-[#161d16] border border-white/[0.07] rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.07]">
                <span className="text-xs font-semibold text-[#8fa88a] uppercase tracking-wider">
                  Meltwater Volume by Zone
                </span>
              </div>
              <div className="p-4 space-y-3">
                {ZONES_DATA.map((z) => {
                  const pct = Math.round(risk * z.factor);
                  const vol = Math.round(risk * z.factor * 0.9);
                  return (
                    <div key={z.name} className="flex items-center gap-3">
                      <span className="text-xs text-[#8fa88a] min-w-[90px]">
                        {z.name}
                      </span>
                      <div className="flex-1 h-1.5 bg-[#1c251c] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${pct}%`,
                            background: z.col,
                          }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-[#8fa88a] min-w-[50px] text-right">
                        {vol} Mm³
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Satellite data */}
            <div className="bg-[#161d16] border border-white/[0.07] rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.07]">
                <span className="text-xs font-semibold text-[#8fa88a] uppercase tracking-wider">
                  Satellite Data Sources
                </span>
              </div>
              <div className="divide-y divide-white/[0.07]">
                {[
                  {
                    name: "Sentinel-2 MSI",
                    label: "NDSI Snow Index",
                    status: "Active",
                    statusClass: "bg-[#22c55e]/10 text-[#4ade80]",
                    dot: "bg-[#4ade80] shadow-[0_0_6px_#4ade80]",
                  },
                  {
                    name: "Sentinel-1 SAR",
                    label: "All-weather moisture",
                    status: "Active",
                    statusClass: "bg-[#22c55e]/10 text-[#4ade80]",
                    dot: "bg-[#4ade80] shadow-[0_0_6px_#4ade80]",
                  },
                  {
                    name: "Copernicus DEM",
                    label: "Terrain 30m res.",
                    status: "Loaded",
                    statusClass: "bg-[#22c55e]/10 text-[#4ade80]",
                    dot: "bg-[#4ade80] shadow-[0_0_6px_#4ade80]",
                  },
                  {
                    name: "ECMWF ERA5",
                    label: "Temperature model",
                    status: "6h delay",
                    statusClass: "bg-[#EF9F27]/10 text-[#EF9F27]",
                    dot: "bg-[#EF9F27] shadow-[0_0_6px_#EF9F27]",
                  },
                ].map((sat) => (
                  <div
                    key={sat.name}
                    className="flex items-center justify-between px-4 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-1.5 h-1.5 rounded-full ${sat.dot}`} />
                      <span className="text-[13px] text-[#e8f0e2]">
                        {sat.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#5a705a]">
                        {sat.label}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${sat.statusClass}`}
                      >
                        {sat.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="px-4 py-3 border-t border-white/[0.07] space-y-1.5">
                <div className="flex justify-between text-xs text-[#5a705a]">
                  <span>Last S-2 acquisition</span>
                  <span className="text-[#8fa88a] font-mono">
                    Today 06:42 UTC
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[#5a705a]">
                  <span>Next pass</span>
                  <span className="text-[#8fa88a] font-mono">
                    +{state.days} days
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[#5a705a]">
                  <span>Coverage</span>
                  <span className="text-[#8fa88a] font-mono">
                    10 km × 10 km tiles
                  </span>
                </div>
              </div>
            </div>

            {/* Alerts */}
            <div className="bg-[#161d16] border border-white/[0.07] rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
                <span className="text-xs font-semibold text-[#8fa88a] uppercase tracking-wider">
                  Active Alerts
                </span>
                <span className="font-mono text-[11px] font-bold w-5 h-5 rounded-full bg-[#E24B4A]/15 text-[#F09595] border border-[#E24B4A]/40 flex items-center justify-center">
                  {alerts.length}
                </span>
              </div>
              <div className="divide-y divide-white/[0.07]">
                {alerts.map((a, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 px-4 py-3 animate-[fadeIn_0.4s_ease]"
                  >
                    <div
                      className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${
                        a.level === "critical"
                          ? "bg-[#E24B4A] shadow-[0_0_6px_#E24B4A]"
                          : a.level === "high"
                            ? "bg-[#EF9F27] shadow-[0_0_6px_#EF9F27]"
                            : "bg-[#378ADD]"
                      }`}
                    />
                    <div>
                      <div className="text-[13px] text-[#e8f0e2] font-medium">
                        {a.title}
                      </div>
                      <div className="text-[11px] text-[#5a705a] mt-0.5">
                        {a.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
