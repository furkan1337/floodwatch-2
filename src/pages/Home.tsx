import { useState } from "react";
import { MapPin, Satellite, Radio, Activity, Clock } from "lucide-react";
import Dashboard from "@/components/Dashboard";
import ChatPanel from "@/components/ChatPanel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface ZoneInfo {
  name: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  description: string;
  type: string;
}

export default function Home() {
  const [selectedZone, setSelectedZone] = useState<ZoneInfo | null>(null);
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <div className="flex h-screen bg-[#0a0f0a] text-[#e8f0e2] overflow-hidden">
      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-[#0a0f0a]/92 backdrop-blur-xl border-b border-white/[0.07]">
          <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-[#22c55e]/20 to-[#22c55e]/40 border border-[#22c55e]/30 rounded-lg flex items-center justify-center text-[#4ade80]">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  fill="none"
                >
                  <path
                    d="M10 2L13 7H17L14 11L15.5 16L10 13L4.5 16L6 11L3 7H7L10 2Z"
                    fill="currentColor"
                    opacity="0.9"
                  />
                </svg>
              </div>
              <div>
                <span className="font-mono text-[15px] font-bold text-[#e8f0e2] block leading-tight">
                  FloodWatch
                </span>
                <span className="text-[10px] text-[#5a705a] uppercase tracking-wider">
                  Meltwater Prediction System
                </span>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    selectedZone
                      ? "bg-[#4ade80] shadow-[0_0_8px_#4ade80]"
                      : "bg-[#EF9F27] shadow-[0_0_8px_#EF9F27]"
                  }`}
                  style={{ animation: "pulse 2s infinite" }}
                />
                <span className="text-[13px] text-[#8fa88a]">
                  {selectedZone ? "Zone Selected" : "Elevated Risk"}
                </span>
              </div>
              <span className="text-[11px] text-[#5a705a] font-mono">
                Sentinel-1/2 · Copernicus
              </span>
            </div>
          </div>
        </header>

        <Dashboard onZoneClick={setSelectedZone} />
      </div>

      {/* AI Chat Panel */}
      <ChatPanel open={chatOpen} onToggle={() => setChatOpen(!chatOpen)} />

      {/* Zone Detail Dialog */}
      <Dialog open={!!selectedZone} onOpenChange={() => setSelectedZone(null)}>
        <DialogContent className="bg-[#111d11] border-white/10 text-[#e8f0e2] max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#e8f0e2]">
              <MapPin size={16} className="text-[#4ade80]" />
              {selectedZone?.name}
            </DialogTitle>
            <DialogDescription className="text-[#8fa88a]">
              {selectedZone?.description}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="flex items-center gap-3 p-3 bg-[#0a0f0a] rounded-lg border border-white/[0.07]">
              <Satellite size={14} className="text-[#85B7EB]" />
              <div>
                <div className="text-[10px] text-[#5a705a] uppercase tracking-wider">
                  Type
                </div>
                <div className="text-[13px] text-[#e8f0e2] capitalize">
                  {selectedZone?.type}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-[#0a0f0a] rounded-lg border border-white/[0.07]">
              <Radio size={14} className="text-[#EF9F27]" />
              <div>
                <div className="text-[10px] text-[#5a705a] uppercase tracking-wider">
                  Coordinates
                </div>
                <div className="text-[13px] font-mono text-[#e8f0e2]">
                  {selectedZone?.x}, {selectedZone?.y} px
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-[#0a0f0a] rounded-lg border border-white/[0.07]">
              <Activity size={14} className="text-[#E24B4A]" />
              <div>
                <div className="text-[10px] text-[#5a705a] uppercase tracking-wider">
                  Monitoring Status
                </div>
                <div className="text-[13px] text-[#4ade80]">
                  Active · Sentinel-2 NDSI
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-[#0a0f0a] rounded-lg border border-white/[0.07]">
              <Clock size={14} className="text-[#1D9E75]" />
              <div>
                <div className="text-[10px] text-[#5a705a] uppercase tracking-wider">
                  Last Acquisition
                </div>
                <div className="text-[13px] font-mono text-[#e8f0e2]">
                  Today 06:42 UTC
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
