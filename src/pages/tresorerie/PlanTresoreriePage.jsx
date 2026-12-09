import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePlanTresorerie } from "@/api/tresorerie";
import { calculerPlan } from "@/lib/planTresorerie";
import { C, MOIS, MOIS_COURTS, TIRET, graduations, jourMois, m1, nombre, signe } from "@/lib/tresorerieFormats";
import { Carte, EnTeteCarte, Legende, Segments } from "./commun";

// ─────────────────────────────────────────────────────────────────────────────
// Plan de trésorerie de l'espace RAF (maquette du 09/12/2026) : du jour à la fin du 3e mois,
// par mois ou par semaine. Toutes les valeurs viennent de GET /api/tresorerie/plan ; la simulation
// (retard de tranches) se recalcule dans la page et n'écrit rien.
// ─────────────────────────────────────────────────────────────────────────────

const ROUGE_FOND = "#fbe7e4";
const MOUTARDE_FOND = "#fbf1dc";
const MOUTARDE_TEXTE = "#8a6212";

const mois = (iso) => Number(iso.slice(5, 7)) - 1;
const annee = (iso) => iso.slice(0, 4);
/** « 86,4 M » */
const millions = (v) => (v == null ? TIRET : `${m1(v)} M`);
/** Cellule du tableau : « - » pour zéro. */
const cellule = (v) => (v == null || Math.round(v / 100_000) === 0 ? TIRET : m1(v));
const libellePeriode = (p, vue) => (vue === "SEMAINE" ? jourMois(p.debut) : `${MOIS[mois(p.debut)]} ${annee(p.debut)}`);
const different = (a, b) => (a == null) !== (b == null) || (a != null && Math.abs(a - b) >= 1);

// ── 1. En-tête ───────────────────────────────────────────────────────────────

function EnTete({ vue, changer }) {
  const options = [
    { cle: "MOIS", label: "Mois" },
    { cle: "SEMAINE", label: "Semaines" },
  ];
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="text-[13px] text-[#5b6678]">
          <Link to="/raf/tresorerie" className="text-[#4a7c2f] underline underline-offset-2">
            Trésorerie
          </Link>{" "}
          › Plan de trésorerie
        </p>
        <h1 className="text-[28px] font-bold leading-tight text-[#1a1a1a]">Plan de trésorerie</h1>
      </div>
      <div role="group" aria-label="Affichage" className="inline-flex rounded-xl border border-[#e5e7eb] bg-white p-1">
        {options.map((o) => (
          <button
            key={o.cle}
            type="button"
            onClick={() => changer(o.cle)}
            aria-pressed={vue === o.cle}
            className={`h-9 rounded-lg px-4 text-sm ${
              vue === o.cle ? "bg-[#1a1a1a] font-bold text-white" : "font-semibold text-[#5b6678] hover:text-[#1c2433]"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── 2. Cartes ────────────────────────────────────────────────────────────────

function CarteKpi({ libelle, valeur, note, couleur, noteRouge }) {
  return (
    <div
      className="rounded-xl border border-[#e5e7eb] bg-white px-4 pt-4"
      style={{ boxShadow: `inset 0 -24px 0 ${couleur}`, paddingBottom: 40 }}
    >
      <p className="text-sm text-[#1c2433]">{libelle}</p>
      <p className="mt-1 text-[30px] font-bold leading-tight tabular-nums text-[#1c2433]">{valeur}</p>
      <p className={`mt-1 text-xs font-semibold ${noteRouge ? "text-[#a33a2b]" : "text-[#5b6678]"}`}>{note}</p>
    </div>
  );
}

function Cartes({ calcul, aujourdhui }) {
  const p = calcul?.periodes ?? [];
  const finHorizon = p.length ? p[p.length - 1].fin : null;
  const premier = aujourdhui ? mois(aujourdhui) : null;
  const dernier = finHorizon ? mois(finHorizon) : null;
  const soldeFin = calcul?.fin?.length ? calcul.fin[calcul.fin.length - 1] : null;
  const sousSeuil = calcul?.seuil != null && soldeFin != null && soldeFin < calcul.seuil;
  const somme = (t) => (t?.length ? t.reduce((s, v) => s + v, 0) : null);
  const nb = calcul?.nbTranches;
  return (
    <div className="grid grid-cols-1 gap-3 min-[768px]:grid-cols-2 min-[1200px]:grid-cols-4">
      <CarteKpi
        libelle="Solde actuel"
        valeur={millions(calcul?.soldeActuel)}
        note={aujourdhui ? `Au ${aujourdhui.slice(8, 10)}/${aujourdhui.slice(5, 7)}/${aujourdhui.slice(0, 4)}` : TIRET}
        couleur={C.vert}
      />
      <CarteKpi
        libelle="Entrées attendues"
        valeur={millions(somme(calcul?.totalEntrees))}
        note={nb == null ? TIRET : `${nb} tranche${nb > 1 ? "s" : ""}`}
        couleur={C.vertClair}
      />
      <CarteKpi
        libelle="Sorties prévues"
        valeur={millions(somme(calcul?.totalSorties))}
        note={premier == null || dernier == null ? TIRET : `${MOIS[premier]} - ${MOIS_COURTS[dernier]}`}
        couleur={C.rouge}
      />
      <CarteKpi
        libelle={dernier == null ? "Solde fin" : `Solde fin ${MOIS_COURTS[dernier]}`}
        valeur={millions(soldeFin)}
        note={`Seuil : ${millions(calcul?.seuil)}`}
        couleur={sousSeuil ? C.rouge : C.moutarde}
        noteRouge={sousSeuil}
      />
    </div>
  );
}

// ── 3. Alerte ────────────────────────────────────────────────────────────────

function Alerte({ calcul, vue }) {
  if (!calcul || calcul.seuil == null) return null;
  const i = calcul.fin.findIndex((v) => v != null && v < calcul.seuil);
  if (i < 0) return null;
  const p = calcul.periodes[i];
  const quand = vue === "SEMAINE" ? `la semaine du ${jourMois(p.debut)}` : `en ${MOIS_COURTS[mois(p.debut)]} ${annee(p.debut)}`;
  return (
    <div role="alert" className="rounded-xl border border-[#f0b8b0] bg-[#fbe7e4] px-4 py-2.5 text-[13px] font-semibold text-[#7d2a1f]">
      Solde sous le seuil {quand} : {millions(calcul.fin[i])}
    </div>
  );
}

// ── 4. Graphique ─────────────────────────────────────────────────────────────

function Graphique({ calcul, vue }) {
  const W = 974;
  const H = 250;
  const X0 = 46;
  const X1 = W - 14;
  const Y0 = 210;
  const Y1 = 22;
  const periodes = calcul?.periodes ?? [];
  const n = Math.max(periodes.length, 1);
  const enM = (v) => (v == null ? null : v / 1_000_000);
  const seuil = enM(calcul?.seuil);
  const points = calcul ? [enM(calcul.soldeActuel), ...calcul.fin.map(enM)] : [];
  const barres = periodes.map((_, i) => ({ e: enM(calcul.totalEntrees[i]), s: enM(calcul.totalSorties[i]) }));
  const valeurs = [...points.filter((v) => v != null), ...barres.flatMap((b) => [b.e, b.s]), seuil ?? 0];
  const haut = Math.max(150, Math.ceil(Math.max(0, ...valeurs) / 50) * 50);
  const bas = Math.min(0, Math.floor(Math.min(0, ...valeurs) / 50) * 50);
  const y = (v) => Y0 - ((v - bas) / (haut - bas)) * (Y0 - Y1);
  const seg = (X1 - X0) / n;
  const xp = (i) => X0 + i * seg;
  const larg = vue === "SEMAINE" ? Math.min(18, seg / 2 - 4) : 46;
  const sousSeuil = (v) => seuil != null && v != null && v < seuil;
  const chemin = points.reduce((d, v, i) => (v == null ? d : `${d}${d ? " L" : "M"}${xp(i).toFixed(1)},${y(v).toFixed(1)}`), "");
  const debut = periodes[0];
  const fin = periodes[periodes.length - 1];
  const titre =
    debut && fin
      ? `${MOIS[mois(debut.debut)]} ${annee(debut.debut)} - ${MOIS_COURTS[mois(fin.fin)]} ${annee(fin.fin)} (M FCFA)`
      : "Plan (M FCFA)";
  const resume = periodes
    .map((p, i) => `${libellePeriode(p, vue)} : entrées ${m1(calcul.totalEntrees[i])}, sorties ${m1(calcul.totalSorties[i])}, solde ${m1(calcul.fin[i])}`)
    .join(" ; ");
  return (
    <Carte>
      <EnTeteCarte titre={titre}>
        <Legende
          items={[
            { label: "Entrées", couleur: C.vert, forme: "carre" },
            { label: "Sorties", couleur: C.rouge, forme: "carre" },
            { label: "Solde projeté", couleur: C.noir, forme: "trait", epais: true },
            { label: `Seuil d'alerte · ${seuil == null ? TIRET : `${nombre(seuil, seuil % 1 ? 1 : 0)} M`}`, couleur: C.rouge, forme: "pointille" },
          ]}
        />
      </EnTeteCarte>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Plan de trésorerie en millions de F CFA, solde actuel ${m1(calcul?.soldeActuel)} : ${resume || TIRET}`}
      >
        {graduations(haut - bas, 50).map((g) => (
          <g key={g}>
            <line x1={X0} x2={X1} y1={y(g + bas)} y2={y(g + bas)} stroke={C.grille} strokeWidth={1} />
            <text x={X0 - 10} y={y(g + bas) + 4} fontSize={11} fill={C.gris} textAnchor="end">
              {g + bas}
            </text>
          </g>
        ))}
        <line x1={X0} x2={X1} y1={y(0)} y2={y(0)} stroke={C.axe} strokeWidth={1} />
        {seuil != null && (
          <line x1={X0} x2={X1} y1={y(seuil)} y2={y(seuil)} stroke={C.rouge} strokeWidth={1.5} strokeDasharray="6 5" />
        )}
        {barres.map((b, i) => {
          const cx = X0 + seg * i + seg / 2;
          return (
            <g key={periodes[i].debut}>
              {b.e > 0 && (
                <>
                  <rect x={cx - larg - 3} y={y(b.e)} width={larg} height={y(0) - y(b.e)} rx={3} fill={C.vert} />
                  {vue === "MOIS" && (
                    <text x={cx - larg / 2 - 3} y={y(b.e) - 6} fontSize={11} fontWeight={700} fill={C.vertTexte} textAnchor="middle">
                      {signe(b.e * 1_000_000)}
                    </text>
                  )}
                </>
              )}
              {b.s > 0 && (
                <>
                  <rect x={cx + 3} y={y(b.s)} width={larg} height={y(0) - y(b.s)} rx={3} fill={C.rouge} />
                  {vue === "MOIS" && (
                    <text x={cx + larg / 2 + 3} y={y(b.s) - 6} fontSize={11} fontWeight={700} fill={C.rougeTexte} textAnchor="middle">
                      {signe(-b.s * 1_000_000)}
                    </text>
                  )}
                </>
              )}
              <text x={cx} y={Y0 + 22} fontSize={12} fill={C.gris} textAnchor="middle">
                {libellePeriode(periodes[i], vue)}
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
                textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
              >
                {nombre(v, 1)}
              </text>
            </g>
          ),
        )}
        {periodes.length === 0 && (
          <text x={(X0 + X1) / 2} y={(Y0 + Y1) / 2} fontSize={12} fill={C.gris} textAnchor="middle">
            {TIRET}
          </text>
        )}
      </svg>
    </Carte>
  );
}

// ── 5. Simulation ────────────────────────────────────────────────────────────

function Simulation({ tranches, choisies, basculer, decalage, setDecalage, reinitialiser }) {
  return (
    <Carte>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold text-[#1c2433]">Retarder</span>
        {tranches.length === 0 && <span className="text-sm text-[#5b6678]">{TIRET}</span>}
        {tranches.map((t) => {
          const actif = choisies.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => basculer(t.id)}
              aria-pressed={actif}
              className={`h-[34px] rounded-[17px] border px-3 text-sm ${
                actif ? "border-[#c9932a] bg-[#fbf1dc] text-[#8a6212]" : "border-[#d6dce5] bg-white text-[#1c2433] hover:bg-[#f5f6f8]"
              }`}
            >
              {t.bailleur} · {m1(t.montant)} M · {jourMois(t.date)}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Segments
          libelle="Retard"
          valeur={decalage}
          changer={setDecalage}
          options={[
            { cle: 1, label: "+1 mois" },
            { cle: 2, label: "+2 mois" },
            { cle: 3, label: "+3 mois" },
          ]}
        />
        <button
          type="button"
          onClick={reinitialiser}
          className="h-[34px] rounded-lg border border-[#d6dce5] bg-white px-3 text-sm text-[#1c2433] hover:bg-[#f5f6f8]"
        >
          Réinitialiser
        </button>
      </div>
    </Carte>
  );
}

// ── 6. Tableau ───────────────────────────────────────────────────────────────

function Tableau({ calcul, base, vue }) {
  const periodes = calcul?.periodes ?? [];
  const seuil = calcul?.seuil;
  const styleSolde = (v, avant) => {
    if (seuil != null && v != null && v < seuil) return { background: ROUGE_FOND, color: C.rougeTexte };
    if (different(v, avant)) return { background: MOUTARDE_FOND, color: MOUTARDE_TEXTE };
    return undefined;
  };
  const styleModifie = (v, avant) => (different(v, avant) ? { background: MOUTARDE_FOND, color: MOUTARDE_TEXTE } : undefined);
  const somme = (t) => t.reduce((s, v) => s + v, 0);
  const td = "whitespace-nowrap px-2 py-2 text-right tabular-nums";
  const section = (titre) => (
    <tr className="bg-[#f7f8fa]">
      <td colSpan={periodes.length + 2} className="px-2 py-2 text-xs font-bold uppercase tracking-wide text-[#5b6678]">
        {titre}
      </td>
    </tr>
  );
  const ligne = (l, k, avant, entree) => (
    <tr key={l.code} className="border-b border-[#f0f2f6]">
      <td className="whitespace-nowrap py-2 pl-5 pr-2 text-[#1c2433]">{l.libelle}</td>
      {l.montants.map((v, i) => (
        <td
          key={periodes[i].debut}
          className={`${td} ${entree && Math.round(v / 100_000) !== 0 ? "font-semibold text-[#3d6726]" : "text-[#1c2433]"}`}
          style={styleModifie(v, avant?.montants[i])}
        >
          {cellule(v)}
        </td>
      ))}
      <td className={`${td} font-semibold text-[#1c2433]`} style={styleModifie(somme(l.montants), avant ? somme(avant.montants) : null)}>
        {cellule(somme(l.montants))}
      </td>
    </tr>
  );
  const ligneBase = (liste, code) => liste?.find((x) => x.code === code);
  const soldeFin = calcul?.fin?.length ? calcul.fin[calcul.fin.length - 1] : null;
  const soldeFinBase = base?.fin?.length ? base.fin[base.fin.length - 1] : null;
  return (
    <Carte>
      <div className="overflow-x-auto">
        <table className={`w-full text-sm ${vue === "SEMAINE" ? "min-w-[1100px]" : ""}`}>
          <thead>
            <tr className="border-b border-[#f0f2f6] text-[#5b6678]">
              <th className="px-2 py-2.5 text-left font-medium">M FCFA</th>
              {periodes.map((p) => (
                <th key={p.debut} className="whitespace-nowrap px-2 py-2.5 text-right font-medium">
                  {libellePeriode(p, vue)}
                </th>
              ))}
              <th className="px-2 py-2.5 text-right font-semibold text-[#1c2433]">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#f0f2f6]">
              <td className="px-2 py-2 text-[#5b6678]">Solde de début</td>
              {periodes.map((p, i) => (
                <td key={p.debut} className={`${td} text-[#5b6678]`} style={styleSolde(calcul.debut[i], base?.debut[i])}>
                  {m1(calcul.debut[i])}
                </td>
              ))}
              <td className={td} />
            </tr>
            {section("Entrées")}
            {(calcul?.entrees ?? []).map((l, k) => ligne(l, k, ligneBase(base?.entrees, l.code), true))}
            {section("Sorties")}
            {(calcul?.sorties ?? []).map((l, k) => ligne(l, k, ligneBase(base?.sorties, l.code), false))}
            <tr className="border-t-2 border-[#c4cad4] font-bold">
              <td className="px-2 py-2 text-[#1c2433]">Solde de fin</td>
              {periodes.map((p, i) => (
                <td key={p.debut} className={`${td} text-[#1c2433]`} style={styleSolde(calcul.fin[i], base?.fin[i])}>
                  {m1(calcul.fin[i])}
                </td>
              ))}
              <td className={`${td} text-[#1c2433]`} style={styleSolde(soldeFin, soldeFinBase)}>
                {m1(soldeFin)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Carte>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function PlanTresoreriePage() {
  const [vue, setVue] = useState("MOIS");
  const [choisies, setChoisies] = useState([]);
  const [decalage, setDecalage] = useState(3);
  const { data } = usePlanTresorerie(vue);
  const retards = useMemo(() => Object.fromEntries(choisies.map((id) => [id, decalage])), [choisies, decalage]);
  const base = useMemo(() => calculerPlan(data), [data]);
  const calcul = useMemo(() => calculerPlan(data, retards), [data, retards]);
  const basculer = (id) => setChoisies((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const reinitialiser = () => {
    setChoisies([]);
    setDecalage(3);
  };
  return (
    <div className="font-inter -m-4 min-h-full space-y-4 bg-[#f5f6f8] p-4 text-[#1c2433] lg:-m-6 lg:px-8 lg:py-7">
      <EnTete vue={vue} changer={setVue} />
      <Cartes calcul={calcul} aujourdhui={data?.aujourdhui} />
      <Alerte calcul={calcul} vue={vue} />
      <Graphique calcul={calcul} vue={vue} />
      <Simulation
        tranches={data?.tranches ?? []}
        choisies={choisies}
        basculer={basculer}
        decalage={decalage}
        setDecalage={setDecalage}
        reinitialiser={reinitialiser}
      />
      <Tableau calcul={calcul} base={base} vue={vue} />
    </div>
  );
}
