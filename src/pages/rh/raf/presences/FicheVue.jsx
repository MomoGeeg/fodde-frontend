// Corps d'une fiche de présence : en-tête, cartes, calendrier, retards et absences.
// Partagé par la fiche RAF et « Ma présence ».
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { TIRET } from "@/lib/tresorerieFormats";
import { messageErreur } from "@/api/rhRaf";
import { ouvrirDocumentJustificatif, useDeposerJustificatif } from "@/api/presences";
import { initiales } from "../formats";
import {
  Navigation,
  PastilleStatut,
  STATUTS,
  heure,
  jourCourt,
  moisLong,
  moisVoisin,
  nomEmploye,
} from "./commun";

const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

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

const ouvrirDocument = (id) => ouvrirDocumentJustificatif(id).catch(() => toast.error("Impossible d'ouvrir le document"));

function CelluleJustifie({ e, justifier }) {
  const j = e.justificatif;
  let etat;
  if (e.justifie) etat = <span className="font-bold text-[#3d6726]">Oui</span>;
  else if (j?.statut === "EN_ATTENTE") etat = <span className="font-bold text-[#a86f0c]">En attente</span>;
  else etat = <span className="font-bold text-[#a33a2b]">Non</span>;
  return (
    <div>
      {etat}
      {!e.justifie && j?.statut === "REFUSE" && j.motifRefus && <span className="block text-xs text-[#a33a2b]">Refusé : {j.motifRefus}</span>}
      {e.peutDeposer && justifier && (
        <button
          type="button"
          onClick={() => justifier(e)}
          className="mt-1 block h-7 rounded-lg border border-[#d6dce5] bg-white px-2.5 text-xs font-semibold text-[#1a1a1a] hover:bg-[#f5f6f8]"
        >
          Justifier
        </button>
      )}
    </div>
  );
}

/** Texte du justificatif (s'il n'est pas déjà le motif) et lien vers le document joint. */
function DetailJustificatif({ e }) {
  const j = e.justificatif;
  if (!j) return null;
  const texteAffiche = j.texte && j.texte !== e.motif;
  if (!texteAffiche && !j.document) return null;
  return (
    <span className="mt-0.5 block text-xs text-[#5b6678]">
      {texteAffiche && <span className="italic">« {j.texte} »</span>}
      {j.document && (
        <button type="button" onClick={() => ouvrirDocument(j.id)} className="ml-1 font-semibold text-[#2b5866] hover:underline">
          Document
        </button>
      )}
    </span>
  );
}

function Evenements({ evenements, justifier }) {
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
                <tr key={e.date} className="border-b border-[#eef1f5] align-top last:border-0">
                  <td className="py-2.5 pr-3 whitespace-nowrap">{jourCourt(e.date)}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{heure(e.arrivee)}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{e.ecartMin != null ? `+${e.ecartMin} min` : TIRET}</td>
                  <td className="py-2.5 pr-3">
                    <PastilleStatut statut={e.statut} />
                    {e.motif && <span className="mt-0.5 block text-xs text-[#5b6678]">{e.motif}</span>}
                    <DetailJustificatif e={e} />
                  </td>
                  <td className="py-2.5"><CelluleJustifie e={e} justifier={justifier} /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FormulaireJustificatif({ evenement: e, fermer }) {
  const deposer = useDeposerJustificatif();
  const champ = useRef(null);
  const [texte, setTexte] = useState("");
  const [fichier, setFichier] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    const echap = (ev) => ev.key === "Escape" && fermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [fermer]);

  const envoyer = (ev) => {
    ev.preventDefault();
    if (!texte.trim()) return setErreur("Expliquez le motif");
    if (fichier && fichier.size > 10 * 1024 * 1024) return setErreur("Fichier trop volumineux (10 Mo maximum)");
    deposer.mutate(
      { date: e.date, texte: texte.trim(), fichier },
      {
        onSuccess: () => {
          toast.success("Justificatif envoyé");
          fermer();
        },
        onError: (err) => setErreur(messageErreur(err, "Impossible d'envoyer le justificatif")),
      },
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,26,26,0.25)] p-4" onMouseDown={(ev) => ev.target === ev.currentTarget && fermer()}>
      <form role="dialog" aria-modal="true" onSubmit={envoyer} noValidate className="w-full max-w-[440px] rounded-xl bg-white p-5 font-inter text-[#1c2433]">
        <p className="text-base font-bold">Justifier {e.statut === "ABSENT" ? "l'absence" : "le retard"} du {jourCourt(e.date)}</p>
        <label className="mt-4 block text-[13px] font-semibold" htmlFor="texte-justificatif">Motif</label>
        <textarea
          id="texte-justificatif"
          autoFocus
          rows={4}
          value={texte}
          onChange={(ev) => {
            setTexte(ev.target.value);
            setErreur(null);
          }}
          className="mt-1 w-full rounded-lg border border-[#d6dce5] px-3 py-2 text-sm outline-none focus:border-[#4a7c2f]"
        />
        <label className="mt-3 block text-[13px] font-semibold">Document (facultatif)</label>
        <div className="mt-1 flex items-center gap-2">
          <button type="button" onClick={() => champ.current?.click()} className="h-9 rounded-lg border border-[#d6dce5] bg-white px-3 text-[13px] font-semibold hover:bg-[#f5f6f8]">
            Joindre un fichier
          </button>
          <span className="min-w-0 truncate text-[13px] text-[#5b6678]">{fichier ? fichier.name : "PDF, JPG ou PNG"}</span>
          {fichier && (
            <button type="button" onClick={() => setFichier(null)} className="text-[13px] font-semibold text-[#a33a2b] hover:underline">
              Retirer
            </button>
          )}
          <input
            ref={champ}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(ev) => {
              setFichier(ev.target.files?.[0] ?? null);
              ev.target.value = "";
              setErreur(null);
            }}
          />
        </div>
        {erreur && <p role="alert" className="mt-2 text-xs font-semibold text-[#a33a2b]">{erreur}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={fermer} className="h-10 rounded-[10px] border border-[#d6dce5] bg-white px-4 text-sm font-semibold hover:bg-[#f5f6f8]">
            Annuler
          </button>
          <button type="submit" disabled={deposer.isPending} className="h-10 rounded-[10px] bg-[#4a7c2f] px-4 text-sm font-bold text-white hover:bg-[#3f6a28] disabled:opacity-60">
            Envoyer
          </button>
        </div>
      </form>
    </div>
  );
}

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

/**
 * Fiche complète. fil : fil d'Ariane ; action : bouton de l'en-tête ; mois / setMois / courant :
 * navigation ; peutJustifier : la personne regarde sa propre fiche.
 */
export default function FicheVue({ f, fil, action, mois, setMois, courant, peutJustifier }) {
  const [aJustifier, setAJustifier] = useState(null);
  const e = f.employe;
  const aSuivre = f.suivi === "A_SUIVRE";
  // Bandeau : seulement les retards non justifiés (un retard justifié ne compte plus pour le seuil).
  const retardsNonJustifies = f.evenements.filter((x) => x.statut === "EN_RETARD" && !x.justifie).length;
  const libelleRetards = retardsNonJustifies < f.enRetard
    ? `${pluriel(retardsNonJustifies, "retard")} non ${retardsNonJustifies > 1 ? "justifiés" : "justifié"}`
    : pluriel(retardsNonJustifies, "retard");
  const motifSuivi = [retardsNonJustifies ? libelleRetards : null, f.absent ? `${pluriel(f.absent, "absence")} non ${f.absent > 1 ? "justifiées" : "justifiée"}` : null]
    .filter(Boolean)
    .join(" et ");

  return (
    <div className="space-y-4 font-inter text-[#1c2433]">
      {fil}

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
            precedent={() => setMois(moisVoisin(mois, -1))}
            suivant={() => setMois(moisVoisin(mois, 1))}
            suivantPossible={mois < courant}
          />
          {action}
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
        <Evenements evenements={f.evenements} justifier={peutJustifier ? setAJustifier : null} />
      </div>
      {aJustifier && <FormulaireJustificatif evenement={aJustifier} fermer={() => setAJustifier(null)} />}
    </div>
  );
}
