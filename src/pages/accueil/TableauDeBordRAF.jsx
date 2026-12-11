import api from "@/api/axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { couleurCompte } from "@/lib/comptesTresorerie";

// ─────────────────────────────────────────────────────────────────────────────
// Tableau de bord de l'espace RAF (maquette du 07/12/2026). Toutes les valeurs
// viennent de l'API ; une donnée absente s'affiche « - » sans changer la mise en page.
// « À valider » s'appuie sur le moteur des circuits (jamais sur les règles des services).
// ─────────────────────────────────────────────────────────────────────────────

const C = {
  vert: "#4a7c2f",
  vertClair: "#6aab3f",
  moutarde: "#c9932a",
  bleuGris: "#3d7a8c",
  rouge: "#c0392b",
  noir: "#1a1a1a",
  encre: "#1c2433",
  gris: "#5b6678",
  filet: "#e5e7eb",
};
const TIRET = "-";

const PERIODES = [
  { cle: "mois", label: "Ce mois", carte: "ce mois" },
  { cle: "trimestre", label: "Trimestre", carte: "ce trimestre" },
  { cle: "annee", label: "Année", carte: "cette année" },
];
const MOIS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];

const ONGLETS = [
  { type: "SOUS_ACTIVITE", label: "Sous-activités" },
  { type: "DEPENSE", label: "Dépenses" },
  { type: "MISSION", label: "Missions" },
  { type: "ACHAT", label: "Achats" },
  { type: "REAMENAGEMENT", label: "Réaménagements" },
  { type: "CONGE", label: "Congés" },
];

const ETIQUETTES = {
  TRANCHE: { label: "Tranche", fond: "#e3ebf1", texte: "#2f4858" },
  RAPPORT: { label: "Rapport", fond: "#e3ebf1", texte: "#2f4858" },
  BUDGET: { label: "Budget", fond: "#f9e2df", texte: C.rouge },
  AVANCE: { label: "Avance", fond: "#f6ecd5", texte: "#8a6415" },
  CONTRAT: { label: "Contrat", fond: "#f6ecd5", texte: "#8a6415" },
};

const COULEURS_BAILLEURS = {
  AECID: C.noir,
  CHILDFUND: C.vert,
  GVA: C.moutarde,
  "GENERALITAT VALENCIANA": C.moutarde,
  AEXCID: C.bleuGris,
  USAID: "#8fa3bf",
  DATS: C.rouge,
};
const AUTRES_COULEURS = [C.vertClair, "#9ca3af", "#b8a27a", "#6b7f99", "#d4a5a0", "#7aa6b3"];

// ── Formats ──────────────────────────────────────────────────────────────────

const nombre = (n, decimales = 0) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales })
    .format(n)
    .replace(/\s/g, " ");
/** « 86,4 M » */
const millions = (v) => (v == null ? TIRET : `${nombre(Number(v) / 1_000_000, 1)} M`);
/** « 50 000 F » */
const francs = (v) => (v == null ? TIRET : `${nombre(Math.round(Number(v)))} F`);
const pourcent = (v) => (v == null ? TIRET : `${Math.round(v)} %`);
const ilYA = (date) => {
  if (!date) return TIRET;
  const jours = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000));
  return jours === 0 ? "aujourd'hui" : `il y a ${jours} j`;
};
const jourFr = (d) => (d ? new Date(d).toLocaleDateString("fr-FR") : TIRET);

/** Mois (index 0 à 11) couverts par la période, jusqu'au mois en cours pour « Ce mois ». */
function moisDeLaPeriode(periode, moisCourant) {
  if (periode === "mois") return [moisCourant];
  if (periode === "trimestre") {
    const debut = Math.floor(moisCourant / 3) * 3;
    return [debut, debut + 1, debut + 2];
  }
  return [...Array(12).keys()];
}
function moisDeLaCourbe(periode, moisCourant) {
  if (periode === "mois") return [...Array(moisCourant + 1).keys()];
  return moisDeLaPeriode(periode, moisCourant);
}

// ── Données ──────────────────────────────────────────────────────────────────

const lire = (url) => api.get(url).then((r) => r.data);

function useTableau() {
  return useQuery({ queryKey: ["tableau-de-bord", "raf"], queryFn: () => lire("/api/tableau-de-bord/raf"), staleTime: 60_000 });
}
function useBudgets() {
  return useQuery({
    queryKey: ["suivi-budgetaire", "projets"],
    queryFn: () => lire("/api/suivi-budgetaire/projets").then((d) => (Array.isArray(d) ? d : [])),
    staleTime: 60_000,
  });
}
function useAValiderDetail() {
  return useQuery({
    queryKey: ["circuits", "a-valider", "detail"],
    queryFn: () => lire("/api/circuits/a-valider/detail").then((d) => (Array.isArray(d) ? d : [])),
    staleTime: 30_000,
  });
}

/**
 * Dépenses soumises : le moteur dit lesquelles attendent la RAF, cette liste donne leur détail
 * (le circuit des dépenses n'a pas encore de ligne détaillée côté moteur).
 */
function useDepensesSoumises() {
  return useQuery({
    queryKey: ["depenses", "SOUMISE"],
    queryFn: () => lire("/api/depenses?statut=SOUMISE").then((d) => (Array.isArray(d) ? d : d?.content ?? [])),
    staleTime: 30_000,
  });
}

/** Ligne d'une dépense au format des lignes du moteur, avec le lien vers sa fiche. */
function avecDetailDepense(d, depenses) {
  const lien = `/finances/depenses/${d.demandeId}`;
  const x = depenses.find((dep) => dep.id === d.demandeId);
  if (!x) return { ...d, lien };
  return {
    ...d,
    lien,
    detail: {
      ref: x.numeroPiece,
      objet: x.libelle,
      demandeur: x.saisiParNom,
      projet: x.projetCode,
      montant: x.montant,
      recue: x.createdAt,
    },
  };
}

// ── Éléments communs ─────────────────────────────────────────────────────────

function Carte({ className = "", children }) {
  return <section className={`rounded-xl border border-[#e5e7eb] bg-white p-4 ${className}`}>{children}</section>;
}

function TitreCarte({ children, lien, libelleLien, droite }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-[17px] font-semibold text-[#1c2433]">{children}</h2>
      {lien && (
        <Link to={lien} className="text-[13px] font-semibold text-[#4a7c2f] underline underline-offset-2">
          {libelleLien}
        </Link>
      )}
      {droite}
    </div>
  );
}

function Pastille({ couleur, carre = true }) {
  return <span className={`inline-block h-2.5 w-2.5 shrink-0 ${carre ? "rounded-[2px]" : "rounded-full"}`} style={{ background: couleur }} />;
}

// ── 1. En-tête ───────────────────────────────────────────────────────────────

function EnTete({ periode, setPeriode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[13px] text-[#5b6678]">Espace RAF</p>
        <h1 className="text-[28px] font-bold leading-tight text-[#1c2433]">Tableau de bord</h1>
      </div>
      <div className="flex rounded-[10px] border border-[#d1d5db] bg-white p-1" role="tablist">
        {PERIODES.map((p) => (
          <button
            key={p.cle}
            type="button"
            role="tab"
            aria-selected={periode === p.cle}
            onClick={() => setPeriode(p.cle)}
            className={`rounded-[7px] px-4 py-1.5 text-[13px] font-semibold transition-colors ${
              periode === p.cle ? "bg-[#1a1a1a] text-white" : "text-[#5b6678] hover:text-[#1c2433]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
    </header>
  );
}

// ── 2. Cartes KPI ────────────────────────────────────────────────────────────

function Kpi({ libelle, valeur, ligne, couleurLigne, bande }) {
  return (
    <div
      className="rounded-xl border border-[#e5e7eb] bg-white px-4 pb-10 pt-4"
      style={{ boxShadow: `inset 0 -24px 0 ${bande}` }}
    >
      <p className="text-sm text-[#1c2433]">{libelle}</p>
      <p className="mt-1 text-[30px] font-bold leading-tight text-[#1c2433] tabular-nums">{valeur}</p>
      <p className={`mt-1 text-xs ${couleurLigne ? "font-semibold" : "text-[#5b6678]"}`} style={couleurLigne ? { color: couleurLigne } : undefined}>
        {ligne}
      </p>
    </div>
  );
}

function CartesKpi({ data, periode }) {
  const moisCourant = new Date().getMonth();
  const mois = moisDeLaPeriode(periode, moisCourant);
  const somme = (liste) => {
    if (!liste) return null;
    const valeurs = mois.map((m) => liste[m]).filter((v) => v != null);
    return valeurs.length ? valeurs.reduce((s, v) => s + Number(v), 0) : null;
  };
  const reel = data ? (somme(data.depensesReelles) ?? 0) : null;
  const prevu = data ? somme(data.depensesPrevues) : null;
  const taux = reel != null && prevu ? (reel / prevu) * 100 : null;
  const t = data?.tresorerie;
  const libellePeriode = PERIODES.find((p) => p.cle === periode).carte;
  return (
    <div className="grid grid-cols-1 gap-4 min-[768px]:grid-cols-2 min-[1200px]:grid-cols-4">
      <Kpi
        libelle="Trésorerie disponible"
        valeur={millions(t?.disponible)}
        ligne={`${t?.nombreComptes ?? TIRET} comptes · FCFA`}
        bande={C.vert}
      />
      <Kpi
        libelle={`Dépenses · ${libellePeriode}`}
        valeur={millions(reel)}
        ligne={`Taux d'exécution : ${pourcent(taux)}`}
        bande={C.vertClair}
      />
      <Kpi
        libelle="Contrats en fin de phase"
        valeur={data ? data.contrats.nombre : TIRET}
        ligne="Échéance dans les 30 jours"
        couleurLigne={C.moutarde}
        bande={C.moutarde}
      />
      <Kpi
        libelle="Avances non justifiées"
        valeur={millions(data?.avances?.nonJustifie)}
        ligne={`Dont ${millions(data?.avances?.plusDe30Jours)} depuis plus de 30 jours`}
        couleurLigne={C.rouge}
        bande={C.rouge}
      />
    </div>
  );
}

// ── 3a. À valider ────────────────────────────────────────────────────────────

export function FenetreRenvoi({ demande, onFermer }) {
  const [motif, setMotif] = useState("");
  const queryClient = useQueryClient();
  const renvoi = useMutation({
    mutationFn: () => api.post(`/api/circuits/${demande.type}/${demande.demandeId}/renvoyer`, { motif: motif.trim() }),
    onSuccess: () => {
      toast.success("Demande renvoyée");
      queryClient.invalidateQueries({ queryKey: ["circuits"] });
      queryClient.invalidateQueries({ queryKey: ["validations-raf"] });
      onFermer();
    },
    onError: (e) => toast.error(e.response?.data?.erreur ?? e.response?.data?.message ?? "Renvoi impossible"),
  });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-xl bg-white p-5">
        <h3 className="text-base font-semibold text-[#1c2433]">Renvoyer {demande.detail?.ref ?? ""}</h3>
        <label className="mt-3 block text-sm text-[#5b6678]">
          Motif
          <textarea
            value={motif}
            onChange={(e) => setMotif(e.target.value)}
            rows={3}
            className="mt-1 block w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm text-[#1c2433] focus:border-[#4a7c2f] focus:outline-none"
            autoFocus
          />
        </label>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onFermer} className="rounded-lg border border-[#d1d5db] px-3 py-1.5 text-sm text-[#1c2433]">
            Annuler
          </button>
          <button
            type="button"
            disabled={!motif.trim() || renvoi.isPending}
            onClick={() => renvoi.mutate()}
            className="rounded-lg bg-[#c0392b] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            Renvoyer
          </button>
        </div>
      </div>
    </div>
  );
}

function AValider({ demandes, chargement }) {
  const [onglet, setOnglet] = useState("SOUS_ACTIVITE");
  const [aRenvoyer, setARenvoyer] = useState(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const validation = useMutation({
    mutationFn: (d) => api.post(`/api/circuits/${d.type}/${d.demandeId}/valider`),
    onSuccess: () => {
      toast.success("Étape validée");
      queryClient.invalidateQueries({ queryKey: ["circuits"] });
      queryClient.invalidateQueries({ queryKey: ["validations-raf"] });
    },
    onError: (e) => toast.error(e.response?.data?.erreur ?? e.response?.data?.message ?? "Validation impossible"),
  });
  const lignes = demandes.filter((d) => d.type === onglet);
  const conge = onglet === "CONGE";
  const th = "px-2 py-2 text-left text-[13px] font-medium text-[#5b6678]";
  return (
    <Carte className="min-w-0">
      <TitreCarte lien="/validations" libelleLien="Tout voir">
        À valider
      </TitreCarte>
      <div className="flex flex-wrap gap-x-5 border-b border-[#e5e7eb]">
        {ONGLETS.map((o) => {
          const n = demandes.filter((d) => d.type === o.type).length;
          const actif = onglet === o.type;
          return (
            <button
              key={o.type}
              type="button"
              onClick={() => setOnglet(o.type)}
              className={`-mb-px flex items-center gap-1.5 border-b-2 pb-2 pt-1 text-[13px] font-semibold ${
                actif ? "border-[#4a7c2f] text-[#4a7c2f]" : "border-transparent text-[#5b6678] hover:text-[#1c2433]"
              }`}
            >
              {o.label}
              <span className="rounded-full bg-[#eceef1] px-1.5 text-[11px] font-semibold text-[#5b6678] tabular-nums">{n}</span>
            </button>
          );
        })}
      </div>
      <div className="max-h-[26rem] overflow-auto">
        <table className="w-full min-w-[620px] text-sm">
          <thead className="sticky top-0 z-10 bg-white">
            <tr className="border-b border-[#e5e7eb]">
              <th className={th}>Réf.</th>
              <th className={th}>Objet · demandeur</th>
              <th className={th}>Projet</th>
              <th className={`${th} text-right`}>{conge ? "Durée" : "Montant"}</th>
              <th className={th}>Reçue</th>
              <th className={th}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {lignes.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-2 py-6 text-center text-[#5b6678]">
                  {chargement ? "…" : TIRET}
                </td>
              </tr>
            ) : (
              lignes.map((d) => {
                const x = d.detail ?? {};
                const sousLigne = [x.demandeur, d.etapeFranchie].filter(Boolean).join(" · ");
                return (
                  <tr key={d.demandeId} className="border-b border-[#e5e7eb] last:border-0 align-middle">
                    <td className="px-2 py-3 text-[#5b6678] tabular-nums whitespace-nowrap">{x.ref ?? TIRET}</td>
                    <td className="px-2 py-3">
                      <p className="font-semibold leading-snug text-[#4a7c2f]">{x.objet ?? d.etapeAttendue}</p>
                      {sousLigne && <p className="text-xs leading-snug text-[#5b6678]">{sousLigne}</p>}
                    </td>
                    <td className="px-2 py-3 text-[#1c2433]">{x.projet ?? TIRET}</td>
                    <td className="px-2 py-3 text-right font-semibold text-[#1c2433] tabular-nums whitespace-nowrap">
                      {conge ? (x.dureeJours != null ? `${x.dureeJours} j` : TIRET) : francs(x.montant)}
                    </td>
                    <td className="px-2 py-3 text-[#5b6678] whitespace-nowrap">{ilYA(x.recue)}</td>
                    <td className="px-2 py-3">
                      {!d.branche && d.lien && (
                        <button
                          type="button"
                          onClick={() => navigate(d.lien, { state: { retour: { to: "/", label: "Accueil" } } })}
                          className="rounded-lg border border-[#d1d5db] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#1c2433] hover:bg-gray-50"
                        >
                          Examiner
                        </button>
                      )}
                      {d.branche && (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={validation.isPending}
                            onClick={() => validation.mutate(d)}
                            className="rounded-lg bg-[#4a7c2f] px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-[#3f6a28] disabled:opacity-60"
                          >
                            Valider
                          </button>
                          <button
                            type="button"
                            onClick={() => setARenvoyer(d)}
                            className="rounded-lg border border-[#d1d5db] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#c0392b] hover:bg-gray-50"
                          >
                            Renvoyer
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {aRenvoyer && <FenetreRenvoi demande={aRenvoyer} onFermer={() => setARenvoyer(null)} />}
    </Carte>
  );
}

// ── 3b. Alertes et échéances ─────────────────────────────────────────────────

function Alertes({ alertes }) {
  return (
    <Carte className="min-w-0">
      <TitreCarte>Alertes et échéances</TitreCarte>
      {alertes?.length ? (
        <ul className="space-y-2">
          {alertes.slice(0, 5).map((a, i) => {
            const e = ETIQUETTES[a.type] ?? ETIQUETTES.RAPPORT;
            return (
              <li key={i} className="flex gap-3 rounded-lg bg-[#f5f6f8] p-2.5">
                <span
                  className="mt-0.5 h-fit w-[76px] shrink-0 rounded-full py-0.5 text-center text-[11px] font-semibold"
                  style={{ background: e.fond, color: e.texte }}
                >
                  {e.label}
                </span>
                <div className="min-w-0">
                  <p className="text-sm leading-snug text-[#1c2433]">{a.texte}</p>
                  <p className="text-xs text-[#5b6678]">{a.detail}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-[#5b6678]">{TIRET}</p>
      )}
    </Carte>
  );
}

// ── 4a. Consommation budgétaire ──────────────────────────────────────────────

const ECART_ALERTE = 20;

function Barre({ consomme, avancement, hauteur }) {
  const enAlerte = consomme != null && avancement != null && consomme - avancement > ECART_ALERTE;
  return (
    <div className="relative mt-1 rounded-full bg-[#e5e7eb]" style={{ height: hauteur }}>
      {consomme != null && (
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.min(100, Math.max(0, consomme))}%`, background: enAlerte ? C.rouge : C.vert }}
        />
      )}
      {avancement != null && (
        <span
          className="absolute w-[2px] -translate-x-1/2 bg-[#1a1a1a]"
          style={{ left: `${Math.min(100, Math.max(0, avancement))}%`, top: -3, bottom: -3 }}
        />
      )}
    </div>
  );
}

function regrouperParProgramme(lignes) {
  const groupes = new Map();
  for (const p of lignes) {
    const cle = p.programmeId ?? "sans";
    if (!groupes.has(cle)) {
      groupes.set(cle, { id: cle, code: p.programmeCode, titre: p.programmeTitre, projets: [] });
    }
    groupes.get(cle).projets.push(p);
  }
  return [...groupes.values()].map((g) => {
    const avecBudget = g.projets.filter((p) => p.budget != null && Number(p.budget) > 0);
    const budget = avecBudget.length ? avecBudget.reduce((s, p) => s + Number(p.budget), 0) : null;
    const depense = avecBudget.length ? avecBudget.reduce((s, p) => s + Number(p.depense ?? 0), 0) : null;
    const ponderes = avecBudget.filter((p) => p.avancement != null);
    const poids = ponderes.reduce((s, p) => s + Number(p.budget), 0);
    const avancement = poids ? ponderes.reduce((s, p) => s + Number(p.avancement) * Number(p.budget), 0) / poids : null;
    return { ...g, budget, depense, consomme: budget ? (depense / budget) * 100 : null, avancement };
  });
}

function Consommation({ lignes, chargement }) {
  const programmes = useMemo(() => regrouperParProgramme(lignes), [lignes]);
  const [replies, setReplies] = useState({});
  const couleurPct = (c, a) => (c != null && a != null && c - a > ECART_ALERTE ? C.rouge : C.vert);
  return (
    <Carte className="min-w-0">
      <TitreCarte lien="/finances/budgets" libelleLien="Suivi budgétaire">
        Consommation budgétaire
      </TitreCarte>
      {programmes.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#5b6678]">{chargement ? "…" : TIRET}</p>
      ) : (
        <div className="space-y-5">
          {programmes.map((g) => {
            const replie = replies[g.id];
            return (
              <div key={g.id}>
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() => setReplies((r) => ({ ...r, [g.id]: !r[g.id] }))}
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#d1d5db] text-[10px] text-[#1c2433]"
                    aria-label={replie ? "Déplier" : "Replier"}
                  >
                    {replie ? "▸" : "▾"}
                  </button>
                  <p className="min-w-0 flex-1 text-sm font-semibold leading-snug text-[#1c2433]">
                    {[g.code, g.titre].filter(Boolean).join(" ") || TIRET}
                  </p>
                  <p className="shrink-0 text-[13px] text-[#5b6678] tabular-nums">
                    {millions(g.depense)} / {millions(g.budget)} ·{" "}
                    <span className="font-semibold" style={{ color: couleurPct(g.consomme, g.avancement) }}>
                      {pourcent(g.consomme)}
                    </span>
                  </p>
                </div>
                <Barre consomme={g.consomme} avancement={g.avancement} hauteur={8} />
                {!replie && (
                  <div className="mt-3 space-y-2.5 pl-7">
                    {g.projets.map((p) => {
                      const c = p.budget && Number(p.budget) > 0 && p.depense != null ? (Number(p.depense) / Number(p.budget)) * 100 : null;
                      const a = p.avancement == null ? null : Number(p.avancement);
                      return (
                        <div key={p.projetId}>
                          <div className="flex items-baseline gap-3 text-[13px]">
                            <span className="min-w-0 flex-1 truncate text-[#1c2433]" title={p.titre}>{p.titre}</span>
                            <span className="flex min-w-0 max-w-[45%] items-baseline text-[#5b6678] tabular-nums">
                              <span className="min-w-0 truncate" title={p.bailleurs?.join(", ")}>{p.bailleurs?.[0] ?? TIRET}</span>
                              <span className="shrink-0 whitespace-pre">
                                {" · "}
                                <span className="font-semibold" style={{ color: couleurPct(c, a) }}>
                                  {pourcent(c)}
                                </span>
                                {" / "}
                                {pourcent(a)}
                              </span>
                            </span>
                          </div>
                          <Barre consomme={c} avancement={a} hauteur={4} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="mt-5 flex items-center gap-5 text-[13px] text-[#5b6678]">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-4 rounded-full" style={{ background: C.vert }} />
          Consommé
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-[2px] bg-[#1a1a1a]" />
          Avancement réel
        </span>
      </div>
    </Carte>
  );
}

// ── 4b. Dépenses mensuelles ──────────────────────────────────────────────────

function DepensesMensuelles({ data, periode }) {
  const moisCourant = new Date().getMonth();
  const mois = moisDeLaCourbe(periode, moisCourant);
  const points = mois.map((m) => {
    const reel = data?.depensesReelles?.[m];
    const prevu = data?.depensesPrevues?.[m];
    return {
      mois: MOIS[m],
      reel: data && m <= moisCourant ? Number(reel ?? 0) / 1_000_000 : null,
      prevu: data ? Number(prevu ?? 0) / 1_000_000 : null,
    };
  });
  const max = Math.max(0, ...points.flatMap((p) => [p.reel ?? 0, p.prevu ?? 0]));
  const haut = Math.max(40, Math.ceil(max / 10) * 10);
  const graduations = Array.from({ length: haut / 10 + 1 }, (_, i) => i * 10);
  return (
    <Carte className="min-w-0">
      <TitreCarte
        droite={
          <span className="flex items-center gap-4 text-[13px] text-[#5b6678]">
            <span className="flex items-center gap-1.5">
              <span className="h-[2px] w-4" style={{ background: C.vert }} />
              Réel
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed" style={{ borderColor: C.moutarde }} />
              Prévu
            </span>
          </span>
        }
      >
        Dépenses mensuelles (M FCFA)
      </TitreCarte>
      <div className="h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
            <CartesianGrid vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey="mois" tick={{ fontSize: 11, fill: C.gris }} axisLine={{ stroke: "#d1d5db" }} tickLine={false} />
            <YAxis domain={[0, haut]} ticks={graduations} tick={{ fontSize: 11, fill: C.gris }} axisLine={false} tickLine={false} />
            <Line type="linear" dataKey="prevu" stroke={C.moutarde} strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
            <Line type="linear" dataKey="reel" stroke={C.vert} strokeWidth={2} dot={false} isAnimationActive={false} connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Carte>
  );
}

// ── 5a. Fonds par bailleur ───────────────────────────────────────────────────

function FondsParBailleur({ fonds }) {
  const total = (fonds ?? []).reduce((s, f) => s + Number(f.montant ?? 0), 0);
  let autre = 0;
  const parts = (fonds ?? []).map((f) => ({
    nom: f.bailleur,
    valeur: Number(f.montant ?? 0),
    couleur: COULEURS_BAILLEURS[(f.bailleur ?? "").toUpperCase()] ?? AUTRES_COULEURS[autre++ % AUTRES_COULEURS.length],
  }));
  return (
    <Carte className="min-w-0">
      <TitreCarte>Fonds par bailleur</TitreCarte>
      <div className="h-[120px] w-[120px]">
        {total > 0 ? (
          <PieChart width={120} height={120}>
            <Pie data={parts} dataKey="valeur" innerRadius={38} outerRadius={60} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
              {parts.map((p) => (
                <Cell key={p.nom} fill={p.couleur} />
              ))}
            </Pie>
          </PieChart>
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-full border-[22px] border-[#e5e7eb] text-sm text-[#5b6678]">
            {TIRET}
          </div>
        )}
      </div>
      <ul className="mt-4 space-y-1.5 text-[13px] text-[#1c2433]">
        {parts.length ? (
          parts.map((p) => (
            <li key={p.nom} className="flex items-center gap-2">
              <Pastille couleur={p.couleur} />
              <span>
                {p.nom} · {Math.round((p.valeur / total) * 100)} %
              </span>
            </li>
          ))
        ) : (
          <li className="text-[#5b6678]">{TIRET}</li>
        )}
      </ul>
    </Carte>
  );
}

// ── 5b. Ressources humaines ──────────────────────────────────────────────────

function EtiquettePart({ cx, cy, midAngle, innerRadius, outerRadius, valeur, pct }) {
  const r = innerRadius + (outerRadius - innerRadius) * (pct >= 50 ? 0.45 : 0.72);
  const angle = (-midAngle * Math.PI) / 180;
  const x = cx + r * Math.cos(angle);
  const y = cy + r * Math.sin(angle);
  return (
    <text x={x} y={y} fill="#fff" textAnchor="middle" fontFamily="Inter Variable, Inter, sans-serif">
      <tspan x={x} dy="-0.1em" fontSize={13} fontWeight={700}>
        {valeur}
      </tspan>
      <tspan x={x} dy="1.15em" fontSize={10} fontWeight={600}>
        {pct} %
      </tspan>
    </text>
  );
}

function RessourcesHumaines({ effectif }) {
  const enPoste = effectif?.enPoste;
  const enConge = effectif?.enConge;
  const total = (enPoste ?? 0) + (enConge ?? 0);
  const parts = [
    { nom: "En poste", valeur: enPoste ?? 0, couleur: C.vert },
    { nom: "En congé aujourd'hui", valeur: enConge ?? 0, couleur: C.moutarde },
  ];
  const visibles = parts.filter((p) => p.valeur > 0);
  return (
    <Carte className="min-w-0">
      <TitreCarte>Ressources humaines</TitreCarte>
      <div className="flex flex-wrap items-center gap-5">
        <div className="h-[170px] w-[170px] shrink-0">
          {total > 0 ? (
            <PieChart width={170} height={170}>
              <Pie
                data={visibles}
                dataKey="valeur"
                outerRadius={84}
                startAngle={90}
                endAngle={-270}
                stroke="#fff"
                strokeWidth={visibles.length > 1 ? 2 : 0}
                isAnimationActive={false}
                labelLine={false}
                label={(props) => (
                  <EtiquettePart {...props} valeur={props.payload.valeur} pct={Math.round((props.payload.valeur / total) * 100)} />
                )}
              >
                {visibles.map((p) => (
                  <Cell key={p.nom} fill={p.couleur} />
                ))}
              </Pie>
            </PieChart>
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-full bg-[#e5e7eb] text-sm text-[#5b6678]">{TIRET}</div>
          )}
        </div>
        <ul className="space-y-2 text-[13px] text-[#1c2433]">
          {parts.map((p) => (
            <li key={p.nom} className="flex items-center gap-2">
              <Pastille couleur={p.couleur} />
              <span>
                {p.nom} · <span className="font-semibold">{effectif ? p.valeur : TIRET}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <Link to="/rh/employes" className="mt-3 inline-block text-[13px] font-semibold text-[#4a7c2f] underline underline-offset-2">
        Employés
      </Link>
    </Carte>
  );
}

// ── 5c. Trésorerie par compte ────────────────────────────────────────────────

function TresorerieParCompte({ tresorerie }) {
  const comptes = (tresorerie?.comptes ?? []).map((c, i) => ({
    nom: c.nom,
    m: c.solde == null ? null : Number(c.solde) / 1_000_000,
    couleur: couleurCompte(i),
  }));
  const max = Math.max(0, ...comptes.map((c) => c.m ?? 0));
  const haut = Math.max(50, Math.ceil(max / 10) * 10);
  const graduations = Array.from({ length: haut / 10 + 1 }, (_, i) => i * 10);
  // Repère SVG : zone de tracé de 40 à 300 en x, de 16 à 156 en y.
  const X0 = 34;
  const X1 = 300;
  const Y0 = 156;
  const Y1 = 18;
  const y = (v) => Y0 - (v / haut) * (Y0 - Y1);
  const pas = comptes.length ? (X1 - X0) / comptes.length : 0;
  const largeur = 36;
  return (
    <Carte className="min-w-0">
      <TitreCarte droite={<span className="text-sm font-bold text-[#1c2433] tabular-nums">{millions(tresorerie?.disponible)}</span>}>
        Trésorerie par compte
      </TitreCarte>
      <svg viewBox="0 0 310 180" className="w-full" role="img" aria-label="Trésorerie par compte">
        <text x={2} y={9} fontSize={8} fill={C.gris}>
          M FCFA
        </text>
        {graduations.map((g) => (
          <g key={g}>
            <line x1={X0} x2={X1} y1={y(g)} y2={y(g)} stroke="#e5e7eb" strokeWidth={0.8} />
            <text x={X0 - 6} y={y(g) + 3} fontSize={8} fill={C.gris} textAnchor="end">
              {g}
            </text>
          </g>
        ))}
        <line x1={X0} x2={X0} y1={Y1 - 4} y2={Y0} stroke="#9ca3af" strokeWidth={0.8} />
        <line x1={X0} x2={X1} y1={Y0} y2={Y0} stroke="#9ca3af" strokeWidth={0.8} />
        {comptes.map((c, i) => {
          const cx = X0 + pas * i + pas / 2;
          const hauteur = c.m == null ? 0 : Y0 - y(c.m);
          return (
            <g key={c.nom}>
              <rect x={cx - largeur / 2} y={Y0 - hauteur} width={largeur} height={hauteur} rx={2} fill={c.couleur} />
              <text x={cx} y={Y0 - hauteur - 4} fontSize={9} fontWeight={700} fill={C.encre} textAnchor="middle">
                {c.m == null ? TIRET : `${nombre(c.m, 1)} M`}
              </text>
              <text x={cx} y={Y0 + 12} fontSize={9} fill={C.encre} textAnchor="middle">
                {c.nom}
              </text>
            </g>
          );
        })}
        {comptes.length === 0 && (
          <text x={(X0 + X1) / 2} y={(Y0 + Y1) / 2} fontSize={12} fill={C.gris} textAnchor="middle">
            {TIRET}
          </text>
        )}
      </svg>
      <p className="mt-2 text-xs text-[#5b6678]">Dernier rapprochement bancaire : {jourFr(tresorerie?.dernierRapprochement)}</p>
    </Carte>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function TableauDeBordRAF() {
  const [periode, setPeriode] = useState("mois");
  const tableau = useTableau();
  const budgets = useBudgets();
  const aValider = useAValiderDetail();
  const depensesSoumises = useDepensesSoumises();
  const data = tableau.data;
  const demandes = (aValider.data ?? [])
    .filter((d) => ONGLETS.some((o) => o.type === d.type))
    .map((d) => (d.type === "DEPENSE" ? avecDetailDepense(d, depensesSoumises.data ?? []) : d));

  return (
    <div className="font-inter -m-4 min-h-full space-y-4 bg-[#f5f6f8] p-4 text-[#1c2433] lg:-m-6 lg:p-6">
      <EnTete periode={periode} setPeriode={setPeriode} />
      <CartesKpi data={data} periode={periode} />
      <div className="grid grid-cols-1 items-start gap-4 min-[768px]:grid-cols-2 min-[1200px]:grid-cols-[3fr_2fr]">
        <AValider demandes={demandes} chargement={aValider.isLoading} />
        <Alertes alertes={data?.alertes} />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 min-[768px]:grid-cols-2">
        <Consommation lignes={budgets.data ?? []} chargement={budgets.isLoading} />
        <DepensesMensuelles data={data} periode={periode} />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 min-[768px]:grid-cols-2 min-[1200px]:grid-cols-3">
        <FondsParBailleur fonds={data?.fondsParBailleur} />
        <RessourcesHumaines effectif={data?.effectif} />
        <TresorerieParCompte tresorerie={data?.tresorerie} />
      </div>
    </div>
  );
}
