import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import {
  messageErreur,
  useAffectables,
  useEnregistrerAffectation,
  useEquipe,
  useProjetsEquipes,
  useRetirerAffectation,
} from "@/api/rhRaf";
import { TIRET } from "@/lib/tresorerieFormats";
import { Avatar, BoutonPrincipal, Chargement, EnTetePage } from "./commun";
import { dateFr, moisAnnee, nomComplet, resumeContrat } from "./formats";

// ─────────────────────────────────────────────────────────────────────────────
// Équipes projets de l'espace RAF (maquette du 09/12/2026). Données : /api/rh/equipes.
// Tout employé actif s'affecte, dans la période du projet ; le serveur refuse les chevauchements.
// ─────────────────────────────────────────────────────────────────────────────

/** Fin de contrat : rouge si dépassée, moutarde si avant la fin du projet. */
function classeFin(finContrat, aujourdhui, finProjet) {
  if (!finContrat) return "text-[#1c2433]";
  if (aujourdhui && finContrat < aujourdhui) return "font-bold text-[#a33a2b]";
  if (finProjet && finContrat < finProjet) return "font-bold text-[#a86f0c]";
  return "text-[#1c2433]";
}

// ── Liste des projets ────────────────────────────────────────────────────────

function ListeProjets({ groupes, selection, choisir }) {
  return (
    <section className="self-start rounded-xl border border-[#e5e7eb] bg-white p-3">
      {groupes.map((g) => (
        <div key={g.id ?? "sans-programme"} className="mb-1 last:mb-0">
          <p className="px-2 pb-1.5 pt-2 text-[11px] font-bold uppercase leading-tight tracking-wide text-[#5b6678]">
            {g.code ? `${g.code} · ${g.titre ?? ""}` : "Sans programme"}
          </p>
          {g.projets.map((p) => {
            const actif = p.id === selection;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => choisir(p.id)}
                aria-pressed={actif}
                className={`flex w-full items-center gap-3 rounded-lg border-l-[3px] px-2.5 py-2 text-left ${
                  actif ? "border-[#4a7c2f] bg-[#e8f0e3]" : "border-transparent hover:bg-[#f5f6f8]"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#1c2433]">{p.nom}</span>
                  <span className="block text-xs text-[#5b6678]">
                    {p.bailleur ?? TIRET} · {p.membres} {p.membres === 1 ? "membre" : "membres"}
                  </span>
                </span>
                {p.alerte && <span className="h-2 w-2 shrink-0 rounded-full bg-[#c0392b]" aria-label="Contrat finissant avant le projet" />}
              </button>
            );
          })}
        </div>
      ))}
    </section>
  );
}

// ── Détail de l'équipe ───────────────────────────────────────────────────────

function Encadre({ libelle, valeur }) {
  return (
    <div className="rounded-[10px] bg-[#f5f6f8] px-3.5 py-3">
      <p className="text-xs text-[#5b6678]">{libelle}</p>
      <p className="mt-1 text-[22px] font-bold leading-tight tabular-nums text-[#1c2433]">{valeur ?? TIRET}</p>
    </div>
  );
}

function DetailEquipe({ equipe, modifier, retirer }) {
  return (
    <section className="min-w-0 self-start rounded-xl border border-[#e5e7eb] bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-bold text-[#1c2433]">{equipe.nom}</h2>
        <p className="text-[13px] text-[#5b6678]">
          {equipe.bailleur ?? TIRET} · {moisAnnee(equipe.debut)} - {moisAnnee(equipe.fin)}
        </p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Encadre libelle="Membres" valeur={equipe.membres} />
        <Encadre libelle="Contrats finissant avant le projet" valeur={equipe.contratsAvantFin} />
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead>
            <tr className="border-b border-[#f0f2f6] text-left text-[#5b6678]">
              <th className="px-1.5 py-2 font-medium">Nom</th>
              <th className="px-1.5 py-2 font-medium">Poste</th>
              <th className="px-1.5 py-2 font-medium">Période</th>
              <th className="w-[92px] px-1.5 py-2 font-medium">Fin de contrat</th>
              <th className="px-1.5 py-2 font-medium" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {equipe.affectations.map((a) => (
              <tr key={a.id} className="border-b border-[#f0f2f6]">
                <td className="px-1.5 py-2">
                  <span className="flex items-center gap-2.5">
                    <Avatar personne={a} />
                    <span className="font-bold text-[#1c2433]">{nomComplet(a)}</span>
                  </span>
                </td>
                <td className="px-1.5 py-2">{a.poste}</td>
                <td className="px-1.5 py-2 tabular-nums">
                  {moisAnnee(a.debut)} - {a.fin ? moisAnnee(a.fin) : moisAnnee(equipe.fin)}
                </td>
                <td className={`px-1.5 py-2 tabular-nums ${classeFin(a.finContrat, equipe.aujourdhui, equipe.fin)}`}>
                  {a.typeContrat === "CDI" || !a.finContrat ? TIRET : dateFr(a.finContrat)}
                </td>
                <td className="px-1.5 py-2">
                  <span className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => modifier(a)}
                      className="h-[30px] rounded-lg border border-[#d6dce5] bg-white px-3 text-[13px] text-[#1c2433] hover:bg-[#f5f6f8]"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => retirer(a)}
                      className="h-[30px] rounded-lg border border-[#d6dce5] bg-white px-3 text-[13px] text-[#c0392b] hover:bg-[#fdf3f2]"
                    >
                      Retirer
                    </button>
                  </span>
                </td>
              </tr>
            ))}
            {!equipe.affectations.length && (
              <tr>
                <td colSpan={5} className="px-1.5 py-6 text-center text-[#5b6678]">Aucun membre</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Panneau d'affectation ────────────────────────────────────────────────────

const champ = "h-10 w-full rounded-lg border border-[#d6dce5] bg-white px-3 text-sm text-[#1c2433] outline-none focus:border-[#4a7c2f] disabled:bg-[#f5f6f8]";

function Champ({ libelle, id, children, aide }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-[#1c2433]">{libelle}</label>
      {children}
      {aide && <p className="mt-1.5 text-xs font-medium text-[#5b6678]">{aide}</p>}
    </div>
  );
}

/** Dates proposées : à partir d'aujourd'hui (ou du début du projet), jusqu'à la fin du projet. */
function datesParDefaut(equipe) {
  const debut = equipe.aujourdhui && equipe.aujourdhui > equipe.debut ? equipe.aujourdhui : equipe.debut;
  return { dateDebut: debut ?? "", dateFin: equipe.fin ?? "" };
}

function PanneauAffectation({ equipe, affectation, fermer }) {
  const edition = !!affectation;
  const { data: affectables } = useAffectables(true);
  const enregistrer = useEnregistrerAffectation();
  const [valeurs, setValeurs] = useState(() =>
    edition
      ? { employeId: affectation.employeId, poste: affectation.poste, dateDebut: affectation.debut ?? "", dateFin: affectation.fin ?? "" }
      : { employeId: "", poste: "", ...datesParDefaut(equipe) },
  );
  const [erreur, setErreur] = useState(null);
  const employes = affectables?.employes ?? [];
  const postes = affectables?.postes ?? [];
  const employe = edition ? affectation : employes.find((e) => e.id === valeurs.employeId);
  const changer = (cle) => (e) => setValeurs((v) => ({ ...v, [cle]: e.target.value }));

  useEffect(() => {
    const echap = (e) => e.key === "Escape" && fermer();
    document.addEventListener("keydown", echap);
    return () => document.removeEventListener("keydown", echap);
  }, [fermer]);

  const valider = (e) => {
    e.preventDefault();
    setErreur(null);
    if (!valeurs.employeId) return setErreur("Choisissez l'employé");
    if (!valeurs.poste) return setErreur("Choisissez le poste sur le projet");
    if (!valeurs.dateDebut) return setErreur("La date de début est obligatoire");
    if (valeurs.dateFin && valeurs.dateFin < valeurs.dateDebut) return setErreur("La date de fin est avant la date de début");
    if (valeurs.dateDebut < equipe.debut || (equipe.fin && (valeurs.dateFin || valeurs.dateDebut) > equipe.fin)) {
      return setErreur("Les dates doivent être comprises dans la période du projet");
    }
    enregistrer.mutate(
      {
        id: affectation?.id,
        projetId: equipe.projetId,
        employeId: valeurs.employeId,
        poste: valeurs.poste,
        dateDebut: valeurs.dateDebut,
        dateFin: valeurs.dateFin || null,
      },
      { onSuccess: fermer, onError: (err) => setErreur(messageErreur(err, "Enregistrement impossible")) },
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(26,26,26,0.25)]" onMouseDown={(e) => e.target === e.currentTarget && fermer()}>
      <form
        onSubmit={valider}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-affectation"
        className="absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col bg-white p-6 font-inter text-[#1c2433]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="titre-affectation" className="text-lg font-bold">{edition ? "Modifier l'affectation" : "Affecter un employé"}</h2>
            <p className="text-[13px] text-[#5b6678]">{equipe.nom}</p>
          </div>
          <button
            type="button"
            onClick={fermer}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d6dce5] hover:bg-[#f5f6f8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <Champ libelle="Employé" id="aff-employe" aide={employe ? resumeContrat(employe) : null}>
            <select id="aff-employe" value={valeurs.employeId} onChange={changer("employeId")} disabled={edition} className={champ}>
              {edition ? (
                <option value={affectation.employeId}>{nomComplet(affectation)}</option>
              ) : (
                <>
                  <option value="">Choisir</option>
                  {employes.map((e) => (
                    <option key={e.id} value={e.id}>{nomComplet(e)}</option>
                  ))}
                </>
              )}
            </select>
          </Champ>
          <Champ libelle="Poste sur le projet" id="aff-poste">
            <select id="aff-poste" value={valeurs.poste} onChange={changer("poste")} className={champ}>
              <option value="">Choisir</option>
              {postes.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </Champ>
          <Champ libelle="Date de début" id="aff-debut">
            <input id="aff-debut" type="date" value={valeurs.dateDebut} onChange={changer("dateDebut")} min={equipe.debut} max={equipe.fin} className={champ} />
          </Champ>
          <Champ libelle="Date de fin" id="aff-fin">
            <input id="aff-fin" type="date" value={valeurs.dateFin} onChange={changer("dateFin")} min={valeurs.dateDebut || equipe.debut} max={equipe.fin} className={champ} />
          </Champ>
          {erreur && <p role="alert" className="text-[13px] font-semibold text-[#c0392b]">{erreur}</p>}
        </div>

        <div className="mt-auto flex justify-end gap-2 pt-6">
          <button type="button" onClick={fermer} className="h-10 rounded-[10px] border border-[#d6dce5] bg-white px-4 text-sm font-semibold hover:bg-[#f5f6f8]">
            Annuler
          </button>
          <button
            type="submit"
            disabled={enregistrer.isPending}
            className="h-10 rounded-[10px] bg-[#4a7c2f] px-4 text-sm font-bold text-white hover:bg-[#3f6a28] disabled:opacity-60"
          >
            {edition ? "Enregistrer" : "Affecter"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Confirmation du retrait ──────────────────────────────────────────────────

function ConfirmerRetrait({ affectation, equipe, fermer }) {
  const retirer = useRetirerAffectation();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,26,26,0.25)] p-4" onMouseDown={(e) => e.target === e.currentTarget && fermer()}>
      <div role="alertdialog" aria-modal="true" className="w-full max-w-[400px] rounded-xl bg-white p-5 font-inter text-[#1c2433]">
        <p className="text-base font-bold">Retirer {nomComplet(affectation)} de l'équipe ?</p>
        <p className="mt-1 text-[13px] text-[#5b6678]">{equipe.nom}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={fermer} className="h-10 rounded-[10px] border border-[#d6dce5] bg-white px-4 text-sm font-semibold hover:bg-[#f5f6f8]">
            Annuler
          </button>
          <button
            type="button"
            disabled={retirer.isPending}
            onClick={() => retirer.mutate(affectation.id, { onSuccess: fermer })}
            className="h-10 rounded-[10px] bg-[#c0392b] px-4 text-sm font-bold text-white hover:bg-[#a33a2b] disabled:opacity-60"
          >
            Retirer
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function RafEquipesPage() {
  const [params, setParams] = useSearchParams();
  const { data: groupes, isLoading, isError } = useProjetsEquipes();
  const premier = useMemo(() => groupes?.flatMap((g) => g.projets)[0]?.id ?? null, [groupes]);
  const selection = params.get("projet") ?? premier;
  const { data: equipe } = useEquipe(selection);
  const [panneau, setPanneau] = useState(null); // { affectation } ; affectation vide pour un ajout
  const [aRetirer, setARetirer] = useState(null);

  const choisir = (id) => setParams({ projet: id }, { replace: true });

  return (
    <div className="font-inter -m-4 min-h-full space-y-4 bg-[#f5f6f8] p-4 text-[#1c2433] lg:-m-6 lg:px-8 lg:py-7">
      <EnTetePage page="Équipes projets" titre="Équipes projets">
        <BoutonPrincipal onClick={() => equipe && setPanneau({ affectation: null })}>+ Affecter un employé</BoutonPrincipal>
      </EnTetePage>

      {isLoading || isError ? (
        <Chargement erreur={isError} />
      ) : (
        <div className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-[minmax(260px,320px)_1fr]">
          <ListeProjets groupes={groupes ?? []} selection={selection} choisir={choisir} />
          {equipe ? (
            <DetailEquipe
              equipe={equipe}
              modifier={(a) => setPanneau({ affectation: a })}
              retirer={setARetirer}
            />
          ) : (
            <Chargement />
          )}
        </div>
      )}

      {panneau && equipe && (
        <PanneauAffectation equipe={equipe} affectation={panneau.affectation} fermer={() => setPanneau(null)} />
      )}
      {aRetirer && equipe && <ConfirmerRetrait affectation={aRetirer} equipe={equipe} fermer={() => setARetirer(null)} />}
    </div>
  );
}
