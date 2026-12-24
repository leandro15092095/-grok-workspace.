import { useCallback, useEffect, useState } from "react";

export type NetKind = "wifi" | "cellular" | "ethernet" | "other" | "unknown" | "offline";

export type NetState = {
  online: boolean;
  kind: NetKind;
  label: string;
  detail: string;
  effectiveType: string | null;
  downlink: number | null;
  rtt: number | null;
  bars: number;
};

type Connection = {
  type?: string;
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  addEventListener?: (type: string, cb: () => void) => void;
  removeEventListener?: (type: string, cb: () => void) => void;
};

function connection(): Connection | undefined {
  const nav = navigator as Navigator & { connection?: Connection };
  return nav.connection;
}

function barsFor(online: boolean, rtt: number | null, effective: string | null): number {
  if (!online) return 0;
  if (rtt != null) {
    if (rtt < 40) return 5;
    if (rtt < 80) return 4;
    if (rtt < 150) return 3;
    if (rtt < 300) return 2;
    return 1;
  }
  if (effective === "4g") return 4;
  if (effective === "3g") return 3;
  if (effective === "2g" || effective === "slow-2g") return 2;
  return 4;
}

export function readNet(): NetState {
  const online = typeof navigator !== "undefined" ? navigator.onLine : true;
  const conn = typeof navigator !== "undefined" ? connection() : undefined;
  const raw = conn?.type ?? null;
  const effectiveType = conn?.effectiveType ?? null;
  const downlink = typeof conn?.downlink === "number" ? conn.downlink : null;
  const rtt = typeof conn?.rtt === "number" ? conn.rtt : null;

  if (!online) {
    return {
      online: false,
      kind: "offline",
      label: "Sem rede",
      detail: "Nenhuma conexão ativa. O foco só pede rede quando você está realmente offline.",
      effectiveType,
      downlink,
      rtt,
      bars: 0,
    };
  }

  let kind: NetKind = "unknown";
  let label = "Conexão ativa";
  let detail = "Você já está online. O foco usa esta conexão — não precisa conectar de novo.";

  if (raw === "wifi") {
    kind = "wifi";
    label = "Wi-Fi conectado";
    detail = "Rede sem fio detectada. Prioridade do jogo pode ser ativada agora.";
  } else if (raw === "cellular") {
    kind = "cellular";
    label = "Dados móveis";
    detail = "Você já está online pelos dados. O foco usa esta conexão.";
  } else if (raw === "ethernet") {
    kind = "ethernet";
    label = "Ethernet";
    detail = "Cabo detectado. Conexão estável para o foco do jogo.";
  } else if (raw === "bluetooth" || raw === "wimax" || raw === "other") {
    kind = "other";
    label = "Rede conectada";
    detail = "Há uma conexão ativa. O foco entra nela sem pedir Wi-Fi de novo.";
  }

  return {
    online: true,
    kind,
    label,
    detail,
    effectiveType,
    downlink,
    rtt,
    bars: barsFor(true, rtt, effectiveType),
  };
}

export async function measurePing(): Promise<number> {
  const started = performance.now();
  try {
    await fetch(`/?ping=${Date.now()}`, { cache: "no-store", method: "GET" });
    return Math.max(1, Math.round(performance.now() - started));
  } catch {
    return -1;
  }
}

type BatteryManager = {
  level: number;
  charging: boolean;
  addEventListener: (type: string, cb: () => void) => void;
  removeEventListener: (type: string, cb: () => void) => void;
};

export function useLive() {
  const [screenFps, setScreenFps] = useState(60);
  const [history, setHistory] = useState<number[]>(() => Array.from({ length: 24 }, () => 60));
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);
  const [net, setNet] = useState<NetState>({
    online: true,
    kind: "unknown",
    label: "Conexão ativa",
    detail: "Lendo a rede…",
    effectiveType: null,
    downlink: null,
    rtt: null,
    bars: 4,
  });
  const [clock, setClock] = useState("--:--");
  const [ping, setPing] = useState<number | null>(null);

  const probe = useCallback(async () => {
    const value = await measurePing();
    if (value > 0) setPing(value);
    setNet(readNet());
    return value;
  }, []);

  useEffect(() => {
    setNet(readNet());
    const tickClock = () => {
      const now = new Date();
      setClock(now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    };
    tickClock();
    const clockId = window.setInterval(tickClock, 1000);

    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      frames += 1;
      const dt = now - last;
      if (dt >= 500) {
        const fps = Math.max(1, Math.round((frames * 1000) / dt));
        setScreenFps(fps);
        setHistory((prev) => [...prev.slice(-27), fps]);
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onNet = () => setNet(readNet());
    window.addEventListener("online", onNet);
    window.addEventListener("offline", onNet);
    const conn = connection();
    conn?.addEventListener?.("change", onNet);

    let batteryRef: BatteryManager | null = null;
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManager> };
    if (nav.getBattery) {
      nav.getBattery().then((bat) => {
        batteryRef = bat;
        const sync = () => setBattery({ level: Math.round(bat.level * 100), charging: bat.charging });
        sync();
        bat.addEventListener("levelchange", sync);
        bat.addEventListener("chargingchange", sync);
      }).catch(() => {});
    }

    probe();

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(clockId);
      window.removeEventListener("online", onNet);
      window.removeEventListener("offline", onNet);
      conn?.removeEventListener?.("change", onNet);
      if (batteryRef) {
        batteryRef.removeEventListener("levelchange", () => {});
        batteryRef.removeEventListener("chargingchange", () => {});
      }
    };
  }, [probe]);

  return { screenFps, history, battery, net, clock, ping, probe, setNet };
}
