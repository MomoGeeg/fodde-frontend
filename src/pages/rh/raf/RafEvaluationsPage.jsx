// Page Évaluations de l'espace RAF (maquette du 09/12/2026).
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { C, TIRET } from "@/lib/tresorerieFormats";
import { messageErreur, useEnregistrerEvaluation, useEvaluationsRaf, useNouvelleCampagne } from "@/api/rhRaf";
import { Avatar, BoutonPrincipal, Chargement, EnTetePage, GrilleKpi, Kpi, Pastille } from "./commun";
import { dateFr, nomComplet } from "./formats";

const STATUTS = {
  A_PLANIFIER: { label: "À planifier", fond: "#eef1f5", texte: "#5b6678" },
  PLANIFIEE: { label: "Planifiée", fond: "#e3eef1", texte: "#2c5f6d" },
  EN_RETARD: { label: "En retard", fond: "#f8e3e0", texte: "#a33a2b" },
  REALISEE: { label: "Réalisée", fond: "#e8f0e3", texte: "#3d6726" },
};
const ORDRE = ["EN_RETARD", "PLANIFIEE", "A_PLANIFIER", "REALISEE"];
const ONGLETS = [
  { cle: null, label: "Toutes" },
  { cle: "A_PLANIFIER", label: "À planifier" },
  { cle: "PLANIFIEE", label: "Planifiées" },
  { cle: "EN_RETARD", label: "En retard" },
  { cle: "REALISEE", label: "Réalisées" },
];

const note = (n) => (n == null ? TIRET : Number(n).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const CHAMP = "mt-1 h-10 w-full rounded-lg border border-[#d6dce5] bg-white px-3 text-sm outline-none focus:border-[#4a7c2f]";
const BOUTON_CONTOUR = "h-8 rounded-lg border border-[#d6dce5] bg-white px-3 text-[13px] font-semibold hover:bg-[#f5f6f8]";

// ── Fenêtres ─────────────────────────────────────────────────────────────────

function Modale({ titre, sousTitre, erreur, libelle, envoi, fermer, soumettre, children }) {
  useEffect(() => {
    const echap = (e) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [fermer]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,26,26,0.25)] p-4" onMouseDown={(e) => e.target === e.currentTarget && fermer()}>
      <form
        role="dialog"
        aria-modal="true"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          soumettre();
        }}
        className="w-full max-w-[420px] rounded-xl bg-white p-5 font-inter text-[#1c2433]"
      >
        <p className="text-base font-bold">{titre}</p>
        {sousTitre && <p className="mt-1 text-[13px] text-[#5b6678]">{sousTitre}</p>}
        <div className="mt-4 space-y-3">{children}</div>
        {erreur && <p role="alert" className="mt-2 text-xs font-semibold text-[#a33a2b]">{erreur}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={fermer} className="h-10 rounded-[10px] border border-[#d6dce5] bg-white px-4 text-sm font-semibold hover:bg-[#f5f6f8]">
            Annuler
          </button>
          <button type="submit" disabled={envoi} className="h-10 rounded-[10px] bg-[#4a7c2f] px-4 text-sm font-bold text-white hover:bg-[#3f6a28] disabled:opacity-60">
            {libelle}
          </button>
        </div>
      </form>
    </div>
  );
}

function Planifier({ evaluation: ev, evaluateurs, aujourdhui, fermer }) {
  const enregistrer = useEnregistrerEvaluation();
  const [evaluateurId, setEvaluateurId] = useState(ev.evaluateurId ?? "");
  const [datePrevue, setDatePrevue] = useState(ev.statut === "EN_RETARD" ? "" : ev.datePrevue ?? "");
  const [erreur, setErreur] = useState(null);
  const replanifier = ev.statut !== "A_PLANIFIER";

  const soumettre = () => {
    if (!evaluateurId) return setErreur("Choisissez l'évaluateur");
    if (!datePrevue) return setErreur("Indiquez la date prévue");
    if (datePrevue < aujourdhui) return setErreur("La date prévue est déjà passée");
    enregistrer.mutate(
      { id: ev.id, action: "planifier", evaluateurId, datePrevue },
      { onSuccess: fermer, onError: (err) => setErreur(messageErreur(err, "Impossible de planifier cette évaluation")) },
    );
  };

  return (
    <Modale
      titre={`${replanifier ? "Replanifier" : "Planifier"} l'évaluation de ${nomComplet(ev)}`}
      sousTitre={ev.statut === "EN_RETARD" ? `Date prévue dépassée : ${dateFr(ev.datePrevue)}` : ev.poste}
      erreur={erreur}
      libelle={replanifier ? "Enregistrer" : "Planifier"}
      envoi={enregistrer.isPending}
      fermer={fermer}
      soumettre={soumettre}
    >
      <label className="block text-[13px] font-semibold">
        Évaluateur
        <select value={evaluateurId} onChange={(e) => (setEvaluateurId(e.target.value), setErreur(null))} className={CHAMP}>
          <option value="">Choisir</option>
          {evaluateurs.map((u) => (
            <option key={u.id} value={u.id}>{u.nom}</option>
          ))}
        </select>
      </label>
      <label className="block text-[13px] font-semibold">
        Date prévue
        <input type="date" value={datePrevue} onChange={(e) => (setDatePrevue(e.target.value), setErreur(null))} className={CHAMP} />
      </label>
    </Modale>
  );
}

function Noter({ evaluation: ev, fermer }) {
  const enregistrer = useEnregistrerEvaluation();
  const [valeur, setValeur] = useState("");
  const [commentaires, setCommentaires] = useState("");
  const [erreur, setErreur] = useState(null);

  const soumettre = () => {
    const n = Number(valeur.replace(",", "."));
    if (valeur.trim() === "" || Number.isNaN(n) || n < 0 || n > 5) return setErreur("La note va de 0 à 5");
    enregistrer.mutate(
      { id: ev.id, action: "realiser", note: n, commentaires: commentaires.trim() || null },
      { onSuccess: fermer, onError: (err) => setErreur(messageErreur(err, "Impossible d'enregistrer la note")) },
    );
  };

  return (
    <Modale
      titre={`Évaluation de ${nomComplet(ev)}`}
      sousTitre={`${ev.evaluateur ?? TIRET} · ${dateFr(ev.datePrevue)}`}
      erreur={erreur}
      libelle="Enregistrer la note"
      envoi={enregistrer.isPending}
      fermer={fermer}
      soumettre={soumettre}
    >
      <label className="block text-[13px] font-semibold">
        Note sur 5
        <input inputMode="decimal" value={valeur} onChange={(e) => (setValeur(e.target.value), setErreur(null))} className={`${CHAMP} w-28`} />
      </label>
      <label className="block text-[13px] font-semibold">
        Commentaires
        <textarea
          rows={3}
          value={commentaires}
          onChange={(e) => setCommentaires(e.target.value)}
          className="mt-1 w-full rounded-lg border border-[#d6dce5] px-3 py-2 text-sm font-normal outline-none focus:border-[#4a7c2f]"
        />
      </label>
    </Modale>
  );
}

function NouvelleCampagne({ annees, choisir, fermer }) {
  const creer = useNouvelleCampagne();
  const suivante = String((annees.length ? Math.max(...annees) : new Date().getFullYear() - 1) + 1);
  const [annee, setAnnee] = useState(suivante);
  const [cloture, setCloture] = useState(`${suivante}-12-31`);
  const [erreur, setErreur] = useState(null);

  const soumettre = () => {
    if (!/^\d{4}$/.test(annee)) return setErreur("Indiquez l'année");
    if (!cloture) return setErreur("Indiquez la date de clôture");
    creer.mutate(
      { annee: Number(annee), dateCloture: cloture },
      {
        onSuccess: () => {
          choisir(Number(annee));
          fermer();
        },
        onError: (err) => setErreur(messageErreur(err, "Impossible de créer la campagne")),
      },
    );
  };

  return (
    <Modale titre="Nouvelle campagne" erreur={erreur} libelle="Créer" envoi={creer.isPending} fermer={fermer} soumettre={soumettre}>
      <label className="block text-[13px] font-semibold">
        Année
        <input inputMode="numeric" value={annee} onChange={(e) => (setAnnee(e.target.value), setErreur(null))} className={`${CHAMP} w-28`} />
      </label>
      <label className="block text-[13px] font-semibold">
        Date de clôture
        <input type="date" value={cloture} onChange={(e) => (setCloture(e.target.value), setErreur(null))} className={CHAMP} />
      </label>
    </Modale>
  );
}

// ── Blocs ────────────────────────────────────────────────────────────────────

function Avancement({ services, cloture }) {
  return (
    <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[17px] font-bold leading-tight">Avancement par service</h2>
        <p className="w-[100px] shrink-0 text-xs text-[#5b6678]">Clôture : {dateFr(cloture)}</p>
      </div>
      <div className="mt-3 space-y-3.5">
        {services.map((s) => {
          const part = s.prevues ? s.realisees / s.prevues : 0;
          return (
            <div key={s.service}>
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span>{s.service}</span>
                <span className="text-[#5b6678] tabular-nums">
                  <span className="font-bold text-[#1c2433]">{s.realisees}</span> / {s.prevues}
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-[#eef1f5]">
                <div className="h-2 rounded-full" style={{ width: `${Math.round(part * 100)}%`, background: part < 0.5 ? C.moutarde : C.vert }} />
              </div>
            </div>
          );
        })}
        {services.length === 0 && <p className="py-4 text-center text-[13px] text-[#5b6678]">Aucune évaluation</p>}
      </div>
    </section>
  );
}

function Liste({ evaluations, agir }) {
  const [onglet, setOnglet] = useState(null);
  const comptes = useMemo(() => {
    const c = { null: evaluations.length };
    evaluations.forEach((e) => (c[e.statut] = (c[e.statut] ?? 0) + 1));
    return c;
  }, [evaluations]);
  const lignes = useMemo(
    () =>
      evaluations
        .filter((e) => !onglet || e.statut === onglet)
        .sort(
          (a, b) =>
            ORDRE.indexOf(a.statut) - ORDRE.indexOf(b.statut) ||
            (a.statut === "REALISEE" ? (b.datePrevue ?? "").localeCompare(a.datePrevue ?? "") : (a.datePrevue ?? "9").localeCompare(b.datePrevue ?? "9")) ||
            nomComplet(a).localeCompare(nomComplet(b), "fr"),
        ),
    [evaluations, onglet],
  );

  return (
    <section className="min-w-0 rounded-xl border border-[#e5e7eb] bg-white p-4">
      <div role="tablist" className="flex flex-wrap gap-x-6 border-b border-[#eef1f5]">
        {ONGLETS.map((o) => {
          const actif = onglet === o.cle;
          const retard = o.cle === "EN_RETARD";
          return (
            <button
              key={o.label}
              type="button"
              role="tab"
              aria-selected={actif}
              onClick={() => setOnglet(o.cle)}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 pb-2.5 pt-1 text-sm ${
                actif ? "border-[#4a7c2f] font-bold text-[#4a7c2f]" : "border-transparent text-[#1c2433] hover:text-[#4a7c2f]"
              }`}
            >
              {o.label}
              <span
                className="rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums"
                style={retard ? { background: "#f8e3e0", color: "#a33a2b" } : actif ? { background: "#e8f0e3", color: "#3d6726" } : { background: "#eef1f5", color: "#5b6678" }}
              >
                {comptes[o.cle] ?? 0}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 max-h-[540px] overflow-auto">
        <table className="w-full min-w-[700px] text-[13px]">
          <thead className="sticky top-0 z-10 bg-white">
            <tr className="border-b border-[#f0f2f6] text-left text-[#5b6678]">
              <th className="px-1.5 py-2 font-medium">Employé</th>
              <th className="px-1.5 py-2 font-medium">Évaluateur</th>
              <th className="w-[100px] px-1.5 py-2 font-medium">Date prévue</th>
              <th className="w-[100px] px-1.5 py-2 font-medium">Statut</th>
              <th className="w-[64px] px-1.5 py-2 text-right font-medium">Note</th>
              <th className="w-[84px] px-1.5 py-2" />
            </tr>
          </thead>
          <tbody>
            {lignes.map((e) => {
              const s = STATUTS[e.statut] ?? STATUTS.A_PLANIFIER;
              return (
                <tr key={e.id} className="border-b border-[#f0f2f6] last:border-0">
                  <td className="px-1.5 py-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar personne={e} />
                      <div className="min-w-0">
                        <p className="font-semibold leading-tight">{nomComplet(e)}</p>
                        <p className="text-xs text-[#5b6678]">{e.poste ?? TIRET}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2">{e.evaluateur ?? TIRET}</td>
                  <td className={`px-1.5 py-2 tabular-nums ${e.statut === "EN_RETARD" ? "font-bold text-[#a33a2b]" : "text-[#5b6678]"}`}>
                    {dateFr(e.datePrevue)}
                  </td>
                  <td className="px-1.5 py-2">
                    <Pastille fond={s.fond} texte={s.texte}>{s.label}</Pastille>
                  </td>
                  <td className="px-1.5 py-2 text-right font-bold tabular-nums">{e.note == null ? TIRET : `${note(e.note)} / 5`}</td>
                  <td className="px-1.5 py-2 text-right">
                    {e.statut === "A_PLANIFIER" ? (
                      <button type="button" onClick={() => agir("planifier", e)} className="h-8 rounded-lg bg-[#4a7c2f] px-3 text-[13px] font-bold text-white hover:bg-[#3f6a28]">
                        Planifier
                      </button>
                    ) : e.statut === "EN_RETARD" ? (
                      <button type="button" onClick={() => agir("planifier", e)} className={BOUTON_CONTOUR}>Relancer</button>
                    ) : (
                      <button type="button" onClick={() => agir(e.statut === "REALISEE" ? "fiche" : "noter", e)} className={BOUTON_CONTOUR}>
                        Ouvrir
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {lignes.length === 0 && (
              <tr>
                <td colSpan={6} className="px-1.5 py-6 text-center text-[#5b6678]">Aucune évaluation</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function RafEvaluationsPage() {
  const navigate = useNavigate();
  const [annee, setAnnee] = useState(null);
  const { data, isLoading, isError } = useEvaluationsRaf(annee);
  const [fenetre, setFenetre] = useState(null); // { type, evaluation }
  const kpi = data?.kpi;
  const campagne = data?.campagne;
  const fermer = () => setFenetre(null);

  const agir = (type, evaluation) => (type === "fiche" ? navigate(`/rh/employes/${evaluation.employeId}`) : setFenetre({ type, evaluation }));

  return (
    <div className="font-inter -m-4 min-h-full space-y-4 bg-[#f5f6f8] p-4 text-[#1c2433] lg:-m-6 lg:px-8 lg:py-7">
      <EnTetePage page="Évaluations" titre="Évaluations">
        <div className="flex items-center gap-2">
          {data?.annees?.length > 0 && (
            <select
              aria-label="Campagne"
              value={campagne?.annee ?? ""}
              onChange={(e) => setAnnee(Number(e.target.value))}
              className="h-11 rounded-[10px] border border-[#d6dce5] bg-white px-4 text-sm font-semibold outline-none focus:border-[#4a7c2f]"
            >
              {data.annees.map((a) => (
                <option key={a} value={a}>Campagne {a}</option>
              ))}
            </select>
          )}
          <BoutonPrincipal onClick={() => setFenetre({ type: "campagne" })}>+ Nouvelle campagne</BoutonPrincipal>
        </div>
      </EnTetePage>

      {isLoading || isError || !data ? (
        <Chargement erreur={isError} />
      ) : (
        <>
          <GrilleKpi>
            <Kpi libelle="Évaluations prévues" valeur={kpi.prevues} note={campagne ? `Campagne ${campagne.annee}` : TIRET} bande={C.bleuGris} />
            <Kpi
              libelle="Réalisées"
              valeur={kpi.realisees}
              note={kpi.prevues ? `${Math.round((kpi.realisees / kpi.prevues) * 100)} % de la campagne` : TIRET}
              bande={C.vert}
            />
            <Kpi libelle="En retard" valeur={kpi.enRetard} note="Date prévue dépassée" couleurNote={C.rouge} bande={C.rouge} />
            <Kpi
              libelle="Note moyenne"
              valeur={kpi.moyenne == null ? TIRET : `${note(kpi.moyenne)} / 5`}
              note={`Sur ${kpi.notees} évaluation${kpi.notees > 1 ? "s" : ""}`}
              bande={C.moutarde}
            />
          </GrilleKpi>

          <div className="grid grid-cols-1 items-start gap-4 min-[1200px]:grid-cols-[1fr_2.4fr]">
            <Avancement services={data.services} cloture={campagne?.dateCloture} />
            <Liste key={campagne?.id} evaluations={data.evaluations} agir={agir} />
          </div>
        </>
      )}

      {fenetre?.type === "planifier" && (
        <Planifier evaluation={fenetre.evaluation} evaluateurs={data.evaluateurs} aujourdhui={data.aujourdhui} fermer={fermer} />
      )}
      {fenetre?.type === "noter" && <Noter evaluation={fenetre.evaluation} fermer={fermer} />}
      {fenetre?.type === "campagne" && <NouvelleCampagne annees={data?.annees ?? []} choisir={setAnnee} fermer={fermer} />}
    </div>
  );
}
