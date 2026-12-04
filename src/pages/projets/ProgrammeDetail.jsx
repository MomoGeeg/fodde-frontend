import { Link, useNavigate, useParams } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { useState } from "react";
import { Pencil, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import api from "@/api/axios";
import { useBailleurs } from "@/api/bailleurs";
import { useProjets } from "@/api/budgets";
import {
  STATUTS_PROGRAMME,
  useProgramme,
  usePersonnesCoordination,
  usePilotageProgramme,
  useSoumettreProgramme,
  useValiderProgramme,
} from "@/api/programmes";
import BarreProgres from "@/components/shared/BarreProgres";
import { avancementAttendu, avancementReel, consommation, useIndicateursDesProjets } from "@/lib/avancement";
import { messageErreur } from "@/lib/erreurs";
import { montant } from "@/lib/format";
import useAuthStore from "@/stores/auth.store";

// Fiche de lecture d'un programme : pilotage, projets, financement et description.
const CARTE = "rounded-xl border border-[#e5e7eb] bg-white p-5";
const TITRE = "text-base font-semibold text-[#1a1a1a]";
const BOUTON = "flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold";

const PASTILLE = {
  BROUILLON: "bg-[#eef0f4] text-[#4d5649]",
  EN_VALIDATION: "bg-[#fdf0e1] text-[#8a4b0f]",
  EN_COURS: "bg-[#e8f2e1] text-[#3d6726]",
  CLOTURE: "bg-[#eef0f4] text-[#4d5649]",
};

const STATUT_PROJET = {
  bonne: { libelle: "En bonne voie", classe: "bg-[#e8f2e1] text-[#3d6726]" },
  surveiller: { libelle: "À surveiller", classe: "bg-[#fdf0e1] text-[#8a4b0f]" },
  retard: { libelle: "En retard", classe: "bg-[#fbe9e7] text-[#c0392b]" },
  sans: { libelle: "Sans indicateur", classe: "bg-[#eef0f4] text-[#5b6678]" },
};

/** Statut calculé d'un projet : écart attendu moins réel, en points. */
function statutProjet(reel, attendu) {
  if (reel == null || attendu == null) return "sans";
  const ecart = attendu - reel;
  if (ecart < 10) return "bonne";
  if (ecart <= 25) return "surveiller";
  return "retard";
}


const pct = (n) => (n == null ? "Non renseigné" : `${Math.round(n)} %`);

function Chiffre({ titre, valeur, detail, bande }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
      <div className="p-4">
        <p className="text-[13px] font-medium text-[#5b6678]">{titre}</p>
        <p className="mt-1 text-[26px] font-semibold tracking-tight text-[#1a1a1a] tabular-nums">{valeur}</p>
        {detail && <p className="mt-0.5 text-xs text-[#5b6678]">{detail}</p>}
      </div>
      <div className="h-5" style={{ background: bande }} />
    </div>
  );
}

const MOIS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
const STATUT_RAPPORT = {
  A_PRODUIRE: { libelle: "À produire", classe: "bg-[#fdf0e1] text-[#8a4b0f]" },
  DEPOSE: { libelle: "Déposé", classe: "bg-[#eef0f4] text-[#4d5649]" },
  TRANSMIS: { libelle: "Transmis", classe: "bg-[#e8f2e1] text-[#3d6726]" },
};

/** Date ISO (aaaa-mm-jj) en jj/mm/aaaa. */
const dateFr = (s) => (s ? s.split("-").reverse().join("/") : "-");

/** Courbe mensuelle : avancement réel en plein, attendu en pointillés. */
function CourbeAvancement({ points = [] }) {
  if (points.length === 0) return <p className="mt-3 text-sm text-[#5b6678]">Aucun suivi mensuel.</p>;
  const L = 40;
  const W = 640;
  const H = 220;
  const B = 28;
  const x = (i) => L + (i * (W - L - 12)) / Math.max(points.length - 1, 1);
  const y = (v) => H - B - ((Number(v) || 0) / 100) * (H - B - 12);
  const ligne = (cle) => points.map((p, i) => `${x(i)},${y(p[cle])}`).join(" ");
  return (
    <div className="mt-3 overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[480px]" role="img" aria-label="Avancement mensuel réel et attendu">
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - 12} y1={y(v)} y2={y(v)} stroke="#eef0f4" />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#5b6678">{v} %</text>
          </g>
        ))}
        {points.map((p, i) => (
          <text key={p.mois} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#5b6678">
            {MOIS[Number(p.mois.slice(5, 7)) - 1]}
          </text>
        ))}
        <polyline points={ligne("attendu")} fill="none" stroke="#9aa3b2" strokeWidth="2" strokeDasharray="5 4" />
        <polyline points={ligne("reel")} fill="none" stroke="#4a7c2f" strokeWidth="2.5" />
      </svg>
      <div className="mt-2 flex gap-4 text-xs text-[#5b6678]">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-5 bg-[#4a7c2f]" />Réel</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-5 border-t-2 border-dashed border-[#9aa3b2]" />Attendu</span>
      </div>
    </div>
  );
}

/** Résultats mesurés, regroupés par objectif spécifique. */
function ResultatsObjectifs({ resultats = [] }) {
  if (resultats.length === 0) return <p className="mt-3 text-sm text-[#5b6678]">Aucun résultat saisi.</p>;
  const groupes = Object.values(
    resultats.reduce((acc, r) => {
      if (!acc[r.objectifOrdre]) acc[r.objectifOrdre] = { ordre: r.objectifOrdre, libelle: r.objectifLibelle, items: [] };
      acc[r.objectifOrdre].items.push(r);
      return acc;
    }, {}),
  );
  return (
    <div className="mt-3 space-y-5">
      {groupes.map((g) => (
        <div key={g.ordre}>
          <p className="text-sm font-semibold text-[#1a1a1a]">
            <span className="text-[#5b6678]">OS{g.ordre}</span> {g.libelle}
          </p>
          <ul className="mt-2 divide-y divide-[#f0f2f6]">
            {g.items.map((r) => {
              const pct = r.cible > 0 ? Math.round((r.atteint / r.cible) * 100) : 0;
              return (
                <li key={r.libelle} className="py-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="text-[#1a1a1a]">
                      {r.libelle}
                      {r.verifieSe && (
                        <span className="ml-2 rounded-full bg-[#e8f2e1] px-2 py-0.5 text-xs font-medium text-[#3d6726]">Vérifié S&E</span>
                      )}
                    </span>
                    <span className="tabular-nums text-[#1a1a1a]">
                      {r.atteint.toLocaleString("fr-FR")} / {r.cible.toLocaleString("fr-FR")} {r.unite ?? ""} · {pct} %
                    </span>
                  </div>
                  <div className="mt-1.5"><BarreProgres valeur={pct} largeur="min-w-0" /></div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function ProgrammeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const roles = user?.roles ?? [];
  const { data: programme, isLoading, error } = useProgramme(id);
  const { data: projets = [] } = useProjets();
  const { data: bailleurs = [] } = useBailleurs();
  const { data: personnes = [] } = usePersonnesCoordination();
  const { data: pilotage } = usePilotageProgramme(id);
  const indicateursProjets = useIndicateursDesProjets(projets);
  const activitesProjets = useQueries({
    queries: projets.map((p) => ({
      queryKey: ["activites", "projet", p.id],
      queryFn: async () => {
        const r = await api.get(`/api/activites/projet/${p.id}`);
        return Array.isArray(r.data) ? r.data : [];
      },
      staleTime: 60_000,
    })),
  });
  const soumettre = useSoumettreProgramme();
  const validerRaf = useValiderProgramme("RAF");
  const validerSe = useValiderProgramme("SE");
  const [erreur, setErreur] = useState(null);

  if (isLoading) return <p className="text-sm text-[#5b6678]">Chargement…</p>;
  if (error || !programme) return <p className="text-sm text-[#c0392b]">Programme introuvable.</p>;

  const estRP = roles.includes("ROLE_RESPONSABLE_PROGRAMMES");
  const estRAF = roles.includes("ROLE_RAF");
  const estSE = roles.includes("ROLE_SE");
  const enValidation = programme.statut === "EN_VALIDATION";
  const statut = STATUTS_PROGRAMME[programme.statut];
  const coordinateur = personnes.find((p) => p.id === programme.coordinateurId);
  const nomBailleur = (id) => {
    const b = bailleurs.find((x) => x.id === id);
    return b ? (b.sigle ?? b.nom) : "Fonds propres";
  };

  // Projets du programme, avec leur avancement, leur consommation et leur statut calculé.
  const rattaches = projets
    .map((pr, i) => {
      const indicateurs = indicateursProjets[i]?.data ?? [];
      const reel = avancementReel(indicateurs);
      const attendu = avancementAttendu(pr);
      const conso = consommation(pr.montantDepense, pr.budgetTotal);
      const activites = (activitesProjets[i]?.data ?? []).filter((a) => a.statut !== "ANNULEE");
      return {
        pr,
        reel,
        attendu,
        conso,
        statut: statutProjet(reel, attendu),
        alerteBudget: reel != null && conso != null && conso - reel > 20,
        beneficiaires: activites.reduce((s, a) => s + (Number(a.participants) || 0), 0),
        femmes: activites.reduce((s, a) => s + (Number(a.participantsFemmes) || 0), 0),
      };
    })
    .filter((x) => x.pr.programmeId === programme.id);

  const moyenne = (liste) => (liste.length ? liste.reduce((s, v) => s + v, 0) / liste.length : null);
  const avancementProgramme = moyenne(rattaches.map((x) => x.reel).filter((v) => v != null));
  const attenduProgramme = moyenne(rattaches.map((x) => x.attendu).filter((v) => v != null));
  const budget = rattaches.reduce((s, x) => s + (Number(x.pr.budgetTotal) || 0), 0);
  const depense = rattaches.reduce((s, x) => s + (Number(x.pr.montantDepense) || 0), 0);
  const consommeProgramme = consommation(depense, budget);
  const enRetard = rattaches.filter((x) => x.statut === "retard").length;
  const aSurveiller = rattaches.filter((x) => x.statut === "surveiller").length;
  const beneficiaires = rattaches.reduce((s, x) => s + x.beneficiaires, 0);
  const femmes = rattaches.reduce((s, x) => s + x.femmes, 0);

  // À traiter : seulement ce qui demande une action.
  const aTraiter = [
    ...rattaches.filter((x) => x.statut === "retard").map((x) => `Projet en retard : ${x.pr.titre}`),
    ...rattaches.filter((x) => x.alerteBudget).map((x) => `Alerte budgétaire : ${x.pr.titre}`),
    ...(enValidation && estRAF && !programme.valideRaf ? ["Validation du RAF attendue"] : []),
    ...(enValidation && estSE && !programme.valideSe ? ["Validation du Directeur exécutif attendue"] : []),
    ...(pilotage?.aTraiter ?? []),
  ];

  const action = async (fn, succes) => {
    setErreur(null);
    try {
      await fn();
      toast.success(succes);
    } catch (err) {
      setErreur(messageErreur(err, "Action impossible"));
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[#4a7c2f]">
            <Link to="/projets" className="hover:underline">Programmes</Link>
            {" › "}
            {programme.titre}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-[#1a1a1a]">{programme.titre}</h1>
            {statut && <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${PASTILLE[programme.statut]}`}>{statut.libelle}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => navigate("/projets?onglet=programmes")} className={`${BOUTON} border border-[#d6dce5] bg-white text-[#1a1a1a] hover:bg-gray-50`}>
            Retour
          </button>
          {estRP && (programme.statut === "EN_COURS" || programme.statut === "BROUILLON") && (
            <button onClick={() => navigate(`/projets/programmes/${id}/modifier`)} className={`${BOUTON} border border-[#d6dce5] bg-white text-[#1a1a1a] hover:bg-gray-50`}>
              <Pencil size={14} /> Modifier
            </button>
          )}
          {estRP && programme.statut === "BROUILLON" && (
            <button onClick={() => action(() => soumettre.mutateAsync(id), "Programme soumis")} className={`${BOUTON} bg-[#4a7c2f] text-white hover:bg-[#3d6726]`}>
              <Send size={14} /> Soumettre
            </button>
          )}
          {estRAF && enValidation && !programme.valideRaf && (
            <button onClick={() => action(() => validerRaf.mutateAsync(id), "Validation du RAF enregistrée")} className={`${BOUTON} bg-[#4a7c2f] text-white hover:bg-[#3d6726]`}>
              <CheckCircle2 size={14} /> Valider (RAF)
            </button>
          )}
          {estSE && enValidation && !programme.valideSe && (
            <button onClick={() => action(() => validerSe.mutateAsync(id), "Validation du Directeur enregistrée")} className={`${BOUTON} bg-[#4a7c2f] text-white hover:bg-[#3d6726]`}>
              <CheckCircle2 size={14} /> Valider (Directeur)
            </button>
          )}
        </div>
      </header>

      {erreur && <p className="text-sm text-[#c0392b]">{erreur}</p>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Chiffre titre="Avancement" valeur={pct(avancementProgramme)} detail={`Attendu : ${pct(attenduProgramme)} · ${statutProjet(avancementProgramme, attenduProgramme) === "retard" ? "En retard" : statutProjet(avancementProgramme, attenduProgramme) === "surveiller" ? "À surveiller" : statutProjet(avancementProgramme, attenduProgramme) === "bonne" ? "En bonne voie" : "Sans indicateur"}`} bande="#4a7c2f" />
        <Chiffre titre="Budget consommé" valeur={pct(consommeProgramme)} detail={`${montant(depense)} sur ${montant(budget)}`} bande="#c9932a" />
        <Chiffre titre="Projets" valeur={rattaches.length} detail={`${enRetard} en retard · ${aSurveiller} à surveiller`} bande={enRetard > 0 ? "#c0392b" : "#6aaf42"} />
        <Chiffre titre="Bénéficiaires" valeur={beneficiaires.toLocaleString("fr-FR")} detail={`${femmes.toLocaleString("fr-FR")} femmes · ${(beneficiaires - femmes).toLocaleString("fr-FR")} hommes`} bande="#6aaf42" />
      </section>

      {aTraiter.length > 0 && (
        <section className={CARTE}>
          <h2 className={TITRE}>À traiter</h2>
          <ul className="mt-3 divide-y divide-[#f0f2f6] text-sm">
            {aTraiter.map((t) => (
              <li key={t} className="py-2 text-[#1a1a1a]">{t}</li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${CARTE} p-0`}>
        <div className="px-5 pt-5 pb-3">
          <h2 className={TITRE}>Projets du programme</h2>
        </div>
        {rattaches.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-[#5b6678]">Aucun projet rattaché.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-y border-[#e8ecf2] text-left text-xs font-medium text-[#5b6678]">
                  <th className="px-4 py-2">Projet</th>
                  <th className="px-4 py-2">Bailleur</th>
                  <th className="w-56 px-4 py-2">Avancement réel et attendu</th>
                  <th className="px-4 py-2">Budget consommé</th>
                  <th className="px-4 py-2">Fin prévue</th>
                  <th className="px-4 py-2">Statut</th>
                </tr>
              </thead>
              <tbody>
                {rattaches.map((x) => {
                  const s = STATUT_PROJET[x.statut];
                  return (
                    <tr key={x.pr.id} onClick={() => navigate(`/projets/${x.pr.id}`)} className="cursor-pointer border-b border-[#f0f2f6] last:border-0 hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#1a1a1a]">{x.pr.titre}</p>
                        <p className="text-xs text-[#5b6678]">{x.pr.code}</p>
                      </td>
                      <td className="px-4 py-3 text-[#1a1a1a]">{x.pr.bailleur ?? "Non renseigné"}</td>
                      <td className="px-4 py-3">
                        <p className="text-xs tabular-nums text-[#5b6678]">
                          {x.reel == null ? "Aucun indicateur" : `${Math.round(x.reel)} % / ${x.attendu == null ? "Non renseigné" : `${Math.round(x.attendu)} %`}`}
                        </p>
                        <div className="mt-1.5"><BarreProgres valeur={x.reel} attendu={x.attendu} largeur="min-w-0" /></div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="tabular-nums text-[#1a1a1a]">{pct(x.conso)}</p>
                        <div className="mt-1.5"><BarreProgres valeur={x.conso} couleur="#c9932a" largeur="min-w-0" /></div>
                        {x.alerteBudget && <p className="mt-1 text-xs font-medium text-[#c0392b]">Alerte budgétaire</p>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#1a1a1a]">{x.pr.dateFin}</td>
                      <td className="px-4 py-3">
                        <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${s.classe}`}>{s.libelle}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={CARTE}>
          <h2 className={TITRE}>Bénéficiaires et zones</h2>
          <p className="mt-3 text-sm text-[#1a1a1a] tabular-nums">
            {beneficiaires.toLocaleString("fr-FR")} bénéficiaires · {femmes.toLocaleString("fr-FR")} femmes
          </p>
          <ul className="mt-3 space-y-2">
            {rattaches.map((x) => (
              <li key={x.pr.id} className="text-sm">
                <div className="flex justify-between text-[#1a1a1a]">
                  <span className="truncate">{x.pr.titre}</span>
                  <span className="tabular-nums text-[#5b6678]">{x.beneficiaires.toLocaleString("fr-FR")}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-[#eef0f4]">
                  <span className="block h-full rounded-full bg-[#4a7c2f]" style={{ width: `${x.beneficiaires ? (x.femmes / x.beneficiaires) * 100 : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-[#5b6678]">Zones : {programme.zones?.length ? programme.zones.join(", ") : "Non renseignées"}</p>
        </section>

        <section className={CARTE}>
          <h2 className={TITRE}>Financement</h2>
          {(programme.financements ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-[#5b6678]">Aucun financement.</p>
          ) : (
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-[#5b6678]">
                  <th className="pb-2">Bailleur</th>
                  <th className="pb-2">Convention</th>
                  <th className="pb-2 text-right">Montant</th>
                  <th className="pb-2 text-right">Dépensé</th>
                  <th className="pb-2">Format</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f6]">
                {programme.financements.map((f) => (
                  <tr key={f.id}>
                    <td className="py-2 text-[#1a1a1a]">{nomBailleur(f.bailleurId)}</td>
                    <td className="py-2 text-[#5b6678]">{f.numeroConvention ?? "-"}</td>
                    <td className="py-2 text-right tabular-nums">{montant(f.montant)}</td>
                    <td className="py-2 text-right tabular-nums text-[#1a1a1a]">
                      {montant(pilotage?.financements?.find((x) => x.bailleurId === f.bailleurId)?.depense ?? 0)}
                    </td>
                    <td className="py-2 text-[#5b6678]">{f.formatRapport ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <section className={CARTE}>
        <h2 className={TITRE}>Avancement mensuel</h2>
        <CourbeAvancement points={pilotage?.avancementMensuel ?? []} />
      </section>

      <section className={CARTE}>
        <h2 className={TITRE}>Résultats par objectif</h2>
        <ResultatsObjectifs resultats={pilotage?.resultats ?? []} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={CARTE}>
          <h2 className={TITRE}>Tranches de financement</h2>
          {(pilotage?.tranches ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-[#5b6678]">Aucune tranche.</p>
          ) : (
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-[#5b6678]">
                  <th className="pb-2">Bailleur</th>
                  <th className="pb-2">Tranche</th>
                  <th className="pb-2 text-right">Montant</th>
                  <th className="pb-2">Date prévue</th>
                  <th className="pb-2">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f6]">
                {pilotage.tranches.map((t) => (
                  <tr key={`${t.bailleurId}-${t.numero}`}>
                    <td className="py-2 text-[#1a1a1a]">{t.bailleur ?? "-"}</td>
                    <td className="py-2 tabular-nums text-[#5b6678]">{t.numero}</td>
                    <td className="py-2 text-right tabular-nums">{montant(t.montant)}</td>
                    <td className="py-2 tabular-nums text-[#5b6678]">{dateFr(t.datePrevue)}</td>
                    <td className="py-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${t.recue ? "bg-[#e8f2e1] text-[#3d6726]" : "bg-[#fdf0e1] text-[#8a4b0f]"}`}>
                        {t.recue ? "Reçue" : "Attendue"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className={CARTE}>
          <h2 className={TITRE}>Rapports aux bailleurs</h2>
          {(pilotage?.rapports ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-[#5b6678]">Aucun rapport prévu.</p>
          ) : (
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-[#5b6678]">
                  <th className="pb-2">Bailleur</th>
                  <th className="pb-2">Rapport</th>
                  <th className="pb-2">Échéance</th>
                  <th className="pb-2">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f6]">
                {pilotage.rapports.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 text-[#1a1a1a]">{r.bailleur ?? "-"}</td>
                    <td className="py-2 text-[#1a1a1a]">{r.libelle}</td>
                    <td className="py-2 tabular-nums text-[#5b6678]">{dateFr(r.echeance)}</td>
                    <td className="py-2">
                      <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUT_RAPPORT[r.statut]?.classe ?? ""}`}>
                        {STATUT_RAPPORT[r.statut]?.libelle ?? r.statut}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <section className={CARTE}>
        <h2 className={TITRE}>À propos du programme</h2>
        <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[13px] text-[#5b6678]">Domaines</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {(programme.domaines ?? []).map((d) => (
                <span key={d} className="rounded-full border border-[#d6dce5] px-2.5 py-0.5 text-xs text-[#1a1a1a]">{d}</span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-[13px] text-[#5b6678]">Coordinateur</dt>
            <dd className="mt-1 text-[#1a1a1a]">{coordinateur ? `${coordinateur.prenom ?? ""} ${coordinateur.nom ?? ""}`.trim() : "Non désigné"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[13px] text-[#5b6678]">Objectif général</dt>
            <dd className="mt-1 text-[#1a1a1a]">{programme.objectifGeneral}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[13px] text-[#5b6678]">Objectifs spécifiques</dt>
            <dd className="mt-1 space-y-1 text-[#1a1a1a]">
              {(programme.objectifs ?? []).map((o, i) => (
                <p key={i}><span className="font-semibold text-[#5b6678]">OS{i + 1}</span> {o}</p>
              ))}
            </dd>
          </div>
          {programme.description && (
            <div className="sm:col-span-2">
              <dt className="text-[13px] text-[#5b6678]">Description</dt>
              <dd className="mt-1 text-[#1a1a1a]">{programme.description}</dd>
            </div>
          )}
        </dl>
      </section>
    </div>
  );
}
