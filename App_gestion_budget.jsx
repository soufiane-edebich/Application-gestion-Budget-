import React, { useState, useMemo } from "react";
import {
  Wallet, Home, PiggyBank, Car, FileDown, Plus, Trash2,
  TrendingUp, Gauge, Settings2, Fuel, ShieldCheck, Wrench,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, PieChart, Pie, Cell,
} from "recharts";
import * as XLSX from "xlsx";

const fmt = (n) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(
    isFinite(n) ? n : 0
  );
const fmt2 = (n) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(
    isFinite(n) ? n : 0
  );

const uid = () => Math.random().toString(36).slice(2, 9);

const PIE_COLORS = ["#2F6FED", "#22D3B4", "#F5A623", "#F2555A", "#9B7BFF", "#4FD1FF", "#6B7A99", "#E0A96D"];

function EditableRow({ row, onChange, onRemove, removable }) {
  return (
    <div className="row">
      <input
        className="row-label"
        value={row.label}
        onChange={(e) => onChange({ ...row, label: e.target.value })}
        disabled={!removable}
      />
      <div className="input-wrap">
        <span className="input-tag">€</span>
        <input
          type="number"
          step="0.01"
          value={row.montant}
          onChange={(e) => onChange({ ...row, montant: parseFloat(e.target.value) || 0 })}
        />
      </div>
      {removable && (
        <button className="icon-btn danger" onClick={onRemove} aria-label="Supprimer">
          <Trash2 size={15} />
        </button>
      )}
    </div>
  );
}

function EditableTable({ title, icon, rows, setRows, addLabel }) {
  const update = (idx, next) => {
    const copy = [...rows];
    copy[idx] = next;
    setRows(copy);
  };
  const remove = (idx) => setRows(rows.filter((_, i) => i !== idx));
  const add = () => setRows([...rows, { id: uid(), label: "Nouveau poste", montant: 0, custom: true }]);
  const total = rows.reduce((s, r) => s + (r.montant || 0), 0);

  return (
    <div className="card">
      <div className="card-head">
        <div className="card-title">
          {icon}
          <span>{title}</span>
        </div>
        <button className="btn ghost" onClick={add}>
          <Plus size={14} /> {addLabel}
        </button>
      </div>
      <div className="table-header">
        <span></span>
        <span className="th-right">Montant / mois</span>
        <span></span>
      </div>
      {rows.map((r, i) => (
        <EditableRow key={r.id} row={r} onChange={(next) => update(i, next)} onRemove={() => remove(i)} removable={!!r.custom} />
      ))}
      <div className="table-total">
        <span>Total</span>
        <span className="mono">{fmt2(total)}</span>
        <span></span>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="stat-card" style={{ "--accent": accent || "var(--accent)" }}>
      <div className="stat-label">{label}</div>
      <div className="stat-value mono">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

function ProgressRing({ percent, label, sub }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="ring-wrap">
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--border)" strokeWidth="12" />
        <circle
          cx="70" cy="70" r={r} fill="none" stroke="url(#ringGrad)" strokeWidth="12" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (clamped / 100) * c} transform="rotate(-90 70 70)"
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2F6FED" />
            <stop offset="100%" stopColor="#22D3B4" />
          </linearGradient>
        </defs>
        <text x="70" y="66" textAnchor="middle" className="ring-percent">{Math.round(clamped)}%</text>
        <text x="70" y="86" textAnchor="middle" className="ring-caption">atteint</text>
      </svg>
      <div className="ring-label">{label}</div>
      {sub && <div className="ring-sub">{sub}</div>}
    </div>
  );
}

export default function BudgetApp() {
  const [tab, setTab] = useState("revenus");

  const [brut, setBrut] = useState(1456.28);
  const [smic, setSmic] = useState(1867.02);
  const [tauxCot, setTauxCot] = useState(21);
  const [mutuelle, setMutuelle] = useState(45.02);
  const [peePct, setPeePct] = useState(6);
  const [peeEntreprisePct, setPeeEntreprisePct] = useState(50);
  const [dureeContrat, setDureeContrat] = useState(24);

  const [expenses, setExpenses] = useState([
    { id: uid(), label: "Loyer", montant: 600 },
    { id: uid(), label: "Électricité + Gaz", montant: 100 },
    { id: uid(), label: "Internet + Mobile", montant: 16 },
    { id: uid(), label: "Sport", montant: 30 },
    { id: uid(), label: "Netflix", montant: 15 },
    { id: uid(), label: "Courses", montant: 150 },
    { id: uid(), label: "Restaurant d'entreprise", montant: 150 },
    { id: uid(), label: "Sorties", montant: 100 },
    { id: uid(), label: "Envoi famille", montant: 100 },
    { id: uid(), label: "Assurance habitation", montant: 1.42 },
  ]);

  const [aides, setAides] = useState([
    { id: uid(), label: "APL / ALS", montant: 204 },
    { id: uid(), label: "Mobili-Jeune", montant: 100 },
    { id: uid(), label: "Prime d'activité", montant: 150 },
  ]);

  const [epargne, setEpargne] = useState([
    { id: uid(), label: "Voiture", montant: 250 },
    { id: uid(), label: "Voyages", montant: 120 },
    { id: uid(), label: "Urgences", montant: 240 },
  ]);

  // Car module
  const [carObjectif, setCarObjectif] = useState(3000);
  const [carDelai, setCarDelai] = useState(10);
  const [carAssurance, setCarAssurance] = useState(45);
  const [carEssence, setCarEssence] = useState(80);
  const [carEntretienAn, setCarEntretienAn] = useState(300);
  const [carStationnement, setCarStationnement] = useState(20);
  const [carCTDeuxAns, setCarCTDeuxAns] = useState(80);
  const [moisActuel, setMoisActuel] = useState(6);

  const c = useMemo(() => {
    const seuil = smic * 0.5;
    const excedent = Math.max(0, brut - seuil);
    const cotisations = excedent * (tauxCot / 100);
    const netSocial = brut - cotisations;
    const peePart = brut * (peePct / 100);
    const abondement = peePart * (peeEntreprisePct / 100);
    const netDispo = netSocial - mutuelle - peePart;
    return { seuil, cotisations, netSocial, peePart, abondement, netDispo };
  }, [brut, smic, tauxCot, mutuelle, peePct, peeEntreprisePct]);

  const primeSuggestion = (netSocial) => {
    if (netSocial < 1117.26) return 0;
    const forfaitaire = 638.28;
    let bonif = 0;
    if (netSocial > 709.18) {
      bonif = Math.min(240.63, ((netSocial - 709.18) / (1658.76 - 709.18)) * 240.63);
    }
    const forfaitLogement = 77;
    return Math.max(0, forfaitaire + 0.5985 * netSocial + bonif - netSocial - forfaitLogement);
  };

  const total = (rows) => rows.reduce((s, r) => s + (r.montant || 0), 0);
  const totalDep = total(expenses);
  const totalAides = total(aides);
  const totalEpargne = total(epargne);

  const disponible = c.netDispo + totalAides - totalDep;
  const nonAlloue = disponible - totalEpargne;

  const findRow = (rows, needle) => rows.find((r) => r.label.toLowerCase().includes(needle)) || { montant: 0 };
  const voitureRow = findRow(epargne, "voiture");
  const voyagesRow = findRow(epargne, "voyage");
  const urgencesRow = findRow(epargne, "urgence");
  const loyerRow = findRow(expenses, "loyer");

  const peeTotalDuree = (c.peePart + c.abondement) * dureeContrat;
  const urgencesTotalDuree = urgencesRow.montant * dureeContrat;
  const voyagesTotalDuree = voyagesRow.montant * dureeContrat;
  const voitureEpargneTotalDuree = voitureRow.montant * dureeContrat;
  const gainsFinAlternance = peeTotalDuree + urgencesTotalDuree;

  const coutMensuelVoiture = carAssurance + carEssence + carEntretienAn / 12 + carStationnement + carCTDeuxAns / 24;

  const cumulActuel = voitureRow.montant * moisActuel;
  const progressPct = carObjectif > 0 ? (cumulActuel / carObjectif) * 100 : 0;
  const epargneRequiseParMois = carDelai > 0 ? carObjectif / carDelai : 0;

  const revenuTotalDispo = c.netDispo + totalAides;
  const loyerRatio = revenuTotalDispo > 0 ? (loyerRow.montant / revenuTotalDispo) * 100 : 0;

  const barData = [
    { name: "Net disponible", val: Math.round(c.netDispo) },
    { name: "Aides", val: Math.round(totalAides) },
    { name: "Dépenses", val: Math.round(totalDep) },
    { name: "Épargne", val: Math.round(totalEpargne) },
  ];

  const pieData = expenses.filter((e) => e.montant > 0).map((e) => ({ name: e.label, value: e.montant }));

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();

    const gestionAOA = [
      ["Gestion Budget Alternance", "Montant / mois"],
      [],
      ["Salaire Brut", brut],
      ["Cotisations sociales", c.cotisations],
      ["Net social", c.netSocial],
      ["Mutuelle", mutuelle],
      [`PEE (${peePct}%)`, c.peePart],
      ["Abondement entreprise", c.abondement],
      ["Reste Net disponible", c.netDispo],
      [],
      ["Dépenses fixes"],
      ...expenses.map((e) => [e.label, e.montant]),
      ["Total dépenses", totalDep],
      [],
      ["Aides"],
      ...aides.map((a) => [a.label, a.montant]),
      ["Total aides", totalAides],
      [],
      ["Disponible (Net + Aides - Dépenses)", disponible],
      [],
      ["Épargnes"],
      ...epargne.map((e) => [e.label, e.montant]),
      ["Non alloué / marge", nonAlloue],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(gestionAOA), "Gestion");

    const recapAOA = [
      ["Récapitulatif", "Par mois", "Par an", `Sur ${dureeContrat} mois`],
      ["Salaire Brut", brut, brut * 12, brut * dureeContrat],
      ["Net disponible", c.netDispo, c.netDispo * 12, c.netDispo * dureeContrat],
      ["Total dépenses", totalDep, totalDep * 12, totalDep * dureeContrat],
      ["Total aides", totalAides, totalAides * 12, totalAides * dureeContrat],
      ["Total épargne", totalEpargne, totalEpargne * 12, totalEpargne * dureeContrat],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(recapAOA), "Recap");

    const gainsAOA = [
      ["Gains en fin de contrat", `Sur ${dureeContrat} mois`],
      ["PEE personnel", c.peePart * dureeContrat],
      ["Abondement entreprise", c.abondement * dureeContrat],
      ["Total PEE", peeTotalDuree],
      [],
      ["Épargne Voyages (consommée)", voyagesTotalDuree],
      ["Épargne Voiture (convertie en achat)", voitureEpargneTotalDuree],
      ["Épargne Urgences (conservée)", urgencesTotalDuree],
      [],
      ["TOTAL GAINS RECUPERABLES (PEE + Urgences)", gainsFinAlternance],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(gainsAOA), "Gains_fin_contrat");

    const voitureAOA = [
      ["Module Voiture"],
      ["Objectif prix", carObjectif],
      ["Délai (mois)", carDelai],
      ["Épargne mensuelle requise", epargneRequiseParMois],
      ["Épargne mensuelle prévue", voitureRow.montant],
      [],
      ["Coûts mensuels après achat"],
      ["Assurance", carAssurance],
      ["Essence", carEssence],
      ["Entretien (par mois)", carEntretienAn / 12],
      ["Stationnement", carStationnement],
      ["Contrôle technique (par mois)", carCTDeuxAns / 24],
      ["Total coût mensuel voiture", coutMensuelVoiture],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(voitureAOA), "Voiture");

    try {
      XLSX.writeFile(wb, "Budget_Alternance.xlsx");
    } catch (err) {
      const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
      const blob = new Blob([wbout], { type: "application/octet-stream" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Budget_Alternance.xlsx";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const tabs = [
    { id: "revenus", label: "Revenus", icon: <Wallet size={16} /> },
    { id: "depenses", label: "Dépenses", icon: <Home size={16} /> },
    { id: "aides", label: "Aides", icon: <TrendingUp size={16} /> },
    { id: "epargne", label: "Épargne", icon: <PiggyBank size={16} /> },
    { id: "voiture", label: "Voiture", icon: <Car size={16} /> },
    { id: "recap", label: "Récap & Export", icon: <Gauge size={16} /> },
  ];

  return (
    <div className="budget-app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600&display=swap');

        .budget-app {
          --bg: #0A0F1C; --surface: #10182B; --surface-2: #182238; --border: #263252;
          --text: #E7ECF5; --text-muted: #8B98B8; --accent: #2F6FED; --accent-soft: rgba(47,111,237,0.16);
          --teal: #22D3B4; --amber: #F5A623; --red: #F2555A;
          font-family: 'Inter', sans-serif;
          background: radial-gradient(1200px 600px at 100% -10%, #101c33 0%, var(--bg) 55%);
          color: var(--text); border-radius: 16px; padding: 28px; min-height: 100%;
        }
        .budget-app * { box-sizing: border-box; }
        .mono { font-family: 'IBM Plex Mono', monospace; font-variant-numeric: tabular-nums; }

        .header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 22px; flex-wrap: wrap; gap: 14px; }
        .header h1 { font-family: 'Space Grotesk', sans-serif; font-size: 26px; font-weight: 700; margin: 0; letter-spacing: -0.02em; }
        .header .eyebrow { text-transform: uppercase; letter-spacing: 0.14em; font-size: 11px; color: var(--teal); font-weight: 600; margin-bottom: 4px; }
        .btn { display: inline-flex; align-items: center; gap: 6px; background: var(--accent); color: white; border: none; border-radius: 10px; padding: 10px 16px; font-weight: 600; font-size: 13px; cursor: pointer; transition: transform .15s ease, box-shadow .15s ease; }
        .btn:hover { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(47,111,237,0.35); }
        .btn.ghost { background: var(--surface-2); color: var(--text); border: 1px solid var(--border); padding: 7px 12px; font-size: 12px; }
        .btn.ghost:hover { box-shadow: none; border-color: var(--accent); }

        .tabs { display: flex; gap: 6px; margin-bottom: 22px; flex-wrap: wrap; background: var(--surface); padding: 6px; border-radius: 12px; border: 1px solid var(--border); }
        .tab-btn { display: flex; align-items: center; gap: 7px; padding: 9px 14px; border-radius: 8px; border: none; background: transparent; color: var(--text-muted); font-weight: 600; font-size: 13px; cursor: pointer; transition: all .15s ease; }
        .tab-btn.active { background: var(--accent-soft); color: var(--accent); }
        .tab-btn:hover:not(.active) { color: var(--text); }

        .grid { display: grid; gap: 16px; }
        .grid-2 { grid-template-columns: 1fr 1fr; }
        .grid-3 { grid-template-columns: repeat(3, 1fr); }
        .grid-4 { grid-template-columns: repeat(4, 1fr); }
        @media (max-width: 860px) { .grid-2, .grid-3, .grid-4 { grid-template-columns: 1fr; } }

        .card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 18px 20px; margin-bottom: 16px; }
        .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
        .card-title { display: flex; align-items: center; gap: 8px; font-family: 'Space Grotesk', sans-serif; font-weight: 600; font-size: 15px; color: var(--text); }
        .card-title svg { color: var(--accent); }

        .field-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px dashed var(--border); }
        .field-row:last-child { border-bottom: none; }
        .field-row label { font-size: 13px; color: var(--text-muted); flex: 1; }
        .field-row .input-wrap { width: 140px; }

        .input-wrap { position: relative; display: flex; align-items: center; }
        .input-tag { position: absolute; left: 10px; font-size: 10px; color: var(--text-muted); font-weight: 700; letter-spacing: 0.04em; pointer-events: none; }
        input[type=number], input[type=text] { width: 100%; background: var(--surface-2); border: 1px solid var(--border); color: var(--text); border-radius: 8px; padding: 9px 10px 9px 30px; font-family: 'IBM Plex Mono', monospace; font-size: 13px; outline: none; transition: border-color .15s ease; }
        input:focus { border-color: var(--accent); }
        input:disabled { opacity: 0.55; padding-left: 10px; }

        .table-header, .table-total, .row { display: grid; grid-template-columns: 2fr 1fr 30px; gap: 10px; align-items: center; }
        .table-header { color: var(--text-muted); font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; padding-bottom: 8px; }
        .th-right { text-align: right; padding-right: 44px; }
        .row { padding: 6px 0; }
        .row-label { background: transparent; border: none; color: var(--text); font-family: 'Inter', sans-serif; font-size: 13px; padding: 6px 4px; }
        .row-label:disabled { opacity: 0.85; }
        .table-total { margin-top: 8px; padding-top: 10px; border-top: 1px solid var(--border); font-weight: 700; font-size: 13px; }
        .table-total span:nth-child(2) { text-align: right; padding-right: 44px; color: var(--teal); }

        .icon-btn { background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 4px; border-radius: 6px; display: flex; align-items: center; justify-content: center; }
        .icon-btn.danger:hover { color: var(--red); background: rgba(242,85,90,0.1); }

        .stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 16px 18px; position: relative; overflow: hidden; }
        .stat-card::before { content: ''; position: absolute; top: 0; left: 0; width: 3px; height: 100%; background: var(--accent); }
        .stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-muted); margin-bottom: 8px; }
        .stat-value { font-size: 22px; font-weight: 600; color: var(--text); }
        .stat-sub { font-size: 12px; color: var(--text-muted); margin-top: 4px; }

        .section-title { font-family: 'Space Grotesk', sans-serif; font-weight: 600; font-size: 16px; margin: 4px 0 14px; display: flex; align-items: center; gap: 8px; }
        .section-title svg { color: var(--teal); }

        .hint { font-size: 12px; color: var(--text-muted); margin-top: 6px; }
        .hint.warn { color: var(--amber); }
        .badge { display: inline-block; padding: 2px 8px; border-radius: 100px; font-size: 11px; font-weight: 700; background: var(--accent-soft); color: var(--accent); }
        .badge.warn { background: rgba(245,166,35,0.15); color: var(--amber); }
        .badge.ok { background: rgba(34,211,180,0.15); color: var(--teal); }

        .ring-wrap { display: flex; flex-direction: column; align-items: center; }
        .ring-percent { fill: var(--text); font-family: 'Space Grotesk', sans-serif; font-size: 24px; font-weight: 700; }
        .ring-caption { fill: var(--text-muted); font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; }
        .ring-label { margin-top: 10px; font-weight: 600; font-size: 13px; }
        .ring-sub { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

        .slider-row { display: flex; align-items: center; gap: 12px; }
        .slider-row input[type=range] { flex: 1; accent-color: var(--accent); }

        .divider { height: 1px; background: var(--border); margin: 18px 0; }
      `}</style>

      <div className="header">
        <div>
          <div className="eyebrow">Budget · Alternance</div>
          <h1>Poste de contrôle financier</h1>
        </div>
        <button className="btn" onClick={exportExcel}>
          <FileDown size={16} /> Exporter en Excel
        </button>
      </div>

      <div className="tabs">
        {tabs.map((t) => (
          <button key={t.id} className={`tab-btn ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === "revenus" && (
        <div>
          <div className="grid grid-2">
            <div className="card">
              <div className="card-title" style={{ marginBottom: 14 }}><Wallet size={16} /> Salaire brut</div>
              <div className="field-row"><label>Salaire brut mensuel</label><div className="input-wrap"><span className="input-tag">€</span><input type="number" step="0.01" value={brut} onChange={(e) => setBrut(parseFloat(e.target.value) || 0)} /></div></div>
              <div className="field-row"><label>Mutuelle</label><div className="input-wrap"><span className="input-tag">€</span><input type="number" step="0.01" value={mutuelle} onChange={(e) => setMutuelle(parseFloat(e.target.value) || 0)} /></div></div>
              <div className="field-row"><label>Durée du contrat</label><div className="input-wrap"><span className="input-tag">mois</span><input type="number" value={dureeContrat} onChange={(e) => setDureeContrat(parseFloat(e.target.value) || 0)} /></div></div>
            </div>

            <div className="card">
              <div className="card-title" style={{ marginBottom: 14 }}><Settings2 size={16} /> Paramètres PEE & cotisations</div>
              <div className="field-row"><label>Versement PEE (% du brut)</label><div className="input-wrap"><span className="input-tag">%</span><input type="number" step="0.5" value={peePct} onChange={(e) => setPeePct(parseFloat(e.target.value) || 0)} /></div></div>
              <div className="field-row"><label>Abondement entreprise (%)</label><div className="input-wrap"><span className="input-tag">%</span><input type="number" step="5" value={peeEntreprisePct} onChange={(e) => setPeeEntreprisePct(parseFloat(e.target.value) || 0)} /></div></div>
              <div className="field-row"><label>SMIC mensuel de référence</label><div className="input-wrap"><span className="input-tag">€</span><input type="number" step="0.01" value={smic} onChange={(e) => setSmic(parseFloat(e.target.value) || 0)} /></div></div>
              <div className="field-row"><label>Taux cotisations sur excédent</label><div className="input-wrap"><span className="input-tag">%</span><input type="number" step="0.5" value={tauxCot} onChange={(e) => setTauxCot(parseFloat(e.target.value) || 0)} /></div></div>
              <div className="hint">Seuil d'exonération (50% du SMIC) : {fmt2(smic * 0.5)}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}><TrendingUp size={16} /> Détail du calcul</div>
            <div className="field-row"><label>Brut</label><span className="mono">{fmt2(brut)}</span></div>
            <div className="field-row"><label>Cotisations sociales</label><span className="mono" style={{ color: "var(--red)" }}>- {fmt2(c.cotisations)}</span></div>
            <div className="field-row"><label>Net social</label><span className="mono">{fmt2(c.netSocial)}</span></div>
            <div className="field-row"><label>Mutuelle</label><span className="mono" style={{ color: "var(--red)" }}>- {fmt2(mutuelle)}</span></div>
            <div className="field-row"><label>Versement PEE</label><span className="mono" style={{ color: "var(--red)" }}>- {fmt2(c.peePart)}</span></div>
            <div className="field-row"><label>Abondement employeur (bonus)</label><span className="mono" style={{ color: "var(--teal)" }}>+ {fmt2(c.abondement)}</span></div>
            <div className="divider"></div>
            <div className="field-row"><label><b>Net disponible sur compte</b></label><span className="mono" style={{ fontWeight: 700, fontSize: 16 }}>{fmt2(c.netDispo)}</span></div>
          </div>
        </div>
      )}

      {tab === "depenses" && (
        <div>
          <EditableTable title="Dépenses fixes" icon={<Home size={16} />} rows={expenses} setRows={setExpenses} addLabel="Ajouter une dépense" />
          <div className="hint">
            Ratio loyer / (net + aides) : <b className={loyerRatio > 33 ? "hint warn" : ""}>{loyerRatio.toFixed(1)}%</b>
            {loyerRatio > 33 ? <span className="badge warn" style={{ marginLeft: 8 }}>Au-dessus de 33%</span> : <span className="badge ok" style={{ marginLeft: 8 }}>Sain</span>}
          </div>
        </div>
      )}

      {tab === "aides" && (
        <div>
          <EditableTable title="Aides perçues" icon={<TrendingUp size={16} />} rows={aides} setRows={setAides} addLabel="Ajouter une aide" />
          <div className="card">
            <div className="card-title" style={{ marginBottom: 10 }}>Suggestion prime d'activité (indicative)</div>
            <div className="field-row"><label>Net social {fmt2(c.netSocial)}</label><span className="mono">{fmt2(primeSuggestion(c.netSocial))}</span></div>
            <div className="hint">Estimation basée sur le barème CAF 2026. Ta valeur saisie dans le tableau ci-dessus reste celle utilisée pour les calculs — ajuste-la si besoin.</div>
          </div>
        </div>
      )}

      {tab === "epargne" && (
        <div>
          <EditableTable title="Épargne mensuelle" icon={<PiggyBank size={16} />} rows={epargne} setRows={setEpargne} addLabel="Ajouter un objectif" />
          <div className="grid grid-2">
            <StatCard label="Disponible (Net + Aides - Dépenses)" value={fmt2(disponible)} />
            <StatCard label="Non alloué / marge" value={fmt2(nonAlloue)} accent={nonAlloue < 0 ? "var(--red)" : "var(--teal)"} />
          </div>
        </div>
      )}

      {tab === "voiture" && (
        <div>
          <div className="grid grid-2">
            <div className="card">
              <div className="card-title" style={{ marginBottom: 14 }}><Car size={16} /> Objectif d'achat</div>
              <div className="field-row"><label>Prix visé</label><div className="input-wrap"><span className="input-tag">€</span><input type="number" value={carObjectif} onChange={(e) => setCarObjectif(parseFloat(e.target.value) || 0)} /></div></div>
              <div className="field-row"><label>Délai souhaité</label><div className="input-wrap"><span className="input-tag">mois</span><input type="number" value={carDelai} onChange={(e) => setCarDelai(parseFloat(e.target.value) || 0)} /></div></div>
              <div className="field-row"><label>Épargne mensuelle requise</label><span className="mono">{fmt2(epargneRequiseParMois)}</span></div>
              <div className="hint">Épargne "Voiture" saisie dans l'onglet Épargne : {fmt2(voitureRow.montant)} / mois</div>
              <div className="divider"></div>
              <div className="slider-row">
                <label style={{ fontSize: 13, color: "var(--text-muted)", whiteSpace: "nowrap" }}>Mois actuel : {moisActuel}</label>
                <input type="range" min="1" max={Math.max(24, dureeContrat)} value={moisActuel} onChange={(e) => setMoisActuel(parseInt(e.target.value))} />
              </div>
            </div>
            <div className="card" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
              <ProgressRing percent={progressPct} label="Progression de l'épargne voiture" sub={`${fmt2(cumulActuel)} sur ${fmt2(carObjectif)}`} />
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}><Wrench size={16} /> Coûts mensuels après achat</div>
            <div className="grid grid-4">
              <div>
                <label style={{ fontSize: 12, color: "var(--text-muted)", display: "flex", gap: 6, alignItems: "center" }}><ShieldCheck size={13} /> Assurance</label>
                <div className="input-wrap" style={{ marginTop: 6 }}><span className="input-tag">€</span><input type="number" value={carAssurance} onChange={(e) => setCarAssurance(parseFloat(e.target.value) || 0)} /></div>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "var(--text-muted)", display: "flex", gap: 6, alignItems: "center" }}><Fuel size={13} /> Essence</label>
                <div className="input-wrap" style={{ marginTop: 6 }}><span className="input-tag">€</span><input type="number" value={carEssence} onChange={(e) => setCarEssence(parseFloat(e.target.value) || 0)} /></div>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "var(--text-muted)" }}>Entretien / an</label>
                <div className="input-wrap" style={{ marginTop: 6 }}><span className="input-tag">€</span><input type="number" value={carEntretienAn} onChange={(e) => setCarEntretienAn(parseFloat(e.target.value) || 0)} /></div>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "var(--text-muted)" }}>Stationnement</label>
                <div className="input-wrap" style={{ marginTop: 6 }}><span className="input-tag">€</span><input type="number" value={carStationnement} onChange={(e) => setCarStationnement(parseFloat(e.target.value) || 0)} /></div>
              </div>
            </div>
            <div className="field-row" style={{ marginTop: 12 }}>
              <label>Contrôle technique (tous les 2 ans)</label>
              <div className="input-wrap"><span className="input-tag">€</span><input type="number" value={carCTDeuxAns} onChange={(e) => setCarCTDeuxAns(parseFloat(e.target.value) || 0)} /></div>
            </div>
            <div className="divider"></div>
            <div className="field-row"><label><b>Coût mensuel total estimé une fois la voiture achetée</b></label><span className="mono" style={{ fontWeight: 700, fontSize: 16 }}>{fmt2(coutMensuelVoiture)}</span></div>
          </div>
        </div>
      )}

      {tab === "recap" && (
        <div>
          <div className="grid grid-4">
            <StatCard label="Net disponible / mois" value={fmt(c.netDispo)} />
            <StatCard label="Total dépenses / mois" value={fmt(totalDep)} accent="var(--red)" />
            <StatCard label="Total aides / mois" value={fmt(totalAides)} accent="var(--teal)" />
            <StatCard label="Épargne mensuelle" value={fmt(totalEpargne)} accent="var(--amber)" />
          </div>

          <div className="card">
            <div className="section-title"><TrendingUp size={18} /> Répartition du budget mensuel</div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#263252" />
                <XAxis dataKey="name" stroke="#8B98B8" fontSize={12} />
                <YAxis stroke="#8B98B8" fontSize={12} />
                <Tooltip contentStyle={{ background: "#10182B", border: "1px solid #263252", borderRadius: 8, color: "#E7ECF5" }} formatter={(v) => fmt2(v)} />
                <Bar dataKey="val" radius={[6, 6, 0, 0]}>
                  {barData.map((_, i) => <Cell key={i} fill={["#2F6FED", "#22D3B4", "#F2555A", "#F5A623"][i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-2">
            <div className="card">
              <div className="section-title"><Home size={18} /> Répartition des dépenses</div>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={2}>
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#10182B", border: "1px solid #263252", borderRadius: 8, color: "#E7ECF5" }} formatter={(v) => fmt2(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <div className="section-title"><PiggyBank size={18} /> Gains récupérables en fin de contrat</div>
              <div className="hint" style={{ marginBottom: 8 }}>Sur une durée de {dureeContrat} mois</div>
              <div className="field-row"><label>PEE personnel</label><span className="mono">{fmt2(c.peePart * dureeContrat)}</span></div>
              <div className="field-row"><label>Abondement employeur</label><span className="mono" style={{ color: "var(--teal)" }}>{fmt2(c.abondement * dureeContrat)}</span></div>
              <div className="field-row"><label>Épargne Urgences conservée</label><span className="mono">{fmt2(urgencesTotalDuree)}</span></div>
              <div className="divider"></div>
              <div className="field-row"><label><b>Total récupérable</b></label><span className="mono" style={{ fontWeight: 700, fontSize: 17, color: "var(--teal)" }}>{fmt2(gainsFinAlternance)}</span></div>
              <div className="hint">Hors Voyages ({fmt2(voyagesTotalDuree)}, consommés en cours de route) et Voiture ({fmt2(voitureEpargneTotalDuree)}, convertie en achat).</div>
            </div>
          </div>

          <div className="card">
            <div className="section-title"><Gauge size={18} /> Totaux sur la durée du contrat ({dureeContrat} mois)</div>
            <div className="grid grid-3">
              <StatCard label="Salaire brut cumulé" value={fmt(brut * dureeContrat)} />
              <StatCard label="Dépenses cumulées" value={fmt(totalDep * dureeContrat)} accent="var(--red)" />
              <StatCard label="Épargne totale cumulée" value={fmt(totalEpargne * dureeContrat)} accent="var(--amber)" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
