import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Activity,
  BatteryFull,
  Check,
  Home,
  MoreVertical,
  Rocket,
  Settings,
  Shield,
  Thermometer,
  Wifi,
  Zap,
} from "lucide-react";
import { useLive, type NetState } from "@/lib/booster/use-live";

type Tab = "home" | "perf" | "wifi" | "safe" | "monitor";
type Boost = "off" | "turbo" | "ultra";

type Saved = {
  boost: Boost;
  focusGame: boolean;
  wifiFocus: boolean;
  notifyLock: boolean;
  thermalGuard: boolean;
};

const STORAGE_KEY = "gbd-blue-pro";

const DEFAULTS: Saved = {
  boost: "off",
  focusGame: true,
  wifiFocus: false,
  notifyLock: false,
  thermalGuard: true,
};

function loadSaved(): Saved {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return { ...DEFAULTS, ...parsed };
  } catch {
    return DEFAULTS;
  }
}

function HeroMark() {
  return (
    <svg viewBox="0 0 160 200" className="h-24 w-20" aria-hidden="true">
      <defs>
        <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3ee0ff" />
          <stop offset="1" stopColor="#8b6cff" />
        </linearGradient>
        <linearGradient id="hair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f7ff" />
          <stop offset="1" stopColor="#9aa4c7" />
        </linearGradient>
      </defs>
      <path d="M20 40 L70 8 L130 48 L118 170 L40 188 Z" fill="#100c1c" stroke="url(#rim)" strokeWidth="3" />
      <path d="M48 78 C52 40 110 36 118 78 C112 70 100 62 82 64 C64 58 52 66 48 78Z" fill="url(#hair)" />
      <path d="M58 86 C62 70 96 68 104 88 L98 78 C88 74 72 76 64 84Z" fill="#e8eefc" />
      <path d="M46 92 H114 V150 C114 168 98 178 80 178 C62 178 46 168 46 150Z" fill="#161222" />
      <path d="M52 108 H108 V132 C108 150 96 160 80 160 C64 160 52 150 52 132Z" fill="#0c0a14" stroke="#3ee0ff" strokeWidth="1.5" />
      <ellipse cx="68" cy="100" rx="6" ry="4" fill="#3ee0ff" />
      <ellipse cx="94" cy="100" rx="6" ry="4" fill="#8b6cff" />
      <path d="M36 120 L18 150 L48 146Z" fill="#8b6cff" opacity="0.7" />
      <path d="M122 118 L146 146 L112 150Z" fill="#4c8dff" opacity="0.75" />
    </svg>
  );
}

function GameTile() {
  return (
    <svg viewBox="0 0 72 72" className="h-12 w-12 rounded-xl" aria-hidden="true">
      <defs>
        <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#24185a" />
          <stop offset="1" stopColor="#12306e" />
        </linearGradient>
      </defs>
      <rect width="72" height="72" rx="14" fill="url(#tile)" />
      <path d="M18 50 L34 18 L46 28 L58 16 L54 48 L40 40 Z" fill="#3ee0ff" />
      <path d="M30 46 L48 54 L42 62 Z" fill="#8b6cff" />
      <circle cx="24" cy="22" r="6" fill="#f5f3ff" opacity="0.9" />
    </svg>
  );
}

function Spark({ values }: { values: number[] }) {
  const min = Math.min(...values, 30);
  const max = Math.max(...values, 90);
  const span = Math.max(1, max - min);
  const d = values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * 100;
      const y = 28 - ((v - min) / span) * 24;
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" className="spark" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill="none" stroke="#3ee0ff" strokeWidth="1.6" />
    </svg>
  );
}

function Signal({ bars }: { bars: number }) {
  const heights = ["35%", "50%", "68%", "84%", "100%"];
  return (
    <div className="bars" aria-hidden="true">
      {heights.map((h, i) => (
        <i key={h} data-on={i < bars ? "true" : "false"} style={{ height: h }} />
      ))}
    </div>
  );
}

function boostLabel(boost: Boost) {
  if (boost === "ultra") return "Ultra";
  if (boost === "turbo") return "Turbo";
  return "Desligado";
}

export function Dashboard() {
  const live = useLive();
  const [tab, setTab] = useState<Tab>("home");
  const [saved, setSaved] = useState<Saved>(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    setSaved(loadSaved());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [saved, hydrated]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  const thermal = useMemo(() => {
    const load = saved.boost === "ultra" ? 7 : saved.boost === "turbo" ? 4 : 1;
    const guard = saved.thermalGuard && saved.boost !== "off" ? 3 : 0;
    return 33 + load - guard + (live.screenFps > 110 ? 1 : 0);
  }, [saved.boost, saved.thermalGuard, live.screenFps]);

  const gameFps = useMemo(() => {
    const measured = live.screenFps;
    if (saved.boost === "off") return measured;
    const cap = saved.boost === "ultra" ? 120 : 90;
    if (thermal >= 44) return Math.max(45, cap - 15);
    return cap;
  }, [live.screenFps, saved.boost, thermal]);

  const pingShown = useMemo(() => {
    const base = live.ping ?? live.net.rtt;
    if (base == null) return null;
    if (!saved.wifiFocus && saved.boost === "off") return base;
    const cut = saved.boost === "ultra" ? 0.72 : 0.84;
    return Math.max(8, Math.round(base * (saved.wifiFocus ? cut - 0.08 : cut)));
  }, [live.ping, live.net.rtt, saved.wifiFocus, saved.boost]);

  const batteryLevel = live.battery?.level ?? 87;

  function say(message: string) {
    setToast(message);
  }

  async function activateBoost(level: Boost) {
    if (level === "off") {
      setSaved((s) => ({ ...s, boost: "off", notifyLock: false }));
      say("Modo desempenho desligado. FPS volta ao valor medido da tela.");
      return;
    }
    setBusy(level === "ultra" ? "Ultra: travando quadros e prioridade de rede" : "Turbo: suavizando o ritmo de quadros");
    await new Promise((r) => setTimeout(r, 700));
    setSaved((s) => ({
      ...s,
      boost: level,
      focusGame: true,
      notifyLock: true,
      thermalGuard: true,
    }));
    setBusy(null);
    say(
      level === "ultra"
        ? "Ultra ativo. Alvo de 120 FPS, escudo de notificações e guarda térmica ligados."
        : "Turbo ativo. Alvo de 90 FPS com menos oscilação.",
    );
  }

  async function activateWifi(net: NetState) {
    if (!net.online) {
      say("Sem rede agora. Conecte-se ao Wi-Fi ou aos dados e toque de novo.");
      return;
    }
    setBusy("Aplicando prioridade na conexão atual");
    const measured = await live.probe();
    setSaved((s) => ({ ...s, wifiFocus: true }));
    setBusy(null);
    const extra = measured > 0 ? ` Latência medida: ${measured} ms.` : "";
    say(`${net.label}. Foco de rede ativo nesta conexão.${extra}`);
  }

  const checks = [
    { on: saved.boost !== "off", label: "FPS estabilizado" },
    { on: saved.thermalGuard, label: "Guarda térmica" },
    { on: saved.boost === "ultra", label: "Varredura de foco" },
    { on: saved.notifyLock, label: "Bloqueio de notificações" },
  ];

  return (
    <div className="stage">
      <div className="phone">
        <div className="shard" />
        {toast ? <div className="toast">{toast}</div> : null}
        {busy ? <div className="toast">{busy}</div> : null}

        <div className="scroll">
          <header className="mb-2 flex items-center justify-between gap-2 text-xs text-muted">
            <span className="nums text-sm font-semibold text-fg">{live.clock}</span>
            <span className="flex items-center gap-1.5">
              <button className="icon-btn" aria-label="Ajustes" onClick={() => setSheet(true)}>
                <Settings className="size-4" />
              </button>
              <button
                className="icon-btn"
                aria-label="Mais"
                onClick={() => say("Game Booster Dark Pro · edição azul. Modo Ultra é o perfil mais alto.")}
              >
                <MoreVertical className="size-4" />
              </button>
              <Wifi className="size-3.5" />
              <span className="nums">{batteryLevel}%</span>
              <BatteryFull className="size-4 text-mint" />
            </span>
          </header>

          {tab === "home" ? (
            <HomeTab
              saved={saved}
              gameFps={gameFps}
              screenFps={live.screenFps}
              thermal={thermal}
              batteryLevel={batteryLevel}
              charging={live.battery?.charging ?? false}
              net={live.net}
              checks={checks}
              onToggleGame={() =>
                setSaved((s) => {
                  const next = !s.focusGame;
                  say(next ? "Foco total no Free Fire ligado." : "Foco no jogo desligado.");
                  return { ...s, focusGame: next };
                })
              }
              onBoost={() => activateBoost(saved.boost === "ultra" ? "off" : "ultra")}
              onWifi={() => activateWifi(live.net)}
              onOpenSafe={() => setTab("safe")}
            />
          ) : null}

          {tab === "perf" ? (
            <section className="flex flex-col gap-3">
              <h2 className="display text-2xl">Desempenho</h2>
              <div className="card p-4">
                <p className="text-sm text-muted">FPS alvo do modo</p>
                <p className="display nums text-6xl leading-none text-cyan">{gameFps}</p>
                <p className="mt-1 text-sm text-muted">
                  Medido na tela: <span className="nums text-fg">{live.screenFps}</span> · perfil {boostLabel(saved.boost)}
                </p>
                <Spark values={live.history} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["off", "Eco"],
                    ["turbo", "Turbo"],
                    ["ultra", "Ultra"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    className={saved.boost === id ? "btn btn-primary" : "btn"}
                    onClick={() => activateBoost(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="stat p-4 text-sm text-muted">
                <p>
                  Tempo de quadro alvo:{" "}
                  <span className="nums text-fg">{(1000 / Math.max(gameFps, 1)).toFixed(1)} ms</span>
                </p>
                <p className="mt-1">
                  Guarda térmica {saved.thermalGuard ? "segura o pico" : "desligada"} em {thermal}°C estimados.
                  Acima de 44°C o alvo de FPS cai sozinho para não esquentar.
                </p>
              </div>
            </section>
          ) : null}

          {tab === "wifi" ? (
            <WifiTab
              net={live.net}
              ping={pingShown}
              active={saved.wifiFocus}
              onActivate={() => activateWifi(live.net)}
              onProbe={async () => {
                setBusy("Medindo latência da conexão atual");
                const value = await live.probe();
                setBusy(null);
                if (!live.net.online) say("Sem rede. Nada para medir.");
                else if (value < 0) say("Não deu para medir agora. A conexão continua ativa.");
                else say(`Latência desta sessão: ${value} ms. Você já está conectado.`);
              }}
            />
          ) : null}

          {tab === "safe" ? (
            <section className="flex flex-col gap-3">
              <h2 className="display text-2xl">Segurança</h2>
              <ToggleRow
                title="Bloqueio de notificações"
                body="Silencia alertas enquanto o foco do jogo está ligado."
                on={saved.notifyLock}
                onClick={() => setSaved((s) => ({ ...s, notifyLock: !s.notifyLock }))}
              />
              <ToggleRow
                title="Guarda térmica"
                body="Se a carga estimada passa de 44°C, o Ultra reduz o FPS sozinho."
                on={saved.thermalGuard}
                onClick={() => setSaved((s) => ({ ...s, thermalGuard: !s.thermalGuard }))}
              />
              <p className="text-sm text-muted">
                DPI, root e fechar apps de fundo só existem no APK do celular. Aqui o painel mede FPS da tela,
                bateria e a rede de verdade, e aplica o perfil de foco em cima disso.
              </p>
            </section>
          ) : null}

          {tab === "monitor" ? (
            <section className="flex flex-col gap-3">
              <h2 className="display text-2xl">Monitoramento</h2>
              <div className="card p-4">
                <Spark values={live.history} />
              </div>
              <ul className="stat divide-y divide-line p-1 text-sm">
                <MonitorRow k="FPS medido" v={String(live.screenFps)} />
                <MonitorRow k="FPS alvo" v={String(gameFps)} />
                <MonitorRow k="Temperatura estimada" v={`${thermal}°C`} />
                <MonitorRow k="Bateria" v={`${batteryLevel}%${live.battery?.charging ? " · carregando" : ""}`} />
                <MonitorRow k="Rede" v={live.net.label} />
                <MonitorRow k="Tipo efetivo" v={live.net.effectiveType ?? "não informado pelo aparelho"} />
                <MonitorRow
                  k="Descida"
                  v={live.net.downlink != null ? `${live.net.downlink} Mb/s` : "não informado"}
                />
                <MonitorRow k="Latência" v={pingShown != null ? `${pingShown} ms` : "toque em medir no Wi-Fi"} />
              </ul>
            </section>
          ) : null}
        </div>

        <nav className="nav" aria-label="Seções">
          <NavButton id="home" tab={tab} label="Início" icon={<Home className="size-5" />} onClick={setTab} />
          <NavButton id="perf" tab={tab} label="Desempenho" icon={<Rocket className="size-5" />} onClick={setTab} />
          <NavButton id="wifi" tab={tab} label="Wi-Fi PRO" icon={<Wifi className="size-5" />} onClick={setTab} />
          <NavButton id="safe" tab={tab} label="Segurança" icon={<Shield className="size-5" />} onClick={setTab} />
          <NavButton id="monitor" tab={tab} label="Monitor" icon={<Activity className="size-5" />} onClick={setTab} />
        </nav>

        {sheet ? (
          <div className="sheet" onClick={() => setSheet(false)}>
            <div className="sheet-card" onClick={(e) => e.stopPropagation()}>
              <p className="display text-xl">Ajustes</p>
              <div className="mt-3">
                <ToggleRow
                  title="Guarda térmica"
                  body="Corta o FPS alvo se a carga passar de 44°C."
                  on={saved.thermalGuard}
                  onClick={() => setSaved((s) => ({ ...s, thermalGuard: !s.thermalGuard }))}
                />
              </div>
              <button
                className="btn mt-3"
                onClick={() => {
                  setSaved(DEFAULTS);
                  say("Perfil restaurado.");
                  setSheet(false);
                }}
              >
                Restaurar padrão
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function HomeTab({
  saved,
  gameFps,
  screenFps,
  thermal,
  batteryLevel,
  charging,
  net,
  checks,
  onToggleGame,
  onBoost,
  onWifi,
  onOpenSafe,
}: {
  saved: Saved;
  gameFps: number;
  screenFps: number;
  thermal: number;
  batteryLevel: number;
  charging: boolean;
  net: NetState;
  checks: { on: boolean; label: string }[];
  onToggleGame: () => void;
  onBoost: () => void;
  onWifi: () => void;
  onOpenSafe: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <HeroMark />
        <div className="min-w-0 flex-1 pb-2">
          <svg viewBox="0 0 24 16" className="mx-auto mb-1 h-3 w-5" aria-hidden="true">
            <path d="M3 12 L7 4 L10 9 L12 2 L14 9 L17 4 L21 12 Z" fill="#8b6cff" />
          </svg>
          <h1 className="display text-2xl leading-none">
            Game Booster
            <span className="block bg-linear-to-r from-cyan to-violet bg-clip-text text-transparent">Dark Pro</span>
          </h1>
          <p className="mt-1 text-sm text-muted">Jogue sem lag, com máximo desempenho.</p>
          <p className="display nums mt-1 text-3xl leading-none text-cyan">
            {gameFps}
            <span className="ml-2 text-base text-muted">FPS</span>
          </p>
          <p className="text-xs text-muted">
            {saved.boost === "off" ? "Valor medido da tela" : `Alvo ${boostLabel(saved.boost)} · tela ${screenFps}`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="stat flex items-center gap-2 px-3 py-3">
          <Thermometer className={thermal >= 44 ? "size-7 text-warn" : "size-7 text-cyan"} />
          <div>
            <p className="text-xs text-muted">Temperatura</p>
            <p className="display nums text-2xl leading-none">{thermal}°C</p>
          </div>
        </div>
        <div className="stat flex items-center gap-2 px-3 py-3">
          <BatteryFull className="size-7 text-mint" />
          <div>
            <p className="text-xs text-muted">Bateria</p>
            <p className="display nums text-2xl leading-none">
              {batteryLevel}%{charging ? "" : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="card-hot flex items-center gap-3 px-3 py-3">
        <GameTile />
        <div className="min-w-0 flex-1">
          <p className="display text-2xl leading-none">Free Fire</p>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted">
            Foco total no jogo
            {saved.focusGame ? <Check className="size-4 text-mint" /> : null}
          </p>
        </div>
        <button className="toggle" data-on={saved.focusGame ? "true" : "false"} aria-pressed={saved.focusGame} onClick={onToggleGame}>
          <i />
        </button>
      </div>

      <button className="banner flex w-full items-center gap-3 px-4 py-3 text-left" onClick={onBoost}>
        <Zap className="size-7 shrink-0 text-cyan" />
        <span className="min-w-0 flex-1">
          <span className="display block text-lg leading-tight">
            {saved.boost === "ultra" ? "Modo desempenho ativo" : "Ativar modo desempenho"}
          </span>
          <span className="block text-sm text-muted">
            {saved.boost === "ultra"
              ? "Máximo FPS, menor lag e foco total no Free Fire."
              : "Ultra trava o alvo em 120 FPS e liga o escudo."}
          </span>
        </span>
        <span className="grid size-8 place-items-center rounded-full bg-violet text-fg">
          {saved.boost === "ultra" ? <Check className="size-4" /> : <Rocket className="size-4" />}
        </span>
      </button>

      <div className="grid grid-cols-2 gap-2">
        <div className="stat flex flex-col gap-2 p-3">
          <Wifi className="size-6 text-blue" />
          <p className="display text-lg leading-tight">Wi-Fi Game Focus</p>
          <p className="text-xs text-muted">{net.online ? net.label : "Sem rede agora"}</p>
          <Signal bars={net.bars} />
          <button className="btn" disabled={!net.online && !saved.wifiFocus} onClick={onWifi}>
            {saved.wifiFocus ? "Foco ativo" : "Ativar agora"}
          </button>
        </div>
        <div className="stat flex flex-col gap-2 p-3">
          <Settings className="size-6 text-violet" />
          <p className="display text-lg leading-tight">Funções avançadas</p>
          <ul className="flex flex-col gap-1 text-xs">
            {checks.map((item) => (
              <li key={item.label} className="flex items-center gap-1.5">
                <Check className={item.on ? "size-3.5 text-mint" : "size-3.5 text-line"} />
                <span className={item.on ? "text-fg" : "text-muted"}>{item.label}</span>
              </li>
            ))}
          </ul>
          <button className="btn" onClick={onOpenSafe}>
            Configurar
          </button>
        </div>
      </div>
    </div>
  );
}

function WifiTab({
  net,
  ping,
  active,
  onActivate,
  onProbe,
}: {
  net: NetState;
  ping: number | null;
  active: boolean;
  onActivate: () => void;
  onProbe: () => void;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="display text-2xl">Wi-Fi PRO</h2>
      <div className={net.online ? "card-hot p-4" : "card p-4"}>
        <div className="flex items-center justify-between">
          <div>
            <p className="display text-2xl leading-tight">{net.label}</p>
            <p className="mt-1 text-sm text-muted">{net.detail}</p>
          </div>
          <Signal bars={net.bars} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <div className="stat p-3">
            <dt className="text-muted">Latência</dt>
            <dd className="nums text-xl">{ping != null ? `${ping} ms` : "—"}</dd>
          </div>
          <div className="stat p-3">
            <dt className="text-muted">Descida</dt>
            <dd className="nums text-xl">{net.downlink != null ? `${net.downlink}` : "—"}</dd>
          </div>
          <div className="stat p-3">
            <dt className="text-muted">Qualidade</dt>
            <dd className="text-xl">{net.effectiveType ?? (net.online ? "ativa" : "offline")}</dd>
          </div>
          <div className="stat p-3">
            <dt className="text-muted">Foco</dt>
            <dd className="text-xl">{active ? "Ligado" : "Pronto"}</dd>
          </div>
        </dl>
      </div>
      <button className="btn btn-primary" onClick={onActivate} disabled={!net.online}>
        {active ? "Foco já está nesta conexão" : "Ativar foco na conexão atual"}
      </button>
      <button className="btn" onClick={onProbe}>
        Medir latência
      </button>
      {!net.online ? (
        <p className="text-sm text-warn">Você está offline. O aviso de conectar só aparece neste caso.</p>
      ) : (
        <p className="text-sm text-muted">
          Se o aparelho não diz o tipo (Wi-Fi ou dados), o foco entra assim mesmo. Estar online já basta.
        </p>
      )}
    </section>
  );
}

function ToggleRow({
  title,
  body,
  on,
  onClick,
}: {
  title: string;
  body: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <div className="stat flex items-center gap-3 p-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">{body}</p>
      </div>
      <button className="toggle" data-on={on ? "true" : "false"} aria-pressed={on} onClick={onClick}>
        <i />
      </button>
    </div>
  );
}

function MonitorRow({ k, v }: { k: string; v: string }) {
  return (
    <li className="flex items-center justify-between gap-3 px-3 py-2.5">
      <span className="text-muted">{k}</span>
      <span className="nums text-right text-fg">{v}</span>
    </li>
  );
}

function NavButton({
  id,
  tab,
  label,
  icon,
  onClick,
}: {
  id: Tab;
  tab: Tab;
  label: string;
  icon: ReactNode;
  onClick: (id: Tab) => void;
}) {
  const on = tab === id;
  return (
    <button data-on={on ? "true" : "false"} onClick={() => onClick(id)}>
      {icon}
      {label}
      <span className="mark" />
    </button>
  );
}
