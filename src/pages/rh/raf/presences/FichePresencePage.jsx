// Fiche de présence d'un employé (maquette Présences RAF, page 3).
import { Link, useParams, useSearchParams } from "react-router-dom";
import { TIRET } from "@/lib/tresorerieFormats";
import { useFichePresence } from "@/api/presences";
import { Chargement } from "../commun";
import { initiales } from "../formats";
import {
  FilAriane,
  Navigation,
  PastilleStatut,
  STATUTS,
  boutonContour,
  heure,
  jourCourt,
  moisCourant,
  moisLong,
  moisVoisin,
  nomEmploye,
} from "./commun";

const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

function Carte({ couleur, libelle, valeur, note }) {
  return (
    <div className="rounded-xl px-4 py-3.5 text-white" style={{ background: couleur }}>
      <p className="text-[13px] font-semibold opacity-90">{libelle}</p>
      <p className="mt-0.5 text-[30px] font-bold leading-tight tabular-nums">{valeur}</p>
      <p className="mt-0.5 text-xs opacity-90">{note}</p>
    </div>
  );
}

function Calendrier({ jours }) {
  const decalage = jours.length ? (new Date(`${jours[0].date}T00:00:00`).getDay() + 6) % 7 : 0;
  return (
    <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[17px] font-bold text-[#1a1a1a]">Calendrier du mois</h2>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#5b6678]">
          {Object.entries(STATUTS).map(([cle, s]) => (
            <span key={cle} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.fond, border: `1px solid ${s.texte}` }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {JOURS.map((j) => (
          <p key={j} className="pb-1 text-center text-xs font-semibold text-[#5b6678]">{j}</p>
        ))}
        {Array.from({ length: decalage }, (_, i) => (
          <div key={`vide-${i}`} />
        ))}
        {jours.map((j) => {
          const s = STATUTS[j.statut];
          const fond = s ? s.fond : j.ouvre ? "#ffffff" : "#f5f6f8";
          return (
            <div
              key={j.date}
              title={s?.label}
              className="flex min-h-16 flex-col justify-between rounded-lg border p-1.5"
              style={{ background: fond, borderColor: s ? s.fond : "#eef1f5" }}
            >
              <span className={`text-xs font-semibold ${j.ouvre ? "text-[#1a1a1a]" : "text-[#9ca3af]"}`}>{Number(j.date.slice(8, 10))}</span>
              {s && (
                <span className="text-[11px] font-semibold tabular-nums" style={{ color: s.texte }}>
                  {j.arrivee ? heure(j.arrivee) : s.label}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Evenements({ evenements }) {
  return (
    <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
      <h2 className="text-[17px] font-bold text-[#1a1a1a]">Retards et absences du mois</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="border-b border-[#e5e7eb] text-left text-xs font-semibold text-[#5b6678]">
              <th className="py-2 pr-3">Date</th>
              <th className="py-2 pr-3">Arrivée</th>
              <th className="py-2 pr-3">Écart</th>
              <th className="py-2 pr-3">Statut</th>
              <th className="py-2">Justifié</th>
            </tr>
          </thead>
          <tbody>
            {evenements.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-center text-[#5b6678]">Aucun retard ni absence</td>
              </tr>
            ) : (
              evenements.map((e) => (
                <tr key={e.date} className="border-b border-[#eef1f5] last:border-0">
                  <td className="py-2.5 pr-3 whitespace-nowrap">{jourCourt(e.date)}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{heure(e.arrivee)}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{e.ecartMin != null ? `+${e.ecartMin} min` : TIRET}</td>
                  <td className="py-2.5 pr-3">
                    <PastilleStatut statut={e.statut} />
                    {e.motif && <span className="mt-0.5 block text-xs text-[#5b6678]">{e.motif}</span>}
                  </td>
                  <td className={`py-2.5 font-bold ${e.justifie ? "text-[#3d6726]" : "text-[#a33a2b]"}`}>{e.justifie ? "Oui" : "Non"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function FichePresencePage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const courant = moisCourant();
  const mois = /^\d{4}-\d{2}$/.test(params.get("mois") ?? "") && params.get("mois") <= courant ? params.get("mois") : courant;
  const { data: f, isLoading, isError } = useFichePresence(id, mois);

  if (isLoading || isError) return <Chargement erreur={isError} />;
  const e = f.employe;
  const aSuivre = f.suivi === "A_SUIVRE";
  const motifSuivi = [f.enRetard ? pluriel(f.enRetard, "retard") : null, f.absent ? `${pluriel(f.absent, "absence")} non ${f.absent > 1 ? "justifiées" : "justifiée"}` : null]
    .filter(Boolean)
    .join(" et ");

  return (
    <div className="space-y-4 font-inter text-[#1c2433]">
      <FilAriane
        etapes={[
          { libelle: "Espace RAF" },
          { libelle: "Présences", to: "/rh/presences" },
          { libelle: "Récapitulatif", to: `/rh/presences/recapitulatif?mois=${mois}` },
          { libelle: nomEmploye(e) },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e5e7eb] bg-white p-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[#e8f0e3] text-base font-bold text-[#3d6726]">
            {initiales(e)}
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight text-[#1a1a1a]">{nomEmploye(e)}</h1>
            <p className="text-[13px] text-[#5b6678]">{[e.poste, e.service, e.site, e.matricule].map((v) => v || TIRET).join(" · ")}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Navigation
            libelle={moisLong(mois)}
            precedent={() => setParams({ mois: moisVoisin(mois, -1) })}
            suivant={() => setParams({ mois: moisVoisin(mois, 1) })}
            suivantPossible={mois < courant}
          />
          <Link to={`/rh/employes/${e.id}`} className={boutonContour}>Dossier de l'employé</Link>
        </div>
      </div>

      {aSuivre && (
        <div role="status" className="rounded-xl bg-[#fbe7e4] px-4 py-3 text-sm font-semibold text-[#7c2a20]">
          {motifSuivi} ce mois : employé à suivre
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 min-[640px]:grid-cols-2 min-[1200px]:grid-cols-5">
        <Carte couleur="#4a7c2f" libelle="À l'heure" valeur={f.aLHeure} note={`Sur ${f.joursOuvres} jours ouvrés`} />
        <Carte couleur="#c9932a" libelle="En retard" valeur={f.enRetard} note={`Retard moyen : ${f.retardMoyenMin != null ? `${f.retardMoyenMin} min` : TIRET}`} />
        <Carte couleur="#c0392b" libelle="Absent" valeur={f.absent} note="Non justifié" />
        <Carte couleur="#3d7a8c" libelle="Justifié" valeur={f.justifie} note="Congés, missions, permissions" />
        <Carte
          couleur="#1a1a1a"
          libelle="Ponctualité"
          valeur={f.ponctualite != null ? `${f.ponctualite} %` : TIRET}
          note={`Moyenne FODDE : ${f.moyenneFodde != null ? `${f.moyenneFodde} %` : TIRET}`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 min-[1100px]:grid-cols-2">
        <Calendrier jours={f.calendrier} />
        <Evenements evenements={f.evenements} />
      </div>
    </div>
  );
}
