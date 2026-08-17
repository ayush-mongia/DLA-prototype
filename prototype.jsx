import React, { useState, useEffect, useRef } from "react";
import {
  Smartphone, ShieldCheck, KeyRound, Layers, Cpu, IndianRupee, Landmark,
  MessageSquare, FileCheck, Gauge, Share2, LineChart, Radar, FolderSearch,
  Fingerprint, ScanFace, Banknote, FileSignature, CalendarClock, Building2,
  Database, ClipboardCheck, Lock, RotateCcw, Check, ChevronRight, Signal, Wifi,
  BatteryFull, Sparkles, ArrowRight, Info, Clock, Activity, ShieldCheck as ShieldIcon
} from "lucide-react";

/* ---------- system graph nodes ---------- */
const N = {
  app:        { label: "DLA App",        cx: 62,  cy: 330, Icon: Smartphone,    kind: "client" },
  gateway:    { label: "API Gateway",    cx: 200, cy: 250, Icon: ShieldCheck,   kind: "edge" },
  auth:       { label: "Auth Service",   cx: 200, cy: 410, Icon: KeyRound,      kind: "edge" },
  los:        { label: "LOS",            cx: 390, cy: 150, Icon: Layers,        kind: "core" },
  bre:        { label: "BRE + Risk",     cx: 390, cy: 300, Icon: Cpu,           kind: "core" },
  pricing:    { label: "Pricing Engine", cx: 390, cy: 425, Icon: IndianRupee,   kind: "core" },
  lms:        { label: "LMS",            cx: 390, cy: 545, Icon: Landmark,      kind: "core" },
  sms:        { label: "SMS Gateway",    cx: 610, cy: 70,  Icon: MessageSquare, kind: "vendor" },
  pan:        { label: "PAN Verify",     cx: 610, cy: 116, Icon: FileCheck,     kind: "vendor" },
  bureau:     { label: "Credit Bureau",  cx: 610, cy: 162, Icon: Gauge,         kind: "vendor" },
  aa:         { label: "Acct Aggregator",cx: 610, cy: 208, Icon: Share2,        kind: "vendor" },
  analyzer:   { label: "Stmt Analyzer",  cx: 610, cy: 254, Icon: LineChart,     kind: "vendor" },
  altdata:    { label: "Alt-Data Model", cx: 610, cy: 300, Icon: Radar,         kind: "vendor" },
  ckyc:       { label: "CKYC / CERSAI",  cx: 610, cy: 346, Icon: FolderSearch,  kind: "vendor" },
  uidai:      { label: "UIDAI eKYC",     cx: 610, cy: 392, Icon: Fingerprint,   kind: "vendor" },
  face:       { label: "Face / Liveness",cx: 610, cy: 438, Icon: ScanFace,      kind: "vendor" },
  pennydrop:  { label: "Penny-drop",     cx: 610, cy: 484, Icon: Banknote,      kind: "vendor" },
  esign:      { label: "eSign ESP",      cx: 610, cy: 530, Icon: FileSignature, kind: "vendor" },
  nach:       { label: "NPCI Mandate",   cx: 610, cy: 576, Icon: CalendarClock, kind: "vendor" },
  disbank:    { label: "Disbursal Bank", cx: 610, cy: 622, Icon: Building2,     kind: "vendor" },
  appdb:      { label: "Application DB",  cx: 820, cy: 210, Icon: Database,      kind: "data" },
  ledger:     { label: "Consent Ledger", cx: 820, cy: 345, Icon: ClipboardCheck,kind: "data" },
  vault:      { label: "Doc Vault",      cx: 820, cy: 480, Icon: Lock,          kind: "data" },
};

const KIND_COLOR = {
  client: "#2563EB", edge: "#7C3AED", core: "#4F46E5", vendor: "#0D9488", data: "#64748B",
};

/* one-line role for each node, shown on hover */
const ROLE = {
  app: "the borrower's phone app",
  gateway: "every call passes through it: checks the session, routes it, blocks abuse",
  auth: "login only: sends and checks the OTP, then issues a session token",
  los: "the orchestrator: runs the application and calls vendors in the right order",
  bre: "Stage 2: applies the lender's rules and the risk model to decide eligibility",
  pricing: "Stage 2: turns the risk grade into the offer (amount, rate, fee, EMI)",
  lms: "Stage 4 on: creates the loan, releases the money, then services it",
  sms: "sends the login OTP", pan: "verifies PAN, returns name and DOB",
  bureau: "credit score and history (soft pull, then a hard pull on accept)",
  aa: "fetches bank statements with consent, via callback (async)",
  analyzer: "reads salary, bounces and balance from the statements",
  altdata: "scores new-to-credit applicants who have no bureau file",
  ckyc: "checks for an existing KYC record to reuse",
  uidai: "Aadhaar OTP eKYC: returns name, address and photo",
  face: "selfie liveness and face match against the Aadhaar photo",
  pennydrop: "confirms the bank account holder name, via callback (async)",
  esign: "Aadhaar eSign on the loan agreement, via callback (async)",
  nach: "registers the auto-debit mandate, via callback (async)",
  disbank: "sends the money to the borrower, status via callback (async)",
  appdb: "the application record, plus dedup and screening lists",
  ledger: "consent artifacts, each timestamped",
  vault: "signed documents and KYC records",
};

/* event factory */
const E = (from, to, method, endpoint, latency, req, res, status, pulls, note, reqJson, resJson, compute) =>
  ({ from, to, method, endpoint, latency, req, res, status, pulls: pulls || 0, note, reqJson, resJson, compute: !!compute });

/* ---------- the flow: screens + backend events ---------- */
const FLOW = [
  { id: "landing", stage: 1, cta: "Get started", events: [] },

  { id: "mobile", stage: 1, cta: "Send OTP", events: [
    E("auth", "sms", "POST", "/otp/send", 1600, "mobile: 98765 43210", "202 queued", "ok", 0,
      "Own OTP service so retry logic and fraud velocity rules stay in our control.",
      { mobile: "98765xxxxx", channel: "sms" }, { status: "queued", ref: "otp_9f3a" }),
  ]},

  { id: "otp", stage: 1, cta: "Verify", events: [
    E("gateway", "auth", "POST", "/otp/verify", 700, "otp: 4 2 8 1 6 3", "200 verified", "ok", 0,
      "Session issued as a device-bound JWT. Locked after 5 failed attempts.",
      { otp: "428163" }, { verified: true, jwt: "eyJ…", device_bound: true }),
  ]},

  { id: "details", stage: 1, cta: "Continue", events: [
    E("los", "pan", "POST", "/kyc/pan/verify", 3200, "pan: ABCDE1234F", "200 match", "ok", 1,
      "PAN is the identity spine. Name and DOB come back and prefill the form.",
      { pan: "ABCDE1234F" }, { name: "RAVI SHARMA", dob: "1994-06-12", match: true }),
    E("los", "appdb", "GET", "/applicant/dedup", 900, "pan + mobile", "200 no duplicate", "ok", 1,
      "Dedup runs before any paid bureau call. Cheapest fraud check first.",
      { pan: "ABCDE1234F", mobile: "98765xxxxx" }, { duplicate: false, prior_apps: 0 }),
    E("gateway", "appdb", "POST", "/risk/device-fingerprint", 800, "device + ip + geo", "200 low risk", "ok", 0,
      "Device fingerprint and velocity checks catch bot and mule patterns.",
      { device: "ios-17", emulator: false, ip_risk: "low" }, { risk: "low", score: 12 }),
    E("los", "appdb", "POST", "/risk/aml-pep-screen", 1100, "name + pan vs watchlists", "200 clear", "ok", 1,
      "AML and PEP screening. AML (Anti-Money Laundering) checks the applicant against financial-crime watchlists; PEP (Politically Exposed Person) flags high-profile officials for extra diligence.",
      { name: "RAVI SHARMA", lists: ["AML", "PEP", "sanctions"] }, { hit: false, cleared: true }),
  ]},

  { id: "eligibility", stage: 2, auto: true, cta: "Checking eligibility", events: [
    E("los", "ledger", "POST", "/consent/write", 500, "bureau + AA consent", "200 logged", "ok", 0,
      "Consent for bureau and AA is captured once, on the details screen, and written here with a timestamp.",
      { types: ["bureau", "account_aggregator"], ts: "…" }, { logged: true, artifact: "cns_71b2" }),
    E("los", "bre", "POST", "/underwrite/run", 400, "application_id", "200 decisioning", "ok", 0,
      "The LOS calls the decision engine. The BRE then pulls the bureau, bank and alt-data and scores them.",
      { application_id: "app_2231" }, { engine: "started" }),
    E("bre", "bureau", "POST", "/bureau/soft-pull", 2600, "pan · soft enquiry", "200 NO HIT", "branch", 1,
      "Soft pull, so browsing does not dent the score. This borrower is new-to-credit, so the bureau returns no hit.",
      { pan: "ABCDE1234F", enquiry: "soft" }, { hit: false, reason: "no_credit_history" }),
    E("bre", "aa", "POST", "/aa/fetch-statements", 9000, "consent handle · 12m", "200 12 mo fetched", "ok", 1,
      "Account Aggregator over manual upload. Consented, tamper-proof, and it removes the single worst drop-off point.",
      { fip: "bank", period: "12m" }, { months: 12, txns: 1840 }),
    E("bre", "analyzer", "POST", "/bsa/analyze", 3200, "statement bundle", "200 parsed", "ok", 0,
      "Analyzer reads salary credits, bounces and average balance from the raw statement.",
      { source: "aa_bundle" }, { salary: 35000, credits_regular: true, bounces_6m: 0, avg_bal: 21400 }),
    E("bre", "altdata", "POST", "/altdata/score", 2400, "device · telco · txn", "200 scored", "branch", 1,
      "NTC fallback. Without this we would reject the exact first-time borrower this journey is built for.",
      { signals: ["device", "telco", "cashflow"] }, { alt_score: 712, band: "B" }),
    E("bre", "bre", "COMPUTE", "affordability · FOIR", 900, "income vs obligations", "FOIR 31% · pass", "ok", 0,
      "FOIR keeps us from lending into a debt trap. 31% leaves room for the new EMI.",
      { income: 35000, obligations: 4200 }, { foir: 0.31, pass: true }, true),
    E("bre", "los", "POST", "/decision/write", 700, "risk grade B", "200 ELIGIBLE", "ok", 0,
      "Decision and grade are written to the application record and drive the price.",
      { grade: "B", eligible: true }, { status: "ELIGIBLE" }),
    E("pricing", "los", "POST", "/offer/generate", 1100, "grade B · ₹3L cap", "200 offer built", "ok", 0,
      "Grade sets the ROI band. NTC prices higher and starts with a smaller limit by design.",
      { max_amount: 300000, roi: 18, fee_pct: 2 }, { offer_id: "off_44c1" }),
  ]},

  { id: "offer", stage: 2, cta: "Accept offer", events: [
    E("bre", "bureau", "POST", "/bureau/hard-pull", 2600, "pan · hard enquiry", "200 recorded", "ok", 1,
      "Hard pull is a cost and a reportable enquiry, so it fires only when the user commits.",
      { pan: "ABCDE1234F", enquiry: "hard" }, { recorded: true }),
    E("los", "appdb", "POST", "/offer/lock", 600, "offer_id off_44c1", "200 locked", "ok", 0,
      "Locking the offer freezes the terms shown in the KFS.",
      { offer_id: "off_44c1" }, { locked: true }),
  ]},

  { id: "kyc_start", stage: 3, cta: "Verify identity", events: [
    E("los", "ckyc", "GET", "/ckyc/search", 2600, "pan · dob", "200 NOT FOUND", "branch", 1,
      "Check CKYC first. A hit skips Aadhaar collection entirely. First-timer has no record, so we go to Aadhaar.",
      { pan: "ABCDE1234F" }, { found: false }),
  ]},

  { id: "aadhaar", stage: 3, cta: "Verify Aadhaar", events: [
    E("los", "uidai", "POST", "/ekyc/aadhaar-otp", 4100, "aadhaar · otp", "200 eKYC ok", "ok", 1,
      "OTP eKYC for a small-ticket first loan. Video KYC is slower and costs more per case, so it is not the default.",
      { aadhaar: "xxxx-xxxx-1234", otp: "sent" }, { name: "Ravi Sharma", addr: "…", photo: "b64" }),
  ]},

  { id: "liveness", stage: 3, cta: "Capture selfie", events: [
    E("los", "face", "POST", "/kyc/liveness-match", 3600, "selfie vs aadhaar photo", "200 match 0.94", "ok", 0,
      "Liveness is the fraud gate on a fully digital flow. One retry allowed with clear guidance.",
      { liveness: true }, { live: true, match_score: 0.94 }),
  ]},

  { id: "bank", stage: 3, cta: "Verify account", events: [
    E("los", "pennydrop", "POST", "/bank/penny-drop", 4300, "acct 5021… · ifsc", "200 NAME MISMATCH", "err", 0,
      "Verify the disbursal destination before signing. A mismatch caught here is a failed transfer avoided later.",
      { account: "5021xxxx", ifsc: "HDFC0000123" }, { verified: true, name_match: false, bank_name: "R SHARMA" }),
    E("los", "pennydrop", "POST", "/bank/penny-drop", 2900, "acct 5021… · retry", "200 match", "ok", 0,
      "Retry with corrected name. Now the beneficiary matches and we can disburse safely.",
      { account: "5021xxxx", retry: true }, { verified: true, name_match: true }),
    E("los", "vault", "POST", "/ckyc/upload", 1200, "kyc record", "200 stored", "ok", 0,
      "KYC is uploaded to CKYC so the next lender, and our next loan, can reuse it.",
      { record: "kyc_ravi" }, { ckyc_ref: "ck_88fa" }),
  ]},

  { id: "kfs", stage: 4, cta: "Proceed", events: [
    E("los", "los", "COMPUTE", "generate KFS", 600, "locked offer", "APR + all-in cost", "ok", 0,
      "KFS is mandatory. It shows the all-in APR and every fee before the user consents to borrow.",
      { offer_id: "off_44c1" }, { apr: 21.3, kfs_id: "kfs_09" }, true),
  ]},

  { id: "esign", stage: 4, cta: "Sign agreement", events: [
    E("los", "esign", "POST", "/agreement/esign", 5200, "agreement · aadhaar esign", "200 signed", "ok", 0,
      "Aadhaar eSign is legally valid and instant. One OTP, no printing.",
      { doc: "loan_agreement.pdf", method: "aadhaar_esign" }, { signed: true, esign_ref: "es_2210" }),
    E("los", "vault", "POST", "/doc/store", 900, "signed pdf + hash", "200 stored", "ok", 0,
      "The signed agreement and its hash are stored for audit.",
      { hash: "sha256:…" }, { stored: true }),
  ]},

  { id: "mandate", stage: 4, cta: "Set up auto-pay", events: [
    E("lms", "nach", "POST", "/mandate/upi-autopay", 6100, "upi autopay · ₹—/mo", "200 registered", "ok", 0,
      "UPI Autopay first. Higher setup success and instant vs NACH, which stays as the fallback. Mandate setup is one of the three big drop points, so setup success matters.",
      { type: "upi_autopay", amount: "emi", freq: "monthly" }, { registered: true, umn: "umn_5f" }),
  ]},

  { id: "disbursing", stage: 4, auto: true, cta: "Disbursing", events: [
    E("los", "lms", "POST", "/loan-account/create", 1400, "sanctioned loan", "200 account live", "ok", 0,
      "The application hands off to the LMS. Servicing, schedule and repayments live here from now on.",
      { offer_id: "off_44c1" }, { lms_id: "LN000241", schedule: "24 EMIs" }),
    E("lms", "disbank", "POST", "/disbursal/payout", 4200, "IMPS · to verified acct", "200 UTR issued", "ok", 0,
      "Disbursal goes straight to the borrower's verified account per the RBI guidelines. No pass-through pool.",
      { rail: "IMPS", account: "5021xxxx" }, { utr: "UTR3391204", amount: 200000 }),
    E("lms", "bureau", "POST", "/bureau/report", 900, "new loan tradeline", "202 queued", "ok", 0,
      "The new loan is reported to the bureau, which starts building this first-timer's credit history.",
      { tradeline: "personal_loan" }, { queued: true }),
  ]},

  { id: "success", stage: 4, cta: "Done", events: [] },
];

const STAGES = ["Auth & Details", "Eligibility & Offer", "Digital KYC", "Agreement & Disbursal"];

/* ---------- helpers ---------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const inr = (n) => "₹" + n.toLocaleString("en-IN");
const emiOf = (P, roi, m) => { const r = roi / 12 / 100; const x = Math.pow(1 + r, m); return Math.round((P * r * x) / (x - 1)); };
const statusColor = (s) => (s === "err" ? "#DC2626" : s === "branch" ? "#D97706" : "#059669");
const ASYNC = new Set(["/aa/fetch-statements", "/bank/penny-drop", "/agreement/esign", "/mandate/upi-autopay", "/disbursal/payout"]);
const isAsync = (ev) => ASYNC.has(ev.endpoint);

export default function App() {
  const [idx, setIdx] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState({});
  const [log, setLog] = useState([]);
  const [metrics, setMetrics] = useState({ tat: 0, calls: 0, pulls: 0 });
  const [activeEdge, setActiveEdge] = useState(null);
  const [activeNodes, setActiveNodes] = useState([]);
  const [note, setNote] = useState("Tap through the app on the left. Every action traces the backend on the right. Hover any box to see what it does.");
  const [amount, setAmount] = useState(200000);
  const [tenure, setTenure] = useState(24);
  const [hover, setHover] = useState(null);
  const logRef = useRef(null);
  const autoGuard = useRef(-1);

  const screen = FLOW[idx];
  const roi = 18, feePct = 2;
  const emi = emiOf(amount, roi, tenure);

  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [log]);

  async function runEvents(events) {
    setRunning(true);
    let counter = log.length;
    for (const ev of events) {
      const rowId = `${idx}-${counter++}`;
      setNote(ev.note);
      if (!ev.compute) setActiveEdge({ from: ev.from, to: ev.to, status: ev.status });
      setActiveNodes([ev.from, ev.to]);
      setLog((l) => [...l, { ...ev, rowId, phase: "inflight", t: (metrics.tat / 1000).toFixed(1) + "s" }]);
      await sleep(clamp(ev.latency / 3.2, 320, 1400));
      setLog((l) => l.map((x) => (x.rowId === rowId ? { ...x, phase: "done" } : x)));
      setMetrics((m) => ({ tat: m.tat + ev.latency, calls: m.calls + (ev.compute ? 0 : 1), pulls: m.pulls + ev.pulls }));
      await sleep(160);
    }
    setActiveEdge(null); setActiveNodes([]); setRunning(false);
  }

  async function primary() {
    if (running) return;
    const s = FLOW[idx];
    if (s.events.length && !done[idx]) { await runEvents(s.events); setDone((d) => ({ ...d, [idx]: true })); advance(); }
    else advance();
  }
  function advance() { setIdx((i) => Math.min(i + 1, FLOW.length - 1)); }
  function reset() {
    setIdx(0); setRunning(false); setDone({}); setLog([]);
    setMetrics({ tat: 0, calls: 0, pulls: 0 }); setActiveEdge(null); setActiveNodes([]);
    setAmount(200000); setTenure(24);
    setNote("Tap through the app on the left. Every action traces the backend on the right. Hover any box to see what it does.");
    autoGuard.current = -1;
  }
  useEffect(() => {
    if (screen.auto && !done[idx] && !running && autoGuard.current !== idx) {
      autoGuard.current = idx;
      const t = setTimeout(() => primary(), 500);
      return () => clearTimeout(t);
    }
  }, [idx]); // eslint-disable-line

  return (
    <div className="w-full h-screen flex flex-col bg-[#F3F4F7] text-slate-900" style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif" }}>
      <style>{`
        @keyframes dashmove { to { stroke-dashoffset: -28; } }
        .flow-edge { stroke-dasharray: 7 7; animation: dashmove .55s linear infinite; }
        @keyframes softpulse { 0%,100%{ opacity:.45 } 50%{ opacity:1 } }
        .softpulse { animation: softpulse 1.1s ease-in-out infinite; }
        input[type=range]{ -webkit-appearance:none; appearance:none; height:6px; border-radius:99px; background:#E4E7EE; outline:none; }
        input[type=range]::-webkit-slider-thumb{ -webkit-appearance:none; width:22px; height:22px; border-radius:99px; background:#fff; border:2px solid #4F46E5; cursor:pointer; box-shadow:0 2px 8px rgba(79,70,229,.4); }
      `}</style>

      {/* top bar */}
      <header className="flex items-center gap-5 px-5 py-2.5 bg-white border-b border-[#E7E9EF] shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-[#4F46E5] flex items-center justify-center shadow-sm">
            <Activity size={17} className="text-white" strokeWidth={2.4} />
          </div>
          <div className="leading-tight">
            <div className="text-[13px] font-semibold tracking-tight text-slate-900">Loan Origination Console</div>
            <div className="text-[11px] text-slate-400">first-time borrower · single lender · sandbox</div>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center gap-1.5">
          {STAGES.map((st, i) => {
            const active = screen.stage === i + 1, passed = screen.stage > i + 1;
            return (
              <div key={i} className="flex items-center">
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-medium border transition-colors ${
                  active ? "bg-[#EEF0FE] border-[#C7CBF7] text-[#4338CA]"
                    : passed ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]"
                    : "bg-white border-[#EAECF2] text-slate-400"}`}>
                  {passed ? <Check size={12} strokeWidth={3} /> : <span className="font-semibold opacity-70">{i + 1}</span>}
                  {st}
                </div>
                {i < 3 && <ChevronRight size={13} className="mx-0.5 text-slate-300" />}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <Metric icon={Clock} label="elapsed" value={(metrics.tat / 1000).toFixed(1) + "s"} />
          <Metric icon={Activity} label="API calls" value={metrics.calls} />
          <Metric icon={Database} label="data pulls" value={metrics.pulls} />
          <button onClick={reset} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-[#E7E9EF] text-xs font-medium text-slate-600 transition-colors">
            <RotateCcw size={13} /> Reset
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* phone stage */}
        <div className="w-[452px] shrink-0 flex items-center justify-center border-r border-[#E7E9EF]"
          style={{ background: "radial-gradient(120% 90% at 50% 0%, #EEF0F6 0%, #F3F4F7 60%)" }}>
          <Phone screen={screen} running={running} onPrimary={primary}
            amount={amount} setAmount={setAmount} tenure={tenure} setTenure={setTenure}
            emi={emi} roi={roi} feePct={feePct} />
        </div>

        {/* inspector */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="px-4 py-2 flex items-center justify-between bg-white border-b border-[#E7E9EF] shrink-0">
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">System architecture · live trace</span>
            <div className="flex items-center gap-3 text-[10.5px] text-slate-400">
              <Legend color="#059669" label="ok" /><Legend color="#D97706" label="branch" /><Legend color="#DC2626" label="retry / decline" />
            </div>
          </div>

          <div className="flex-1 relative overflow-auto bg-[#FAFBFC]"
            style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgba(15,23,42,.05) 1px, transparent 0)", backgroundSize: "24px 24px" }}>
            <div className="relative mx-auto" style={{ width: 900, height: 660 }}>
              {[["CLIENT", 62], ["EDGE / AUTH", 200], ["CORE", 390], ["VENDORS", 610], ["DATA", 820]].map(([t, x]) => (
                <div key={t} className="absolute text-[10px] font-semibold tracking-widest text-slate-400" style={{ left: x, top: 16, transform: "translateX(-50%)" }}>{t}</div>
              ))}

              <svg width="900" height="660" className="absolute inset-0 pointer-events-none">
                {activeEdge && activeEdge.from !== activeEdge.to && (() => {
                  const a = N[activeEdge.from], b = N[activeEdge.to];
                  const mx = (a.cx + b.cx) / 2;
                  const d = `M ${a.cx} ${a.cy} C ${mx} ${a.cy}, ${mx} ${b.cy}, ${b.cx} ${b.cy}`;
                  const col = statusColor(activeEdge.status);
                  return (<g><path d={d} fill="none" stroke={col} strokeOpacity="0.2" strokeWidth="3.5" /><path d={d} fill="none" stroke={col} strokeWidth="2" className="flow-edge" /></g>);
                })()}
              </svg>

              {Object.entries(N).map(([id, n]) => {
                const active = activeNodes.includes(id);
                const col = active ? statusColor(activeEdge?.status || "ok") : KIND_COLOR[n.kind];
                return (
                  <div key={id} onMouseEnter={() => setHover(id)} onMouseLeave={() => setHover(null)}
                    className="absolute flex items-center gap-2 px-2.5 py-2 rounded-xl border bg-white transition-all duration-200 cursor-help"
                    style={{ left: n.cx, top: n.cy, transform: "translate(-50%,-50%)", minWidth: 122,
                      borderColor: active ? col : "#E7E9EF",
                      boxShadow: active ? `0 0 0 3px ${col}1f, 0 6px 16px ${col}26` : "0 1px 2px rgba(15,23,42,.05)" }}>
                    <n.Icon size={15} style={{ color: col }} className={active ? "softpulse" : ""} strokeWidth={2.1} />
                    <span className="text-[11px] font-medium whitespace-nowrap" style={{ color: active ? "#0F172A" : "#475569" }}>{n.label}</span>
                  </div>
                );
              })}

              {hover && (
                <div className="absolute z-20 pointer-events-none px-3 py-2 rounded-xl bg-white border border-[#E7E9EF] shadow-lg"
                  style={{ left: clamp(N[hover].cx, 100, 800), top: N[hover].cy + 24, transform: "translateX(-50%)", maxWidth: 214 }}>
                  <div className="text-[11px] font-semibold text-slate-900">{N[hover].label}</div>
                  <div className="text-[10.5px] text-slate-500 mt-0.5 leading-snug">{ROLE[hover]}</div>
                </div>
              )}
            </div>
          </div>

          <div className="px-4 py-3 bg-[#F5F6FF] border-t border-[#E7E9EF] flex items-start gap-2.5 shrink-0">
            <div className="w-5 h-5 rounded-full bg-[#4F46E5] flex items-center justify-center shrink-0 mt-0.5"><Info size={12} className="text-white" /></div>
            <p className="text-[12.5px] text-slate-700 leading-snug">{note}</p>
          </div>

          <div className="h-[208px] shrink-0 bg-white border-t border-[#E7E9EF] flex flex-col">
            <div className="px-4 py-2 flex items-center justify-between border-b border-[#EEF0F3]">
              <span className="text-[10.5px] font-semibold tracking-widest text-slate-400 uppercase">Event log</span>
              <span className="text-[10.5px] text-slate-400">{log.length} calls · click a row for payload</span>
            </div>
            <div ref={logRef} className="flex-1 overflow-auto px-2 py-1.5" style={{ fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace" }}>
              {log.length === 0 && <div className="text-slate-400 px-2 py-2 text-[11.5px]">awaiting first action…</div>}
              {log.map((r) => <LogRow key={r.rowId} r={r} />)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Legend({ color, label }) {
  return <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: color }} />{label}</span>;
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#E7E9EF]">
      <Icon size={14} className="text-slate-400" />
      <div className="leading-none">
        <div className="text-[13px] font-semibold text-slate-900">{value}</div>
        <div className="text-[9px] text-slate-400 mt-0.5">{label}</div>
      </div>
    </div>
  );
}

function LogRow({ r }) {
  const [open, setOpen] = useState(false);
  const c = statusColor(r.status);
  return (
    <div className="rounded-md">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center gap-2 text-left hover:bg-slate-50 rounded-md px-2 py-1 text-[11.5px]">
        <span className="text-slate-400 shrink-0 w-9">{r.t}</span>
        <span className="text-[#4F46E5] font-semibold shrink-0 w-[46px]">{r.method}</span>
        <span className="text-slate-700 truncate">{r.endpoint}</span>
        <span className="text-slate-400 shrink-0 hidden sm:inline">→ {N[r.to]?.label}</span>
        {isAsync(r) && <span className="shrink-0 px-1.5 py-px rounded text-[9px] font-semibold text-[#4338CA] bg-[#EEF0FE]">async</span>}
        <span className="ml-auto shrink-0 text-slate-400">{r.latency}ms</span>
        {r.phase === "inflight"
          ? (isAsync(r)
              ? <span className="shrink-0 text-[10px] text-[#4338CA] softpulse">awaiting callback…</span>
              : <span className="shrink-0 w-2 h-2 rounded-full bg-[#059669] animate-pulse" />)
          : <span className="shrink-0 px-1.5 py-px rounded text-[10px] font-medium" style={{ color: c, background: c + "14" }}>{r.res}</span>}
      </button>
      {open && (
        <div className="mx-2 my-1 grid grid-cols-2 gap-2 text-[10.5px]">
          <pre className="bg-[#F5F6F9] rounded-lg p-2 overflow-auto text-slate-600 whitespace-pre-wrap border border-[#EEF0F3]">req {JSON.stringify(r.reqJson, null, 1)}</pre>
          <pre className="bg-[#F5F6F9] rounded-lg p-2 overflow-auto text-slate-600 whitespace-pre-wrap border border-[#EEF0F3]">res {JSON.stringify(r.resJson, null, 1)}</pre>
        </div>
      )}
    </div>
  );
}

/* ---------------- phone ---------------- */
function Phone(props) {
  const { screen, running, onPrimary } = props;
  return (
    <div className="w-[386px] h-[788px] rounded-[48px] bg-[#0C0D12] p-[11px]" style={{ boxShadow: "0 40px 90px -30px rgba(15,23,42,.5), 0 8px 24px -8px rgba(15,23,42,.25)" }}>
      <div className="w-full h-full rounded-[38px] bg-white overflow-hidden flex flex-col relative">
        <div className="h-12 flex items-center justify-between px-7 pt-3 text-[14px] font-semibold text-slate-900 shrink-0">
          <span>9:41</span>
          <div className="absolute left-1/2 -translate-x-1/2 top-3 w-[92px] h-[26px] bg-[#0C0D12] rounded-full" />
          <div className="flex items-center gap-1.5"><Signal size={15} /><Wifi size={15} /><BatteryFull size={18} /></div>
        </div>
        <div className="flex-1 overflow-auto">
          <ScreenBody {...props} />
        </div>
        {screen.id !== "success" && (
          <div className="px-5 pb-6 pt-2 shrink-0">
            <button onClick={onPrimary} disabled={running || screen.auto}
              className="w-full py-4 rounded-2xl font-semibold text-white text-[15px] flex items-center justify-center gap-2 transition-all disabled:opacity-60 shadow-[0_8px_20px_-6px_rgba(79,70,229,.6)]"
              style={{ background: "#4F46E5" }}>
              {running ? <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Working…</>
                : <>{screen.cta} <ArrowRight size={17} /></>}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const Brand = () => (
  <div className="flex items-center gap-2">
    <div className="w-8 h-8 rounded-[10px] flex items-center justify-center shadow-sm" style={{ background: "#4F46E5" }}>
      <IndianRupee size={17} className="text-white" strokeWidth={2.4} />
    </div>
    <span className="font-bold text-[17px] text-slate-900 tracking-tight">Numo</span>
  </div>
);

function Field({ label, value, sub }) {
  return (
    <div className="mb-3.5">
      <div className="text-[11px] font-medium text-slate-500 mb-1.5">{label}</div>
      <div className="px-4 py-3.5 rounded-xl bg-[#F7F8FA] border border-[#EAECF2] text-[14.5px] text-slate-900 font-medium">{value}</div>
      {sub && <div className="text-[10.5px] text-slate-400 mt-1">{sub}</div>}
    </div>
  );
}

function Row({ k, v, big, accent }) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <span className="text-[12.5px] text-slate-500">{k}</span>
      <span className={`font-semibold ${big ? "text-[17px]" : "text-[13.5px]"}`} style={{ color: accent ? "#4F46E5" : "#0F172A" }}>{v}</span>
    </div>
  );
}

function ScreenBody(props) {
  const { screen, amount, setAmount, tenure, setTenure, emi, roi, feePct } = props;
  const s = screen.id;

  if (s === "landing") return (
    <div className="px-7 pt-6 flex flex-col h-full">
      <Brand />
      <div className="mt-14">
        <div className="text-[13px] font-medium text-[#4F46E5]">Personal loan for first-timers</div>
        <h1 className="mt-2 text-[30px] font-bold text-slate-900 leading-[1.15]">Money in your account, in minutes.</h1>
      </div>
      <div className="mt-6 rounded-3xl p-6 text-white relative overflow-hidden" style={{ background: "linear-gradient(135deg,#4F46E5,#7C6FFF)" }}>
        <div className="text-[13px] opacity-90">Borrow up to</div>
        <div className="text-[40px] font-extrabold leading-none mt-1">₹5,00,000</div>
        <div className="text-[12px] opacity-90 mt-2">Fully digital · no branch visit</div>
      </div>
      <div className="mt-7 space-y-3.5">
        {["Instant eligibility, even with no credit history", "No paperwork, verified through your bank", "Money straight to your account"].map((t) => (
          <div key={t} className="flex items-center gap-3 text-[13.5px] text-slate-700">
            <span className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ background: "#EEF0FE" }}><Check size={13} style={{ color: "#4F46E5" }} strokeWidth={3} /></span>{t}
          </div>
        ))}
      </div>
    </div>
  );

  if (s === "mobile") return (
    <div className="px-7 pt-7">
      <Brand />
      <h2 className="mt-9 text-[23px] font-bold text-slate-900">Enter your mobile</h2>
      <p className="text-[13.5px] text-slate-500 mt-1.5 mb-7">We will text you a one-time password.</p>
      <div className="flex items-center gap-2.5 px-4 py-4 rounded-2xl bg-white border-2 border-[#4F46E5]">
        <span className="text-slate-400 font-semibold">+91</span>
        <span className="text-[18px] font-semibold text-slate-900 tracking-wide">98765 43210</span>
      </div>
      <p className="mt-4 text-[11.5px] text-slate-400 leading-relaxed">By continuing you agree to our terms and to a credit and bank-data check.</p>
    </div>
  );

  if (s === "otp") return (
    <div className="px-7 pt-7">
      <Brand />
      <h2 className="mt-9 text-[23px] font-bold text-slate-900">Verify mobile</h2>
      <p className="text-[13.5px] text-slate-500 mt-1.5 mb-7">Code sent to 98765 43210</p>
      <div className="flex gap-2.5 justify-between">
        {["4","2","8","1","6","3"].map((d, i) => (
          <div key={i} className="w-12 h-14 rounded-2xl bg-white border-2 border-[#4F46E5] flex items-center justify-center text-[22px] font-bold text-slate-900">{d}</div>
        ))}
      </div>
      <p className="mt-5 text-[12.5px] text-slate-400">Auto-read from Messages · resend in 0:24</p>
      <div className="mt-7 flex items-start gap-2.5 px-4 py-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A]">
        <ShieldIcon size={16} className="text-[#B45309] mt-0.5 shrink-0" />
        <span className="text-[11.5px] text-[#92400E] leading-snug">We will never ask you to share this OTP with anyone.</span>
      </div>
    </div>
  );

  if (s === "details") return (
    <div className="px-7 pt-6">
      <Brand />
      <h2 className="mt-6 text-[22px] font-bold text-slate-900">A few details</h2>
      <p className="text-[12.5px] text-slate-500 mt-1 mb-5">Name and date of birth fill in from your PAN.</p>
      <Field label="PAN" value="ABCDE1234F" />
      <Field label="Full name" value="Ravi Sharma" sub="verified from PAN" />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Employment" value="Salaried" />
        <Field label="Monthly income" value="₹35,000" />
      </div>
      <Field label="Loan purpose" value="Medical expense" />
      <label className="flex items-start gap-3 mt-1">
        <span className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5" style={{ background: "#4F46E5" }}><Check size={13} className="text-white" strokeWidth={3} /></span>
        <span className="text-[11.5px] text-slate-600 leading-snug">I allow Numo to run a credit check and to fetch my bank statements through the Account Aggregator to assess this loan.</span>
      </label>
    </div>
  );

  if (s === "eligibility") return (
    <Loader title="Checking your eligibility" steps={["Verifying your profile", "Checking credit history", "Reviewing bank activity", "Building your offer"]} />
  );

  if (s === "offer") return (
    <div className="px-7 pt-6">
      <Brand />
      <div className="mt-5 rounded-3xl p-6 text-white relative overflow-hidden" style={{ background: "linear-gradient(135deg,#4F46E5,#7C6FFF)" }}>
        <div className="text-[12.5px] opacity-90">You are approved for up to</div>
        <div className="text-[34px] font-extrabold leading-tight mt-1">₹3,00,000</div>
        <div className="flex items-center gap-2 mt-3">
          <span className="px-2.5 py-1 rounded-full bg-white/20 text-[11px] font-medium">Approval: High</span>
          <span className="px-2.5 py-1 rounded-full bg-white/20 text-[11px] font-medium">Disbursal: instant</span>
        </div>
      </div>
      <div className="mt-6">
        <div className="flex justify-between text-[12.5px] mb-2"><span className="text-slate-500">Loan amount</span><span className="font-bold text-slate-900">{inr(amount)}</span></div>
        <input type="range" min={50000} max={300000} step={10000} value={amount} onChange={(e) => setAmount(+e.target.value)} className="w-full" />
      </div>
      <div className="mt-5">
        <div className="flex justify-between text-[12.5px] mb-2"><span className="text-slate-500">Tenure</span><span className="font-bold text-slate-900">{tenure} months</span></div>
        <input type="range" min={6} max={48} step={6} value={tenure} onChange={(e) => setTenure(+e.target.value)} className="w-full" />
      </div>
      <div className="mt-6 rounded-2xl bg-white border border-[#EAECF2] divide-y divide-[#F1F2F6]">
        <Row k="Monthly EMI" v={inr(emi)} big accent />
        <Row k="Interest rate" v={roi + "% p.a."} />
        <Row k="Processing fee" v={feePct + "% + GST"} />
      </div>
      <button className="mt-4 w-full text-[12.5px] font-semibold text-[#4F46E5]">View Key Fact Statement (KFS)</button>
    </div>
  );

  if (s === "kyc_start") return (
    <div className="px-7 pt-7">
      <Brand />
      <div className="mt-9 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: "#EEF0FE" }}><Fingerprint size={30} style={{ color: "#4F46E5" }} /></div>
        <h2 className="mt-4 text-[22px] font-bold text-slate-900">Verify your identity</h2>
        <p className="text-[13px] text-slate-500 mt-2 px-2 leading-relaxed">We check if your KYC already exists. If not, it takes about a minute with Aadhaar.</p>
      </div>
      <div className="mt-8 space-y-2.5">
        {["Aadhaar OTP verification", "Quick selfie", "Bank account for disbursal"].map((t, i) => (
          <div key={t} className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white border border-[#EAECF2] text-[13.5px] text-slate-700">
            <span className="w-6 h-6 rounded-full bg-[#EEF0FE] flex items-center justify-center text-[12px] font-bold text-[#4F46E5]">{i + 1}</span>{t}
          </div>
        ))}
      </div>
    </div>
  );

  if (s === "aadhaar") return (
    <div className="px-7 pt-7">
      <Brand />
      <h2 className="mt-9 text-[22px] font-bold text-slate-900">Aadhaar verification</h2>
      <p className="text-[13px] text-slate-500 mt-1.5 mb-6">Enter your Aadhaar. UIDAI sends the OTP.</p>
      <Field label="Aadhaar number" value="XXXX XXXX 1234" />
      <div className="flex gap-2 justify-between mt-1">
        {["7","3","9","0","5","1"].map((d, i) => (
          <div key={i} className="w-12 h-14 rounded-2xl bg-white border-2 border-[#4F46E5] flex items-center justify-center text-[20px] font-bold text-slate-900">{d}</div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-2.5 text-[12px] text-slate-500"><ShieldIcon size={16} style={{ color: "#4F46E5" }} /> Verified with UIDAI. We never store your Aadhaar number.</div>
    </div>
  );

  if (s === "liveness") return (
    <div className="px-7 pt-7 flex flex-col items-center">
      <Brand />
      <h2 className="mt-9 text-[22px] font-bold text-slate-900 self-start">Take a selfie</h2>
      <p className="text-[13px] text-slate-500 mt-1.5 mb-8 self-start">Center your face in the circle.</p>
      <div className="w-56 h-56 rounded-full flex items-center justify-center" style={{ background: "#EEF0FE", border: "4px dashed #4F46E5" }}>
        <ScanFace size={78} className="text-[#B7BEE8]" />
      </div>
      <p className="mt-7 text-[12.5px] text-slate-500 text-center leading-relaxed">We match this against your Aadhaar photo to confirm it is really you.</p>
    </div>
  );

  if (s === "bank") return (
    <div className="px-7 pt-7">
      <Brand />
      <h2 className="mt-9 text-[22px] font-bold text-slate-900">Bank account</h2>
      <p className="text-[13px] text-slate-500 mt-1.5 mb-6">Where should we send the money?</p>
      <Field label="Account number" value="5021 4433 9087" />
      <Field label="IFSC" value="HDFC0000123" />
      <div className="mt-1 px-4 py-3.5 rounded-2xl bg-[#F7F8FA] border border-[#EAECF2] text-[11.5px] text-slate-500 leading-snug">
        We send ₹1 to confirm the account name matches, before disbursal.
      </div>
    </div>
  );

  if (s === "kfs") return (
    <div className="px-7 pt-6">
      <Brand />
      <h2 className="mt-6 text-[22px] font-bold text-slate-900">Key Fact Statement</h2>
      <p className="text-[12px] text-slate-500 mt-1 mb-4">Required by RBI. This is your all-in cost.</p>
      <div className="rounded-2xl bg-white border border-[#EAECF2] divide-y divide-[#F1F2F6]">
        <Row k="Loan amount" v={inr(amount)} />
        <Row k="Tenure" v={tenure + " months"} />
        <Row k="Interest rate" v={roi + "% p.a."} />
        <Row k="Processing fee" v={feePct + "% + GST"} />
        <Row k="APR (all-in)" v="21.3% p.a." big accent />
        <Row k="Monthly EMI" v={inr(emi)} />
      </div>
      <div className="mt-4 flex items-start gap-2.5 px-4 py-3.5 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0]">
        <Check size={15} className="text-[#15803D] mt-0.5 shrink-0" strokeWidth={3} />
        <span className="text-[11.5px] text-[#166534] leading-snug">You can cancel within the cooling-off period and repay only the principal plus proportionate interest.</span>
      </div>
    </div>
  );

  if (s === "esign") return (
    <div className="px-7 pt-7">
      <Brand />
      <h2 className="mt-9 text-[22px] font-bold text-slate-900">Sign your agreement</h2>
      <p className="text-[13px] text-slate-500 mt-1.5 mb-6">Legally valid Aadhaar eSign. One OTP, no printing.</p>
      <div className="rounded-2xl bg-white border border-[#EAECF2] p-4 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-[#EEF0FE] flex items-center justify-center"><FileSignature size={22} style={{ color: "#4F46E5" }} /></div>
        <div><div className="text-[13.5px] font-semibold text-slate-900">Loan agreement.pdf</div><div className="text-[11px] text-slate-400">12 pages · sanctioned {inr(amount)}</div></div>
      </div>
      <div className="mt-4 flex items-center gap-2.5 text-[12px] text-slate-500"><Lock size={15} style={{ color: "#4F46E5" }} /> The signed copy is stored and hashed for your records.</div>
    </div>
  );

  if (s === "mandate") return (
    <div className="px-7 pt-7">
      <Brand />
      <h2 className="mt-9 text-[22px] font-bold text-slate-900">Set up auto-pay</h2>
      <p className="text-[13px] text-slate-500 mt-1.5 mb-6">EMIs are collected automatically each month.</p>
      <div className="rounded-2xl border-2 p-4 flex items-center justify-between" style={{ borderColor: "#4F46E5", background: "#F5F6FF" }}>
        <div><div className="text-[13.5px] font-semibold text-slate-900">UPI Autopay</div><div className="text-[11px] text-slate-500 mt-0.5">Instant setup, higher success rate</div></div>
        <span className="text-[10px] px-2 py-1 rounded-full bg-[#4F46E5] text-white font-semibold">Recommended</span>
      </div>
      <div className="mt-3 rounded-2xl border border-[#EAECF2] p-4">
        <div className="text-[13.5px] font-medium text-slate-700">e-NACH (bank mandate)</div>
        <div className="text-[11px] text-slate-400 mt-0.5">Fallback if UPI Autopay is unavailable</div>
      </div>
      <div className="mt-5 rounded-2xl bg-white border border-[#EAECF2]"><Row k="Monthly EMI" v={inr(emi)} big accent /></div>
    </div>
  );

  if (s === "disbursing") return (
    <Loader title="Disbursing your loan" steps={["Creating your loan account", "Transferring to your bank", "Confirming the transfer"]} />
  );

  if (s === "success") return (
    <div className="px-7 pt-8 flex flex-col items-center text-center h-full">
      <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: "#059669" }}>
        <Check size={44} className="text-white" strokeWidth={3} />
      </div>
      <h2 className="mt-6 text-[25px] font-bold text-slate-900">{inr(amount)} on the way</h2>
      <p className="text-[13px] text-slate-500 mt-1.5">Ref UTR3391204 · usually credited within minutes</p>
      <div className="mt-7 w-full rounded-2xl bg-white border border-[#EAECF2] divide-y divide-[#F1F2F6]">
        <Row k="Loan account" v="LN000241" />
        <Row k="Monthly EMI" v={inr(emi)} />
        <Row k="First EMI" v="in 30 days" />
      </div>
      <div className="mt-4 w-full flex items-start gap-2.5 px-4 py-3.5 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] text-left">
        <Check size={15} className="text-[#15803D] mt-0.5 shrink-0" strokeWidth={3} />
        <span className="text-[11.5px] text-[#166534] leading-snug">Cooling-off period is active. Cancel within it and repay only principal plus proportionate interest, with no penalty.</span>
      </div>
    </div>
  );

  return null;
}

function Loader({ title, steps }) {
  const [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN((x) => Math.min(x + 1, steps.length)), 850); return () => clearInterval(t); }, []); // eslint-disable-line
  return (
    <div className="px-7 pt-8 flex flex-col items-center h-full">
      <Brand />
      <div className="mt-16 w-16 h-16 rounded-full border-4 border-[#EAECF2] border-t-[#4F46E5] animate-spin" />
      <h2 className="mt-8 text-[21px] font-bold text-slate-900">{title}</h2>
      <p className="text-[12.5px] text-slate-400 mt-1.5">This takes a few seconds</p>
      <div className="mt-9 w-full space-y-3">
        {steps.map((st, i) => (
          <div key={st} className="flex items-center gap-3 text-[13.5px]">
            {i < n ? <span className="w-5 h-5 rounded-full bg-[#059669] flex items-center justify-center shrink-0"><Check size={12} className="text-white" strokeWidth={3} /></span>
              : i === n ? <span className="w-5 h-5 rounded-full border-2 border-[#4F46E5] border-t-transparent animate-spin shrink-0" />
              : <span className="w-5 h-5 rounded-full border-2 border-[#EAECF2] shrink-0" />}
            <span className={i <= n ? "text-slate-700 font-medium" : "text-slate-400"}>{st}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
