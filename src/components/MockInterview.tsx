import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Camera, CameraOff, Check, ChevronDown, Crown, Lock, Mic, MicOff, PhoneOff, RotateCcw, Send, Sparkles, Timer, Trophy, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { MembershipModal } from "./MembershipModal";
import { SiteFooter, SiteHeader } from "./SiteHeader";
import { uaeSectors } from "../lib/options";
import { useAuth } from "../lib/session";
import { toolGate, useSiteSettings } from "../lib/site-settings";

const CALL_SECONDS = 300;
const AVATAR = "/images/mock-interviewer-avatar.jpg";
const levels = ["Fresher", "Mid-Career", "Senior", "Executive"] as const;
type Level = (typeof levels)[number];
type Line = { role: "interviewer" | "candidate"; text: string };
type Status = "connecting" | "speaking" | "listening" | "thinking" | "recording";
type Report = {
  overallScore: number;
  verdict: string;
  scores: { communication: number; starEvidence: number; industryDepth: number; uaeReadiness: number };
  strengths: string[];
  improvements: string[];
  nextSteps: string[];
};

type RecResult = { isFinal: boolean; 0: { transcript: string } };
type RecEvent = { resultIndex: number; results: ArrayLike<RecResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: RecEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
};

function recognitionCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const malePatterns = [
  /Microsoft (Guy|Andrew|Christopher|Eric|Brian|Davis|Roger|Steffan|Jason|Tony).*Online/i,
  /Google UK English Male/i,
  /Microsoft (David|Mark|George|Ryan)/i,
  /^(Daniel|Alex|Aaron|Arthur|Fred|Tom|Evan|Reed|Rishi|Oliver|Gordon|Lee|Nathan)\b/i,
  /\bmale\b/i,
];

function pickVoice(): { voice: SpeechSynthesisVoice | null; male: boolean } {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return { voice: null, male: false };
  const voices = window.speechSynthesis.getVoices().filter((voice) => /^en(-|_|$)/i.test(voice.lang));
  for (const pattern of malePatterns) {
    const match = voices.find((voice) => pattern.test(voice.name) && !/female/i.test(voice.name));
    if (match) return { voice: match, male: true };
  }
  return { voice: voices.find((voice) => /en-US/i.test(voice.lang)) ?? voices[0] ?? null, male: false };
}

function clock(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

async function callApi<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch("/api/mock-interview", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error || "The interviewer could not respond. Please try again.");
  return payload;
}

export function MockInterview() {
  const auth = useAuth();
  const siteSettings = useSiteSettings();
  if (!auth.ready) return <div className="min-h-screen bg-navy-950" />;
  if (toolGate(siteSettings, "mock_interview", auth.user)) return <LockedPreview />;
  return <Studio />;
}

/* ---------------------------------- Locked ---------------------------------- */

function LockedPreview() {
  const auth = useAuth();
  const siteSettings = useSiteSettings();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmAccess(input: { mode: "signup" | "login" | "unlock"; name: string; email: string; password: string }) {
    setBusy(true);
    setError(null);
    try {
      let current = auth.user;
      if (input.mode === "signup") current = await auth.signup({ name: input.name, email: input.email, password: input.password });
      if (input.mode === "login") current = await auth.login({ email: input.email, password: input.password });
      // Goes to PayNow only when the interview is Paid; unlock() never returns while redirecting.
      if (toolGate(siteSettings, "mock_interview", current)) await auth.unlock();
      setOpen(false);
      toast.success("Lifetime access is on your account. Your interview room is ready.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const sample = [
    { label: "Communication", value: 84 },
    { label: "STAR evidence", value: 72 },
    { label: "Industry depth", value: 78 },
    { label: "UAE readiness", value: 88 },
  ];

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <section className="relative isolate overflow-hidden bg-navy-950 text-sand-50">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(197,164,126,0.25),transparent_55%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-[1fr_1.15fr] lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-gold-600 px-3.5 py-1.5 text-[11px] font-bold tracking-widest text-navy-950 uppercase"><Crown className="size-3.5" /> Paid members only</span>
            <h1 className="font-display mt-5 text-4xl font-medium sm:text-6xl">Your live virtual mock interview.</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-sand-50/75 sm:text-lg">Sit across from David Mercer, Senior Hiring Director, on a real-time video call. He asks questions for your exact industry and level, listens to your answers, follows up on what you say and scores you the second you hang up.</p>
            <ul className="mt-7 grid gap-3 p-0 text-sm sm:grid-cols-2">
              {["25 UAE & Middle East sectors + custom", "Speak live or type your replies", "Hard 5-minute call, like a real screen", "Instant scorecard with coaching"].map((item) => (
                <li key={item} className="flex list-none items-center gap-2 text-sand-50/85"><Check className="size-4 shrink-0 text-gold-500" /> {item}</li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div className="relative aspect-video overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/10">
              <img src={AVATAR} alt="David Mercer, Senior Hiring Director" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
              <div className="absolute top-4 left-4 flex items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold tracking-widest text-white uppercase"><span className="size-1.5 animate-pulse rounded-full bg-white" /> Live</span>
                <span className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">HD</span>
              </div>
              <span className="absolute top-4 right-4 rounded-full bg-black/55 px-3 py-1 font-mono text-sm font-semibold backdrop-blur">05:00</span>
              <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-3">
                <div>
                  <p className="m-0 text-sm font-semibold">David Mercer</p>
                  <p className="m-0 text-xs text-sand-50/70">Senior Hiring Director</p>
                </div>
                <div className="rounded-xl bg-black/55 px-3 py-2 text-xs backdrop-blur">“Walk me through a result you owned in your last role.”</div>
              </div>
            </div>
            <div className="absolute -bottom-6 -left-2 hidden w-56 rounded-2xl bg-white p-4 text-navy-900 shadow-2xl sm:block">
              <p className="m-0 text-[10px] font-semibold tracking-widest text-gold-700 uppercase">Sample scorecard</p>
              <p className="font-display m-0 mt-1 text-4xl">81<span className="text-base text-navy-900/50">/100</span></p>
              <p className="m-0 text-xs font-semibold text-emerald-700">Strong Hire</p>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-14">
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">1 · Choose your interview</p>
            <div className="mt-4 grid gap-3 opacity-80">
              <div className="rounded-lg border border-navy-900/10 bg-sand-50 px-3 py-2.5 text-sm">Finance, Banking & Investments (DIFC / ADGM)</div>
              <div className="rounded-lg border border-navy-900/10 bg-sand-50 px-3 py-2.5 text-sm">Relationship Manager</div>
              <div className="grid grid-cols-4 gap-1 text-[11px]">{levels.map((item) => <span key={item} className={"rounded-md py-1.5 text-center " + (item === "Senior" ? "bg-navy-900 text-sand-50" : "bg-sand-100")}>{item}</span>)}</div>
            </div>
          </div>
          <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">2 · Live 5-minute call</p>
            <div className="mt-4 flex items-center gap-4">
              <div className="grid size-16 place-items-center rounded-full bg-navy-900 text-gold-500"><Timer className="size-7" /></div>
              <p className="m-0 text-sm leading-relaxed text-navy-900/70">David speaks every question aloud. You answer by voice or by typing. He reacts to your answers and probes for detail.</p>
            </div>
          </div>
          <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <p className="text-[11px] font-semibold tracking-widest text-gold-700 uppercase">3 · Instant scorecard</p>
            <div className="mt-4 grid gap-2.5">
              {sample.map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs"><span>{item.label}</span><span className="font-semibold">{item.value}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-sand-100"><div className="h-full rounded-full bg-gold-600" style={{ width: item.value + "%" }} /></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden rounded-3xl bg-navy-950 p-8 text-center text-sand-50 shadow-xl ring-1 ring-gold-600/40 sm:p-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(197,164,126,0.18),transparent_60%)]" />
          <div className="relative">
            <Lock className="mx-auto size-8 text-gold-500" />
            <p className="mt-4 text-[11px] font-semibold tracking-[0.25em] text-gold-500 uppercase">Paid Members Only · Unlock with 49 AED Once-Off Lifetime Access</p>
            <h2 className="font-display mx-auto mt-3 max-w-2xl text-3xl sm:text-5xl">Practise until the real interview feels easy.</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm text-sand-50/70">One payment of 49 AED unlocks unlimited live mock interviews, plus every CV download, letter and member tool. No subscription, ever.</p>
            <button type="button" onClick={() => setOpen(true)} className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gold-600 px-7 py-4 text-sm font-semibold text-navy-950 shadow-lg shadow-gold-600/25 transition-transform hover:scale-[1.02]">
              Unlock with 49 AED Once-Off · Lifetime Access <ArrowRight className="size-4" />
            </button>
            {!auth.user && <p className="mt-4 text-xs text-sand-50/60">Prefer to start with a free account? <Link to="/signup?next=/mock-interview" className="font-semibold text-gold-500">Sign up</Link> or <Link to="/login?next=/mock-interview" className="font-semibold text-gold-500">log in</Link>.</p>}
            <p className="mt-6 text-xs text-sand-50/50">Free tools stay free: <Link to="/toolkit" className="text-gold-500">job-hunting toolkit</Link> · <Link to="/applications" className="text-gold-500">My applications</Link></p>
          </div>
        </section>
      </main>
      <MembershipModal open={open} user={auth.user} busy={busy} error={error} onClose={() => setOpen(false)} onSubmit={(input) => void confirmAccess(input)} />
      <SiteFooter />
    </div>
  );
}

/* ---------------------------------- Studio ---------------------------------- */

function Studio() {
  const [phase, setPhase] = useState<"setup" | "live" | "evaluating" | "report">("setup");
  const [sector, setSector] = useState(uaeSectors.find((item) => item.id === "finance")?.id ?? uaeSectors[0]!.id);
  const [custom, setCustom] = useState("");
  const [role, setRole] = useState("");
  const [level, setLevel] = useState<Level>("Mid-Career");
  const [lines, setLines] = useState<Line[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);

  const industry = sector === "custom" ? custom.trim() : uaeSectors.find((item) => item.id === sector)?.en ?? "";
  const titles = uaeSectors.find((item) => item.id === sector)?.titles ?? [];

  const config = { industry, role: role.trim(), level };

  async function evaluate(transcript: Line[], seconds: number) {
    setPhase("evaluating");
    setEvalError(null);
    setDuration(seconds);
    try {
      const result = await callApi<Report>({ action: "evaluate", ...config, elapsedSeconds: Math.min(400, seconds), messages: transcript });
      setReport(result);
      setPhase("report");
    } catch (caught) {
      setEvalError(caught instanceof Error ? caught.message : "The scorecard could not be generated.");
    }
  }

  function begin() {
    if (industry.length < 2) {
      toast.error("Choose an industry or type your custom sector.");
      return;
    }
    // Unlock speech on iOS / Safari inside the click gesture.
    try {
      if ("speechSynthesis" in window) {
        const warm = new SpeechSynthesisUtterance(" ");
        warm.volume = 0;
        window.speechSynthesis.speak(warm);
      }
    } catch {
      /* speech optional */
    }
    setLines([]);
    setReport(null);
    setPhase("live");
  }

  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      {phase === "setup" && (
        <section className="relative isolate overflow-hidden bg-navy-950 text-sand-50">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(197,164,126,0.22),transparent_55%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-6 py-12 lg:grid-cols-[1fr_1.1fr] lg:py-16">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-gold-600/20 px-3.5 py-1.5 text-[11px] font-bold tracking-widest text-gold-500 uppercase"><Crown className="size-3.5" /> Lifetime member · Interview room</span>
              <h1 className="font-display mt-4 text-4xl font-medium sm:text-5xl">Live virtual mock interview</h1>
              <p className="mt-3 max-w-xl text-sand-50/70">Choose your interview. David will open the call, ask questions for your sector and level, and respond to what you say. The call ends automatically at 5:00.</p>
              <div className="mt-6 grid gap-4 rounded-3xl bg-white/5 p-5 ring-1 ring-white/10 sm:p-6">
                <label className="grid gap-1.5 text-xs font-semibold tracking-wide text-sand-50/60 uppercase">Industry
                  <select value={sector} onChange={(event) => setSector(event.target.value)} className="rounded-lg border border-white/10 bg-navy-900 px-3 py-2.5 text-sm font-normal tracking-normal text-sand-50 normal-case outline-none focus:ring-2 focus:ring-gold-600">
                    {uaeSectors.map((item) => <option key={item.id} value={item.id}>{item.en}</option>)}
                    <option value="custom">Custom sector…</option>
                  </select>
                </label>
                {sector === "custom" && (
                  <label className="grid gap-1.5 text-xs font-semibold tracking-wide text-sand-50/60 uppercase">Custom sector
                    <input value={custom} onChange={(event) => setCustom(event.target.value)} placeholder="e.g. Luxury yachting, Esports, Renewable hydrogen" className="rounded-lg border border-white/10 bg-navy-900 px-3 py-2.5 text-sm font-normal tracking-normal text-sand-50 normal-case outline-none focus:ring-2 focus:ring-gold-600" />
                  </label>
                )}
                <label className="grid gap-1.5 text-xs font-semibold tracking-wide text-sand-50/60 uppercase">Target role
                  <input list="mock-titles" value={role} onChange={(event) => setRole(event.target.value)} placeholder={titles[0] ? "e.g. " + titles[0] : "e.g. Operations Manager"} className="rounded-lg border border-white/10 bg-navy-900 px-3 py-2.5 text-sm font-normal tracking-normal text-sand-50 normal-case outline-none focus:ring-2 focus:ring-gold-600" />
                  <datalist id="mock-titles">{titles.map((title) => <option key={title} value={title} />)}</datalist>
                </label>
                <div className="grid gap-1.5 text-xs font-semibold tracking-wide text-sand-50/60 uppercase">Experience level
                  <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {levels.map((item) => (
                      <button key={item} type="button" role="radio" aria-checked={level === item} onClick={() => setLevel(item)} className={"rounded-lg px-2 py-2.5 text-xs font-semibold tracking-normal normal-case " + (level === item ? "bg-gold-600 text-navy-950" : "bg-navy-900 text-sand-50 ring-1 ring-white/10")}>{item}</button>
                    ))}
                  </div>
                </div>
                <button type="button" onClick={begin} className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gold-600 px-6 py-4 text-sm font-semibold text-navy-950 shadow-lg shadow-gold-600/20 transition-transform hover:scale-[1.01]"><Timer className="size-4" /> Start 5-Minute Virtual Interview</button>
                <p className="m-0 text-[11px] leading-relaxed text-sand-50/50">Use headphones for the best experience. Your browser may ask for microphone access. Practice only: scores are coaching guidance, not a hiring decision.</p>
              </div>
            </div>
            <div className="relative aspect-video overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/10">
              <img src={AVATAR} alt="David Mercer, Senior Hiring Director" className="mock-breathe h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
              <span className="absolute top-4 left-4 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold backdrop-blur">Waiting room · Ready when you are</span>
              <div className="absolute bottom-4 left-4"><p className="m-0 text-sm font-semibold">David Mercer</p><p className="m-0 text-xs text-sand-50/70">Senior Hiring Director</p></div>
            </div>
          </div>
        </section>
      )}

      {phase === "live" && <LiveCall config={config} onEnd={(transcript, seconds) => { setLines(transcript); void evaluate(transcript, seconds); }} />}

      {phase === "evaluating" && (
        <section className="grid min-h-[70vh] place-items-center bg-navy-950 px-6 text-center text-sand-50">
          <div>
            {!evalError ? (
              <>
                <div className="mx-auto size-16 animate-spin rounded-full border-4 border-gold-600/20 border-t-gold-500" />
                <h2 className="font-display mt-6 text-3xl">Call ended. Preparing your scorecard…</h2>
                <p className="text-sand-50/60">David is reviewing your answers.</p>
              </>
            ) : (
              <>
                <h2 className="font-display text-3xl">The scorecard could not be generated</h2>
                <p className="text-sand-50/70">{evalError}</p>
                <div className="mt-6 flex justify-center gap-3">
                  <button type="button" className="rounded-xl bg-gold-600 px-5 py-3 text-sm font-semibold text-navy-950" onClick={() => void evaluate(lines, duration)}>Try again</button>
                  <button type="button" className="rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold" onClick={() => setPhase("setup")}>Start New Mock Interview</button>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {phase === "report" && report && <Scorecard report={report} lines={lines} config={config} duration={duration} onRestart={() => setPhase("setup")} />}
      <SiteFooter />
    </div>
  );
}

function LiveCall({ config, onEnd }: { config: { industry: string; role: string; level: Level }; onEnd: (lines: Line[], seconds: number) => void }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [status, setStatus] = useState<Status>("connecting");
  const [remaining, setRemaining] = useState(CALL_SECONDS);
  const [caption, setCaption] = useState("Connecting to David…");
  const [interim, setInterim] = useState("");
  const [typed, setTyped] = useState("");
  const [muted, setMuted] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [listening, setListening] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const linesRef = useRef<Line[]>([]);
  const startedAt = useRef(Date.now());
  const ended = useRef(false);
  const mutedRef = useRef(false);
  const busy = useRef(false);
  const recRef = useRef<Recognition | null>(null);
  const finalText = useRef("");
  const sendOnEnd = useRef(false);
  const camRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const warned = useRef(false);
  const speakTimer = useRef(0);
  const voiceRef = useRef<{ voice: SpeechSynthesisVoice | null; male: boolean }>({ voice: null, male: false });
  const logEnd = useRef<HTMLDivElement | null>(null);
  const interimRef = useRef("");
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  useEffect(() => { interimRef.current = interim; }, [interim]);

  const Ctor = recognitionCtor();
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  const elapsed = () => (Date.now() - startedAt.current) / 1000;

  useEffect(() => {
    if (!canSpeak) return;
    const load = () => { voiceRef.current = pickVoice(); };
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, [canSpeak]);

  useEffect(() => {
    const box = logEnd.current?.parentElement?.parentElement;
    if (box && box.scrollHeight > box.clientHeight) box.scrollTop = box.scrollHeight;
  }, [lines, showLog]);

  const finishSpeaking = useCallback(() => {
    window.clearTimeout(speakTimer.current);
    if (ended.current) return;
    setStatus((prev) => (prev === "speaking" ? "listening" : prev));
  }, []);

  const speak = useCallback((text: string) => {
    setCaption(text);
    if (mutedRef.current || !canSpeak) {
      setStatus("speaking");
      window.clearTimeout(speakTimer.current);
      speakTimer.current = window.setTimeout(finishSpeaking, Math.min(6000, 900 + text.length * 25));
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const picked = voiceRef.current.voice ? voiceRef.current : pickVoice();
    if (picked.voice) utterance.voice = picked.voice;
    utterance.lang = picked.voice?.lang ?? "en-US";
    utterance.rate = 1;
    utterance.pitch = picked.male ? 0.95 : 0.72;
    utterance.onstart = () => setStatus("speaking");
    utterance.onend = finishSpeaking;
    utterance.onerror = finishSpeaking;
    setStatus("speaking");
    synth.speak(utterance);
    window.clearTimeout(speakTimer.current);
    speakTimer.current = window.setTimeout(finishSpeaking, 4000 + text.split(/\s+/).length * 520);
  }, [canSpeak, finishSpeaking]);

  const stopAll = useCallback(() => {
    window.clearTimeout(speakTimer.current);
    if (canSpeak) window.speechSynthesis.cancel();
    sendOnEnd.current = false;
    try { recRef.current?.abort(); } catch { /* ignore */ }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, [canSpeak]);

  const hangUp = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    stopAll();
    const pending = finalText.current.trim();
    const transcript = pending ? [...linesRef.current, { role: "candidate" as const, text: pending }] : linesRef.current;
    onEndRef.current(transcript, Math.min(CALL_SECONDS, elapsed()));
  }, [stopAll]);

  const ask = useCallback(async (history: Line[]) => {
    busy.current = true;
    setStatus("thinking");
    try {
      const { reply } = await callApi<{ reply: string }>({ action: "turn", ...config, elapsedSeconds: Math.min(400, elapsed()), messages: history });
      if (ended.current) return;
      const next = [...history, { role: "interviewer" as const, text: reply }];
      linesRef.current = next;
      setLines(next);
      speak(reply);
    } catch (caught) {
      if (ended.current) return;
      toast.error(caught instanceof Error ? caught.message : "The interviewer could not respond.");
      setStatus("listening");
      setCaption(history.length ? "Connection hiccup — please repeat or type your last answer." : "We couldn't connect the call. Hang up and try again.");
    } finally {
      busy.current = false;
    }
  }, [config, speak]);

  const submit = useCallback((text: string): boolean => {
    const clean = text.trim();
    if (!clean || ended.current) return false;
    if (busy.current) {
      toast.message("David is still responding — one moment, then send again.");
      return false;
    }
    if (canSpeak) window.speechSynthesis.cancel();
    const next = [...linesRef.current, { role: "candidate" as const, text: clean }];
    linesRef.current = next;
    setLines(next);
    setInterim("");
    void ask(next);
    return true;
  }, [ask, canSpeak]);

  // Open the call.
  const opened = useRef(false);
  useEffect(() => {
    ended.current = false;
    if (!opened.current) {
      opened.current = true;
      startedAt.current = Date.now();
      void ask([]);
    }
    return () => {
      ended.current = true;
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hard 5:00 countdown.
  useEffect(() => {
    const id = window.setInterval(() => {
      const left = CALL_SECONDS - elapsed();
      setRemaining(left);
      if (left <= 30 && !warned.current) {
        warned.current = true;
        toast.warning("30 seconds left — start wrapping up your answer.");
      }
      if (left <= 0) hangUp();
    }, 250);
    return () => window.clearInterval(id);
  }, [hangUp]);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    if (next && canSpeak) {
      window.speechSynthesis.cancel();
      finishSpeaking();
    }
  }

  async function toggleCam() {
    if (camOn) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCamOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      setCamOn(true);
      window.setTimeout(() => { if (camRef.current) camRef.current.srcObject = stream; }, 0);
    } catch {
      toast.error("No camera is available. The interview works fine without it.");
    }
  }

  function toggleMic() {
    if (!Ctor) {
      setVoiceNote("Voice input isn't supported in this browser. Type your reply below instead.");
      return;
    }
    if (listening) {
      sendOnEnd.current = true;
      try { recRef.current?.stop(); } catch { /* ignore */ }
      return;
    }
    if (busy.current) {
      toast.message("David is still responding — one moment.");
      return;
    }
    if (canSpeak) window.speechSynthesis.cancel();
    window.clearTimeout(speakTimer.current);
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    finalText.current = "";
    sendOnEnd.current = true;
    rec.onresult = (event) => {
      let live = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i]!;
        if (result.isFinal) finalText.current += " " + result[0].transcript;
        else live += result[0].transcript;
      }
      setInterim((finalText.current + " " + live).trim());
    };
    rec.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") setVoiceNote("Microphone access was blocked. Allow it in your browser settings, or type your reply below.");
      else if (event.error === "no-speech") setVoiceNote("We didn't catch that. Tap the mic and try again, or type below.");
    };
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
      const text = (finalText.current || "").trim() || interimRef.current.trim();
      finalText.current = "";
      if (ended.current) return;
      setStatus((prev) => (prev === "recording" ? "listening" : prev));
      if (sendOnEnd.current && text) { if (!submit(text)) setTyped(text); }
      else setInterim("");
    };
    try {
      rec.start();
      recRef.current = rec;
      setVoiceNote(null);
      setListening(true);
      setStatus("recording");
    } catch {
      setVoiceNote("The microphone couldn't start. Type your reply below instead.");
    }
  }

  const speaking = status === "speaking";
  const urgent = remaining <= 30;
  const statusLabel: Record<Status, string> = {
    connecting: "Connecting…",
    speaking: "Speaking…",
    listening: "Listening to you…",
    thinking: "Thinking…",
    recording: "Listening to you…",
  };

  return (
    <section className="bg-navy-950 text-sand-50">
      <div className="mx-auto grid max-w-7xl gap-5 px-3 py-5 sm:px-6 lg:grid-cols-[1fr_340px] lg:py-8">
        <div>
          <div className={"relative aspect-[4/5] overflow-hidden rounded-3xl bg-black shadow-2xl transition-shadow duration-300 sm:aspect-video " + (speaking ? "ring-4 ring-gold-500/80 shadow-gold-600/30" : "ring-1 ring-white/10")}>
            <img src={AVATAR} alt="David Mercer, live" className={"mock-breathe h-full w-full object-cover " + (speaking ? "mock-talking" : "")} />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />
            <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 sm:top-4 sm:left-4">
              <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold tracking-widest text-white uppercase"><span className="size-1.5 animate-pulse rounded-full bg-white" /> Live</span>
              <span className="rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">HD</span>
              <span className="hidden rounded-full bg-black/55 px-2.5 py-1 text-[11px] backdrop-blur sm:inline">{config.industry}{config.role ? " · " + config.role : ""} · {config.level}</span>
            </div>
            <div className={"absolute top-3 right-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-sm font-bold backdrop-blur sm:top-4 sm:right-4 sm:text-base " + (urgent ? "animate-pulse bg-red-600 text-white" : remaining <= 60 ? "bg-gold-600 text-navy-950" : "bg-black/55 text-white")}>
              <Timer className="size-4" /> {clock(remaining)}
            </div>
            {urgent && remaining > 0 && <div className="absolute top-14 left-1/2 -translate-x-1/2 rounded-full bg-red-600/90 px-3 py-1 text-xs font-semibold">Under 30 seconds — wrap up your answer</div>}

            <div className="absolute right-3 bottom-3 left-3 sm:right-4 sm:bottom-4 sm:left-4">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-6 items-end gap-[3px]" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5, 6].map((bar) => (
                    <span key={bar} className={"w-[4px] rounded-full bg-gold-500 " + (speaking ? "mock-eq" : "h-[4px] opacity-50")} style={speaking ? { animationDelay: bar * 0.09 + "s", animationDuration: 0.55 + (bar % 3) * 0.17 + "s" } : undefined} />
                  ))}
                </div>
                <div>
                  <p className="m-0 text-sm font-semibold">David Mercer</p>
                  <p className="m-0 text-[11px] text-sand-50/70">Senior Hiring Director · <span className={status === "thinking" ? "text-gold-500" : status === "recording" ? "text-emerald-400" : ""}>{statusLabel[status]}</span></p>
                </div>
              </div>
              <p aria-live="polite" className="m-0 max-w-3xl rounded-2xl bg-black/60 px-4 py-3 text-sm leading-relaxed backdrop-blur sm:text-base">{caption}</p>
              {interim && <p className="mt-2 mb-0 max-w-3xl rounded-2xl bg-emerald-900/70 px-4 py-2 text-sm italic backdrop-blur">You: {interim}</p>}
            </div>

            {camOn && (
              <video ref={camRef} autoPlay playsInline muted className="absolute top-14 right-3 w-24 -scale-x-100 rounded-xl object-cover ring-2 ring-white/30 sm:top-16 sm:right-4 sm:w-44" style={{ aspectRatio: "4 / 3" }} />
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={toggleMute} aria-pressed={muted} className={"grid size-12 place-items-center rounded-full " + (muted ? "bg-white text-navy-900" : "bg-white/10")} title={muted ? "Unmute David" : "Mute David"} aria-label={muted ? "Unmute interviewer" : "Mute interviewer"}>{muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}</button>
            <button type="button" onClick={toggleMic} className={"relative flex h-16 items-center gap-2 rounded-full px-6 text-sm font-semibold shadow-lg transition-colors " + (listening ? "bg-emerald-600 text-white" : "bg-gold-600 text-navy-950")} aria-label={listening ? "Stop and send answer" : "Tap to speak"}>
              {listening && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/40" />}
              <span className="relative flex items-center gap-2">{listening ? <MicOff className="size-5" /> : <Mic className="size-5" />} {listening ? "Tap to send answer" : "Tap to speak"}</span>
            </button>
            <button type="button" onClick={() => void toggleCam()} className={"grid size-12 place-items-center rounded-full " + (camOn ? "bg-white text-navy-900" : "bg-white/10")} title={camOn ? "Turn camera off" : "Turn camera on"} aria-label={camOn ? "Turn camera off" : "Turn camera on"}>{camOn ? <Camera className="size-5" /> : <CameraOff className="size-5" />}</button>
            <button type="button" onClick={hangUp} className="flex h-12 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white shadow-lg hover:bg-red-700"><PhoneOff className="size-5" /> Hang Up & Get Score</button>
          </div>
          {voiceNote && <p className="mt-3 text-center text-xs text-gold-500">{voiceNote}</p>}

          <form className="mx-auto mt-4 flex max-w-3xl gap-2" onSubmit={(event) => { event.preventDefault(); if (submit(typed)) setTyped(""); }}>
            <input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Type Reply — or tap the mic to answer out loud" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-sand-50 outline-none placeholder:text-sand-50/40 focus:ring-2 focus:ring-gold-600" />
            <button type="submit" disabled={!typed.trim() || status === "thinking" || status === "connecting"} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-navy-900 disabled:opacity-40"><Send className="size-4" /> Send</button>
          </form>
        </div>

        <aside className="rounded-3xl bg-white/5 p-4 ring-1 ring-white/10 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
          <button type="button" className="flex w-full items-center justify-between text-left text-[11px] font-semibold tracking-widest text-gold-500 uppercase lg:pointer-events-none" onClick={() => setShowLog(!showLog)}>Live transcript <ChevronDown className={"size-4 lg:hidden " + (showLog ? "rotate-180" : "")} /></button>
          <div className={"mt-3 gap-3 " + (showLog ? "grid" : "hidden lg:grid")}>
            {lines.length === 0 && <p className="m-0 text-xs text-sand-50/50">The conversation will appear here.</p>}
            {lines.map((line, index) => (
              <div key={index} className={"rounded-2xl px-3 py-2 text-sm leading-relaxed " + (line.role === "interviewer" ? "bg-white/10" : "ml-6 bg-gold-600/20")}>
                <p className="m-0 text-[10px] font-semibold tracking-widest text-sand-50/50 uppercase">{line.role === "interviewer" ? "David" : "You"}</p>
                {line.text}
              </div>
            ))}
            <div ref={logEnd} />
          </div>
        </aside>
      </div>
    </section>
  );
}

function Ring({ value }: { value: number }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  const color = value >= 80 ? "#047857" : value >= 62 ? "#c5a47e" : "#b42318";
  return (
    <svg viewBox="0 0 128 128" className="size-40 sm:size-48">
      <circle cx="64" cy="64" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="10" />
      <circle cx="64" cy="64" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * Math.max(0, Math.min(100, value))) / 100} transform="rotate(-90 64 64)" style={{ transition: "stroke-dashoffset 1.2s ease" }} />
      <text x="64" y="62" textAnchor="middle" fill="#fbfaf7" fontSize="34" fontFamily="Newsreader, Georgia, serif">{value}</text>
      <text x="64" y="84" textAnchor="middle" fill="rgba(251,250,247,0.6)" fontSize="11">out of 100</text>
    </svg>
  );
}

function Scorecard({ report, lines, config, duration, onRestart }: { report: Report; lines: Line[]; config: { industry: string; role: string; level: Level }; duration: number; onRestart: () => void }) {
  const [showTranscript, setShowTranscript] = useState(false);
  const bars = [
    { label: "Communication", value: report.scores.communication },
    { label: "STAR evidence", value: report.scores.starEvidence },
    { label: "Industry depth", value: report.scores.industryDepth },
    { label: "UAE readiness", value: report.scores.uaeReadiness },
  ];
  const linkify = (text: string) => text.split(/(\/toolkit|\/builder)/g).map((part, index) => part === "/toolkit" || part === "/builder" ? <Link key={index} to={part} className="font-semibold text-gold-700">{part === "/toolkit" ? "the toolkit" : "the CV builder"}</Link> : part);
  return (
    <>
      <section className="bg-navy-950 text-sand-50">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-12 md:grid-cols-[auto_1fr]">
          <Ring value={report.overallScore} />
          <div>
            <p className="m-0 text-[11px] font-semibold tracking-widest text-gold-500 uppercase">Post-call scorecard · {clock(duration)} call</p>
            <h1 className="font-display mt-2 text-4xl sm:text-5xl">{report.verdict}</h1>
            <p className="text-sand-50/70">{config.industry}{config.role ? " · " + config.role : ""} · {config.level} · Interviewer: David Mercer</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {bars.map((bar) => (
                <div key={bar.label}>
                  <div className="flex justify-between text-sm"><span>{bar.label}</span><span className="font-semibold">{bar.value}</span></div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gold-500 transition-all duration-1000" style={{ width: bar.value + "%" }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <main className="mx-auto grid max-w-6xl gap-6 px-6 py-10">
        <div className="grid gap-6 md:grid-cols-2">
          <article className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <h2 className="font-display m-0 flex items-center gap-2 text-2xl"><Trophy className="size-5 text-emerald-700" /> Strengths</h2>
            <ul className="mt-4 grid gap-3 p-0">{report.strengths.map((item) => <li key={item} className="flex list-none gap-3 text-sm leading-relaxed"><Check className="mt-0.5 size-4 shrink-0 text-emerald-700" />{item}</li>)}</ul>
          </article>
          <article className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <h2 className="font-display m-0 flex items-center gap-2 text-2xl"><Sparkles className="size-5 text-gold-700" /> Coaching feedback</h2>
            <ul className="mt-4 grid gap-3 p-0">{report.improvements.map((item) => <li key={item} className="flex list-none gap-3 text-sm leading-relaxed"><ArrowRight className="mt-0.5 size-4 shrink-0 text-gold-700" />{item}</li>)}</ul>
          </article>
        </div>
        <article className="rounded-3xl bg-sand-100 p-6 ring-1 ring-black/5">
          <h2 className="font-display m-0 text-2xl">Your next steps</h2>
          <ol className="mt-4 grid gap-2 pl-5 text-sm leading-relaxed">{report.nextSteps.map((item) => <li key={item}>{linkify(item)}</li>)}</ol>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
            <Link to="/toolkit" className="rounded-full bg-white px-3 py-1.5 text-navy-900 no-underline ring-1 ring-black/10">Interview preparation checklist</Link>
            <Link to="/builder" className="rounded-full bg-white px-3 py-1.5 text-navy-900 no-underline ring-1 ring-black/10">Strengthen your CV</Link>
            <Link to="/applications" className="rounded-full bg-white px-3 py-1.5 text-navy-900 no-underline ring-1 ring-black/10">My applications</Link>
          </div>
        </article>
        <article className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <button type="button" className="flex w-full items-center justify-between text-left" onClick={() => setShowTranscript(!showTranscript)}>
            <span className="font-display text-2xl">Full transcript</span>
            <ChevronDown className={"size-5 transition-transform " + (showTranscript ? "rotate-180" : "")} />
          </button>
          {showTranscript && (
            <div className="mt-4 grid gap-3">
              {lines.length === 0 && <p className="text-sm text-navy-900/60">No conversation was recorded.</p>}
              {lines.map((line, index) => (
                <div key={index} className={"rounded-2xl px-4 py-3 text-sm leading-relaxed " + (line.role === "interviewer" ? "bg-sand-50" : "ml-8 bg-gold-600/15")}>
                  <p className="m-0 text-[10px] font-semibold tracking-widest text-navy-900/50 uppercase">{line.role === "interviewer" ? "David Mercer" : "You"}</p>
                  {line.text}
                </div>
              ))}
            </div>
          )}
        </article>
        <div className="flex justify-center">
          <button type="button" onClick={onRestart} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-7 py-4 text-sm font-semibold text-sand-50 shadow-lg"><RotateCcw className="size-4" /> Start New Mock Interview</button>
        </div>
        <p className="text-center text-xs text-navy-900/50">Practice feedback only. Hiring decisions remain with employers; no tool can guarantee a job.</p>
      </main>
    </>
  );
}
