import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMouvementsTresorerie, useTresorerie } from "@/api/tresorerie";
import { couleurCompte } from "@/lib/comptesTresorerie";

// ─────────────────────────────────────────────────────────────────────────────
// Trésorerie de l'espace RAF (maquette du 09/12/2026). Toutes les valeurs viennent
// de GET /api/tresorerie ; une donnée absente s'affiche « - » sans changer la mise en page.
// Jamais de numéro de compte : seulement le nom de la banque.
// ─────────────────────────────────────────────────────────────────────────────

const C = {
  vert: "#4a7c2f",
  vertClair: "#6aab3f",
  vertTexte: "#3d6726",
  moutarde: "#c9932a",
  bleuGris: "#3d7a8c",
  rouge: "#c0392b",
  rougeTexte: "#a33a2b",
  noir: "#1a1a1a",
  encre: "#1c2433",
  gris: "#5b6678",
  grille: "#eef1f5",
  axe: "#9ca3af",
};
const TIRET = "-";
const MOINS = "−";
const ESPACE = " ";
const MOIS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];
const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const MOIS_LONGS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

const TYPES = { COURANT: "Compte courant", PROJET: "Compte projet", CAISSE: "Caisse" };
const RAPPROCHEMENT = {
  RAPPROCHE: { label: "Oui", classe: "font-bold text-[#3d6726]" },
  NON_RAPPROCHE: { label: "Non", classe: "text-[#5b6678]" },
  ECART: { label: "Écart", classe: "font-bold text-[#c0392b]" },
  PIECE_MANQUANTE: { label: "Pièce manquante", classe: "font-bold text-[#c0392b]" },
};

// ── Formats ──────────────────────────────────────────────────────────────────

const nombre = (n, decimales = 0) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales })
    .format(n)
    .replace(/\s/g, ESPACE);
/** Montant en francs, chiffres groupés par milliers : 41 200 000 F. */
const francs = (v) => (v == null ? TIRET : `${nombre(Number(v))}${ESPACE}F`);
/** Millions avec une décimale : « 86,4 » */
const m1 = (v) => (v == null ? TIRET : nombre(Number(v) / 1_000_000, 1));
/** Millions signés : « +2,5 », « −0,9 » */
const signe = (v) => {
  const x = Math.round((Number(v) / 1_000_000) * 10) / 10;
  return `${x < 0 ? MOINS : "+"}${nombre(Math.abs(x), 1)}`;
};
const date = (iso) => (iso ? new Date(`${iso}T00:00:00`) : null);
const jourMois = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : TIRET);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** « 07 - 13 déc. » ; « 28 déc. - 03 janv. » si la semaine change de mois. */
const libelleSemaine = (debut, fin) => {
  const a = date(debut);
  const b = date(fin);
  if (!a || !b) return TIRET;
  const j = (d) => String(d.getDate()).padStart(2, "0");
  return a.getMonth() === b.getMonth()
    ? `${j(a)} - ${j(b)} ${MOIS_COURTS[b.getMonth()]}`
    : `${j(a)} ${MOIS_COURTS[a.getMonth()]} - ${j(b)} ${MOIS_COURTS[b.getMonth()]}`;
};
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Périodes de deux mois, la plus récente d'abord : « Novembre - décembre 2026 ». */
function periodes(aujourdhui = new Date()) {
  const liste = [];
  for (let k = 0; k < 6; k++) {
    const fin = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth() - 2 * k + 1, 0);
    const debut = new Date(fin.getFullYear(), fin.getMonth() - 1, 1);
    const memeAnnee = debut.getFullYear() === fin.getFullYear();
    liste.push({
      cle: iso(debut),
      du: iso(debut),
      au: iso(fin),
      label: memeAnnee
        ? `${majuscule(MOIS_LONGS[debut.getMonth()])} - ${MOIS_LONGS[fin.getMonth()]} ${fin.getFullYear()}`
        : `${majuscule(MOIS_LONGS[debut.getMonth()])} ${debut.getFullYear()} - ${MOIS_LONGS[fin.getMonth()]} ${fin.getFullYear()}`,
    });
  }
  return liste;
}

// ── Éléments communs ─────────────────────────────────────────────────────────

function Carte({ className = "", children }) {
  return <section className={`rounded-xl border border-[#e5e7eb] bg-white p-4 ${className}`}>{children}</section>;
}

function EnTeteCarte({ titre, children }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 className="text-[17px] font-semibold text-[#1c2433]">{titre}</h2>
      {children}
    </div>
  );
}

function Legende({ items, className = "" }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-[#5b6678] ${className}`}>
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          {it.forme === "carre" && <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: it.couleur }} />}
          {it.forme === "trait" && (
            <span className="inline-block w-3.5 rounded-full" style={{ background: it.couleur, height: it.epais ? 3 : 2 }} />
          )}
          {it.forme === "pointille" && (
            <svg width="18" height="4" aria-hidden="true">
              <line x1="0" x2="18" y1="2" y2="2" stroke={it.couleur} strokeWidth="1.5" strokeDasharray="4 3" />
            </svg>
          )}
          {it.label}
        </span>
      ))}
    </div>
  );
}

const graduations = (haut, pas) => Array.from({ length: Math.floor(haut / pas) + 1 }, (_, i) => i * pas);
const plafondAxe = (max, minimum, pas) => Math.max(minimum, Math.ceil(max / pas) * pas);

// ── 1. En-tête ───────────────────────────────────────────────────────────────

function EnTete() {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="text-[13px] text-[#5b6678]">Espace RAF › Trésorerie</p>
        <h1 className="text-[28px] font-bold leading-tight text-[#1a1a1a]">Trésorerie</h1>
      </div>
      <Link
        to="/raf/tresorerie/plan"
        className="inline-flex h-11 items-center rounded-[10px] bg-[#4a7c2f] px-4 text-sm font-bold text-white hover:bg-[#3f6a28]"
      >
        Plan de trésorerie
      </Link>
    </div>
  );
}

// ── 2. Cartes des comptes ────────────────────────────────────────────────────

function bande(compte, couleur) {
  if (compte.ecart != null) {
    return { fond: C.rouge, texte: `Écart de rapprochement : ${francs(Math.abs(Number(compte.ecart)))}` };
  }
  if (compte.type === "CAISSE" && compte.plafond != null) {
    return { fond: couleur, texte: `Plafond : ${francs(compte.plafond)}` };
  }
  return { fond: couleur, texte: compte.dateRapprochement ? `Rapproché au ${jourMois(compte.dateRapprochement)}` : TIRET };
}

function CartesComptes({ comptes, selection, choisir }) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[768px]:grid-cols-2 min-[1200px]:grid-cols-4">
      {comptes.map((c, i) => {
        const actif = c.id === selection;
        const b = bande(c, couleurCompte(i));
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => choisir(c.id)}
            aria-pressed={actif}
            className={`flex flex-col overflow-hidden rounded-xl border-2 bg-white text-left ${
              actif ? "border-[#4a7c2f] shadow-[0_0_0_3px_rgba(74,124,47,0.18)]" : "border-[#e5e7eb]"
            }`}
          >
            <div className="px-4 pb-3 pt-3.5">
              <p className="text-xs text-[#5b6678]">{TYPES[c.type] ?? TIRET}</p>
              <p className="mt-1 text-sm font-semibold text-[#1c2433]">{c.banque ? `${c.nom} · ${c.banque}` : c.nom}</p>
              <p className="mt-1.5 text-[22px] font-bold tabular-nums text-[#1c2433]">{francs(c.solde)}</p>
            </div>
            <div className="mt-auto px-4 py-1.5 text-xs font-semibold text-white" style={{ background: b.fond }}>
              {b.texte}
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ── 3a. Évolution du solde ───────────────────────────────────────────────────

function EvolutionSolde({ comptes, evolution }) {
  const W = 463;
  const H = 218;
  const X0 = 32;
  const X1 = W - 10;
  const Y0 = 180;
  const Y1 = 14;
  const totals = evolution.map((m) => (m.total == null ? null : Number(m.total) / 1_000_000));
  const series = comptes.map((_, k) => evolution.map((m) => (m.comptes?.[k] == null ? null : Number(m.comptes[k]) / 1_000_000)));
  const haut = plafondAxe(Math.max(0, ...totals.filter((v) => v != null)), 100, 25);
  const x = (i) => X0 + (i * (X1 - X0)) / 11;
  const y = (v) => Y0 - (v / haut) * (Y0 - Y1);
  const chemin = (valeurs) =>
    valeurs.reduce((d, v, i) => (v == null ? d : `${d}${d ? " L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`), "");
  const connus = totals.map((v, i) => [i, v]).filter(([, v]) => v != null);
  const dernier = connus[connus.length - 1];
  const aire = connus.length
    ? `${chemin(totals)} L${x(dernier[0]).toFixed(1)},${Y0} L${x(connus[0][0]).toFixed(1)},${Y0} Z`
    : "";
  const resume = connus.map(([i, v]) => `${MOIS[i]} ${nombre(v, 1)}`).join(", ");
  const legende = [
    { label: "Total", couleur: C.vert, forme: "trait", epais: true },
    ...comptes.map((c, k) => ({ label: c.nom, couleur: k === 0 ? C.vertClair : couleurCompte(k), forme: "trait" })),
  ];
  return (
    <Carte className="min-w-0">
      <EnTeteCarte titre="Évolution du solde (M FCFA)">
        <Legende items={legende} />
      </EnTeteCarte>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Évolution du solde total en millions de F CFA : ${resume || TIRET}`}>
        {graduations(haut, 25).map((g) => (
          <g key={g}>
            <line x1={X0} x2={X1} y1={y(g)} y2={y(g)} stroke={C.grille} strokeWidth={1} />
            <text x={X0 - 8} y={y(g) + 4} fontSize={11} fill={C.gris} textAnchor="end">
              {g}
            </text>
          </g>
        ))}
        {aire && <path d={aire} fill={C.vert} fillOpacity={0.1} />}
        {series.map((s, k) => (
          <path key={comptes[k].id} d={chemin(s)} fill="none" stroke={k === 0 ? C.vertClair : couleurCompte(k)} strokeWidth={1.5} />
        ))}
        <path d={chemin(totals)} fill="none" stroke={C.vert} strokeWidth={3} strokeLinejoin="round" />
        {dernier && (
          <g>
            <circle cx={x(dernier[0])} cy={y(dernier[1])} r={4} fill={C.vert} />
            <text x={x(dernier[0])} y={y(dernier[1]) - 8} fontSize={12} fontWeight={700} fill={C.vert} textAnchor="end">
              {nombre(dernier[1], 1)}
            </text>
          </g>
        )}
        {MOIS.map((m, i) => (
          <text key={m} x={x(i)} y={Y0 + 20} fontSize={11} fill={C.gris} textAnchor="middle">
            {m}
          </text>
        ))}
      </svg>
    </Carte>
  );
}

// ── 3b. Entrées et sorties ───────────────────────────────────────────────────

function EntreesSorties({ flux }) {
  const W = 463;
  const H = 218;
  const X0 = 32;
  const X1 = W - 6;
  const Y0 = 180;
  const Y1 = 14;
  const valeurs = flux.map((f) => ({
    e: f.entrees == null ? null : Number(f.entrees) / 1_000_000,
    s: f.sorties == null ? null : Number(f.sorties) / 1_000_000,
    net: f.entrees == null && f.sorties == null ? null : Number(f.entrees ?? 0) - Number(f.sorties ?? 0),
  }));
  const haut = plafondAxe(Math.max(0, ...valeurs.flatMap((v) => [v.e ?? 0, v.s ?? 0])), 30, 10);
  const pas = (X1 - X0) / 12;
  const larg = Math.min(11, pas / 2 - 2);
  const y = (v) => Y0 - (v / haut) * (Y0 - Y1);
  const resume = valeurs
    .map((v, i) => (v.net == null ? null : `${MOIS[i]} entrées ${nombre(v.e ?? 0, 1)}, sorties ${nombre(v.s ?? 0, 1)}`))
    .filter(Boolean)
    .join(" ; ");
  return (
    <Carte className="min-w-0">
      <EnTeteCarte titre="Entrées et sorties (M FCFA)">
        <Legende
          items={[
            { label: "Entrées", couleur: C.vert, forme: "carre" },
            { label: "Sorties", couleur: C.rouge, forme: "carre" },
          ]}
        />
      </EnTeteCarte>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Entrées et sorties par mois en millions de F CFA : ${resume || TIRET}`}>
        {graduations(haut, 10).map((g) => (
          <g key={g}>
            <line x1={X0} x2={X1} y1={y(g)} y2={y(g)} stroke={C.grille} strokeWidth={1} />
            <text x={X0 - 8} y={y(g) + 4} fontSize={11} fill={C.gris} textAnchor="end">
              {g}
            </text>
          </g>
        ))}
        <line x1={X0} x2={X1} y1={Y0} y2={Y0} stroke={C.axe} strokeWidth={1} />
        {valeurs.map((v, i) => {
          const cx = X0 + pas * i + pas / 2;
          const haute = Math.max(v.e ?? 0, v.s ?? 0);
          return (
            <g key={MOIS[i]}>
              {v.e != null && v.e > 0 && (
                <rect x={cx - larg - 1} y={y(v.e)} width={larg} height={Y0 - y(v.e)} rx={2} fill={C.vert} />
              )}
              {v.s != null && v.s > 0 && <rect x={cx + 1} y={y(v.s)} width={larg} height={Y0 - y(v.s)} rx={2} fill={C.rouge} />}
              {v.net != null && (
                <text
                  x={cx}
                  y={y(haute) - 5}
                  fontSize={10}
                  fontWeight={700}
                  fill={v.net < 0 ? C.rougeTexte : C.vertTexte}
                  textAnchor="middle"
                >
                  {signe(v.net)}
                </text>
              )}
              <text x={cx} y={Y0 + 16} fontSize={11} fill={C.gris} textAnchor="middle">
                {MOIS[i]}
              </text>
            </g>
          );
        })}
      </svg>
    </Carte>
  );
}

// ── 4. Prévision à 30 jours ──────────────────────────────────────────────────

function Prevision({ prevision }) {
  const W = 974;
  const H = 230;
  const X0 = 46;
  const X1 = W - 14;
  const Y0 = 196;
  const Y1 = 18;
  const semaines = prevision?.semaines ?? [];
  const seuil = prevision?.seuil == null ? null : Number(prevision.seuil) / 1_000_000;
  const actuel = prevision?.soldeActuel == null ? null : Number(prevision.soldeActuel) / 1_000_000;
  const points = [actuel, ...semaines.map((s) => (s.solde == null ? null : Number(s.solde) / 1_000_000))];
  const barres = semaines.map((s) => ({ e: Number(s.entrees ?? 0) / 1_000_000, s: Number(s.sorties ?? 0) / 1_000_000 }));
  const haut = plafondAxe(Math.max(0, ...points.filter((v) => v != null), ...barres.flatMap((b) => [b.e, b.s]), seuil ?? 0), 150, 50);
  const n = Math.max(semaines.length, 1);
  const seg = (X1 - X0) / n;
  const y = (v) => Y0 - (v / haut) * (Y0 - Y1);
  const xp = (i) => X0 + 20 + (i * (X1 - X0 - 40)) / n;
  const larg = 38;
  const sousSeuil = (v) => seuil != null && v != null && v < seuil;
  const chemin = points.reduce((d, v, i) => (v == null ? d : `${d}${d ? " L" : "M"}${xp(i).toFixed(1)},${y(v).toFixed(1)}`), "");
  const resume = semaines
    .map((s, i) => `${libelleSemaine(s.debut, s.fin)} : entrées ${m1(s.entrees)}, sorties ${m1(s.sorties)}, solde ${points[i + 1] == null ? TIRET : nombre(points[i + 1], 1)}`)
    .join(" ; ");
  return (
    <Carte>
      <EnTeteCarte titre="Prévision à 30 jours (M FCFA)">
        <Legende
          items={[
            { label: "Entrées attendues", couleur: C.vert, forme: "carre" },
            { label: "Sorties prévues", couleur: C.rouge, forme: "carre" },
            { label: "Solde projeté", couleur: C.noir, forme: "trait", epais: true },
            { label: `Seuil d'alerte · ${seuil == null ? TIRET : `${nombre(seuil, seuil % 1 ? 1 : 0)} M`}`, couleur: C.rouge, forme: "pointille" },
          ]}
        />
      </EnTeteCarte>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Prévision à 30 jours en millions de F CFA, solde actuel ${actuel == null ? TIRET : nombre(actuel, 1)} : ${resume || TIRET}`}
      >
        {graduations(haut, 50).map((g) => (
          <g key={g}>
            <line x1={X0} x2={X1} y1={y(g)} y2={y(g)} stroke={C.grille} strokeWidth={1} />
            <text x={X0 - 10} y={y(g) + 4} fontSize={11} fill={C.gris} textAnchor="end">
              {g}
            </text>
          </g>
        ))}
        <line x1={X0} x2={X1} y1={Y0} y2={Y0} stroke={C.axe} strokeWidth={1} />
        {seuil != null && (
          <line x1={X0} x2={X1} y1={y(seuil)} y2={y(seuil)} stroke={C.rouge} strokeWidth={1.5} strokeDasharray="6 5" />
        )}
        {barres.map((b, i) => {
          const cx = X0 + seg * i + seg / 2;
          return (
            <g key={semaines[i].debut}>
              {b.e > 0 && (
                <>
                  <rect x={cx - larg - 4} y={y(b.e)} width={larg} height={Y0 - y(b.e)} rx={3} fill={C.vert} />
                  <text x={cx - larg / 2 - 4} y={y(b.e) - 6} fontSize={11} fontWeight={700} fill={C.vertTexte} textAnchor="middle">
                    {signe(b.e * 1_000_000)}
                  </text>
                </>
              )}
              {b.s > 0 && (
                <>
                  <rect x={cx + 4} y={y(b.s)} width={larg} height={Y0 - y(b.s)} rx={3} fill={C.rouge} />
                  <text x={cx + larg / 2 + 4} y={y(b.s) - 6} fontSize={11} fontWeight={700} fill={C.rougeTexte} textAnchor="middle">
                    {signe(-b.s * 1_000_000)}
                  </text>
                </>
              )}
              <text x={cx} y={Y0 + 22} fontSize={12} fill={C.gris} textAnchor="middle">
                {libelleSemaine(semaines[i].debut, semaines[i].fin)}
              </text>
            </g>
          );
        })}
        <path d={chemin} fill="none" stroke={C.noir} strokeWidth={2.5} strokeLinejoin="round" />
        {points.map((v, i) =>
          v == null ? null : (
            <g key={i}>
              <circle cx={xp(i)} cy={y(v)} r={4.5} fill={C.noir} />
              <text
                x={xp(i)}
                y={y(v) - 10}
                fontSize={12}
                fontWeight={700}
                fill={sousSeuil(v) ? C.rouge : C.noir}
                textAnchor="middle"
              >
                {nombre(v, 1)}
              </text>
            </g>
          ),
        )}
        {semaines.length === 0 && (
          <text x={(X0 + X1) / 2} y={(Y0 + Y1) / 2} fontSize={12} fill={C.gris} textAnchor="middle">
            {TIRET}
          </text>
        )}
      </svg>
    </Carte>
  );
}

// ── 5. Mouvements du compte sélectionné ──────────────────────────────────────

function Segments({ options, valeur, changer, libelle }) {
  return (
    <div role="group" aria-label={libelle} className="inline-flex h-[34px] overflow-hidden rounded-lg border border-[#d6dce5]">
      {options.map((o, i) => (
        <button
          key={o.cle}
          type="button"
          onClick={() => changer(o.cle)}
          aria-pressed={valeur === o.cle}
          className={`px-3 text-sm ${i ? "border-l border-[#d6dce5]" : ""} ${
            valeur === o.cle ? "bg-[#1a1a1a] font-bold text-white" : "bg-white text-[#1c2433] hover:bg-[#f5f6f8]"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Mouvements({ compte }) {
  const liste = useMemo(() => periodes(), []);
  const [periode, setPeriode] = useState(liste[0].cle);
  const [sens, setSens] = useState("tous");
  const [rapproche, setRapproche] = useState("tous");
  const p = liste.find((x) => x.cle === periode) ?? liste[0];
  const { data, isLoading } = useMouvementsTresorerie(compte?.id, p.du, p.au);
  const lignes = (data ?? []).filter(
    (m) =>
      (sens === "tous" || (sens === "entrees" ? m.entree != null : m.sortie != null)) &&
      (rapproche === "tous" || (rapproche === "oui" ? m.statut === "RAPPROCHE" : m.statut !== "RAPPROCHE")),
  );
  const nomCompte = compte ? (compte.banque ? `${compte.nom} · ${compte.banque}` : compte.nom) : TIRET;
  return (
    <Carte>
      <EnTeteCarte titre={`Mouvements · ${nomCompte}`} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative">
          <select
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
            aria-label="Période"
            className="h-9 cursor-pointer appearance-none rounded-lg border border-[#d6dce5] bg-white pl-3 pr-8 text-sm text-[#1c2433] focus:border-[#4a7c2f] focus:outline-none"
          >
            {liste.map((x) => (
              <option key={x.cle} value={x.cle}>
                {x.label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[#1c2433]">▾</span>
        </div>
        <Segments
          libelle="Sens"
          valeur={sens}
          changer={setSens}
          options={[
            { cle: "tous", label: "Tous" },
            { cle: "entrees", label: "Entrées" },
            { cle: "sorties", label: "Sorties" },
          ]}
        />
        <Segments
          libelle="Rapprochement"
          valeur={rapproche}
          changer={setRapproche}
          options={[
            { cle: "tous", label: "Tous" },
            { cle: "oui", label: "Rapprochés" },
            { cle: "non", label: "Non rapprochés" },
          ]}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#f0f2f6] text-left text-[#5b6678]">
              <th className="px-1.5 py-2.5 font-medium">Date</th>
              <th className="px-1.5 py-2.5 font-medium">Libellé</th>
              <th className="px-1.5 py-2.5 font-medium">Projet</th>
              <th className="px-1.5 py-2.5 text-right font-medium">Entrée</th>
              <th className="px-1.5 py-2.5 text-right font-medium">Sortie</th>
              <th className="px-1.5 py-2.5 font-medium">Rapproché</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((m) => {
              const r = RAPPROCHEMENT[m.statut] ?? { label: TIRET, classe: "" };
              return (
                <tr key={m.id} className="border-b border-[#f0f2f6]">
                  <td className="whitespace-nowrap px-1.5 py-2.5 text-[#5b6678]">{jourMois(m.date)}</td>
                  <td className="px-1.5 py-2.5 font-medium text-[#1c2433]">{m.libelle}</td>
                  <td className="max-w-[260px] truncate px-1.5 py-2.5 text-[#5b6678]" title={m.projet ?? undefined}>
                    {m.projet ?? TIRET}
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2.5 text-right font-semibold tabular-nums text-[#3d6726]">
                    {m.entree == null ? TIRET : francs(m.entree)}
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2.5 text-right font-semibold tabular-nums text-[#1c2433]">
                    {m.sortie == null ? TIRET : francs(m.sortie)}
                  </td>
                  <td className={`whitespace-nowrap px-1.5 py-2.5 ${r.classe}`}>{r.label}</td>
                </tr>
              );
            })}
            {lignes.length === 0 && (
              <tr>
                <td colSpan={6} className="px-1.5 py-2.5 text-[#5b6678]">
                  {isLoading ? "…" : TIRET}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Carte>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function TresoreriePage() {
  const { data } = useTresorerie();
  const comptes = data?.comptes ?? [];
  const [choix, setChoix] = useState(null);
  const selection = choix ?? comptes[0]?.id ?? null;
  const compte = comptes.find((c) => c.id === selection);
  const vide = Array.from({ length: 12 }, (_, i) => ({ mois: i + 1, total: null, comptes: [] }));
  const fluxVide = Array.from({ length: 12 }, (_, i) => ({ mois: i + 1, entrees: null, sorties: null }));
  return (
    <div className="font-inter -m-4 min-h-full space-y-4 bg-[#f5f6f8] p-4 text-[#1c2433] lg:-m-6 lg:px-8 lg:py-7">
      <EnTete />
      <CartesComptes comptes={comptes} selection={selection} choisir={setChoix} />
      <div className="grid grid-cols-1 gap-4 min-[1000px]:grid-cols-2">
        <EvolutionSolde comptes={comptes} evolution={data?.evolution ?? vide} />
        <EntreesSorties flux={data?.flux ?? fluxVide} />
      </div>
      <Prevision prevision={data?.prevision} />
      <Mouvements compte={compte} />
    </div>
  );
}
