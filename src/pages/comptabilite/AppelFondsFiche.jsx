import { useAction, useCompta } from "@/api/comptabilite";
import { francs } from "@/lib/tresorerieFormats";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Attente, Bouton, Carte, Cellule, Double, Etapes, Fenetre, Ligne, LigneDocument, Page, Pastille, Tableau } from "./commun";
import Decision from "./Decision";
import { pdfAppel } from "./documents";
import { useEspace } from "./espace";
import { MODES, STATUTS_APPEL, dateFr, majusculeInitiale, nomCompte } from "./formats";

const FICHE_ORIGINE = {
  SOUS_ACTIVITE: (id) => `/activites/${id}`,
  MISSION: (id) => `/missions/${id}`,
  ACHAT: (id) => `/acquisitions/${id}`,
  FACTURE: (id) => `/comptabilite/bons/${id}`,
};

/** Détail d'une étape : « nom · date », « En attente » ou « Après validation ». */
const detailEtape = (e) => {
  if (e.etat === "FAIT") return [e.nom, e.date && dateFr(e.date)].filter(Boolean).join(" · ");
  return e.libelle === "Décaissement" && e.etat === "A_VENIR" ? "Après validation" : "En attente";
};

function Encadre({ libelle, valeur, fond }) {
  return (
    <div className="rounded-[10px] px-3.5 py-3" style={{ background: fond }}>
      <p className="text-xs text-[#5b6678]">{libelle}</p>
      <p className="mt-0.5 text-[22px] font-bold text-[#1a1a1a] tabular-nums">{francs(valeur)}</p>
    </div>
  );
}

function AjouterDemande({ appel, fermer }) {
  const { data } = useCompta("/demandes-integrables");
  const [choix, setChoix] = useState(null);
  const ajout = useAction({ succes: "Ligne ajoutée", apres: fermer });
  const demandes = (data ?? []).filter((d) => d.compteId === appel.compteId);
  return (
    <Fenetre
      titre="Ajouter une demande validée"
      fermer={fermer}
      libelleAction="Ajouter"
      inactif={!choix || ajout.isPending}
      action={() => ajout.mutate({ chemin: `/appels/${appel.id}/lignes`, corps: { origine: choix.origine, id: choix.id } })}
    >
      <Tableau
        colonnes={[{ label: "", className: "w-9" }, { label: "Réf." }, { label: "Objet · ligne" }, { label: "Montant", droite: true }]}
        vide={demandes.length === 0 && (data ? "Aucune demande à intégrer sur ce compte" : "Chargement…")}
      >
        {demandes.map((d) => (
          <Ligne key={d.id} onClick={() => setChoix(d)}>
            <Cellule>
              <input type="radio" name="demande" checked={choix?.id === d.id} onChange={() => setChoix(d)} aria-label={d.ref} className="block h-4 w-4 accent-[#4a7c2f]" />
            </Cellule>
            <Cellule gris className="whitespace-nowrap">{d.ref}</Cellule>
            <Cellule><Double gras haut={d.objet} bas={d.imputation} /></Cellule>
            <Cellule droite gras>{francs(d.montant)}</Cellule>
          </Ligne>
        ))}
      </Tableau>
    </Fenetre>
  );
}

export default function AppelFondsFiche() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ajout, setAjout] = useState(false);
  const { gestion, espace, retour } = useEspace({ label: "Appels de fonds", to: "/comptabilite/appels" });
  const requete = useCompta(`/appels/${id}`);
  const action = useAction();
  const soumission = useAction({ succes: "Appel de fonds soumis à la validation" });
  const a = requete.data;
  if (!a) return <Page espace={espace} fil={[retour]} titre="Appel de fonds"><Attente requete={requete} /></Page>;
  const modifiable = a.modifiable && gestion;
  const statut = STATUTS_APPEL[a.statut];

  return (
    <Page
      espace={espace}
      fil={[retour, { label: a.numero }]}
      titre={`Appel de fonds ${a.numero}`}
      actions={
        <>
          <Bouton ton="secondaire" onClick={() => pdfAppel(a)}>Télécharger PDF</Bouton>
          {modifiable && (
            <Bouton disabled={a.lignes.length === 0 || soumission.isPending} onClick={() => soumission.mutate({ chemin: `/appels/${id}/soumettre` })}>
              Soumettre à la validation
            </Bouton>
          )}
          <Decision type="APPEL_DE_FONDS" id={id} reference={a.numero} />
        </>
      }
    >
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <Carte>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#1a1a1a]">{[nomCompte({ nom: a.compte }), a.banque].filter(Boolean).join(" · ")}</h2>
                <p className="text-[13px] text-[#5b6678]">Préparé le {dateFr(a.date)} par {a.preparePar ?? "-"}</p>
              </div>
              <Pastille ton={statut?.ton}>{statut?.label ?? a.statut}</Pastille>
            </div>
            <div className="mt-3 grid gap-3 min-[700px]:grid-cols-3">
              <Encadre libelle="Solde du compte" valeur={a.soldeCompte} fond="#f5f6f8" />
              <Encadre libelle="Montant appelé" valeur={a.montant} fond="#fbf1dc" />
              <Encadre libelle="Solde après appel" valeur={a.soldeApres} fond="#e8f0e3" />
            </div>
          </Carte>

          <Carte titre="Lignes" droite={modifiable && <Bouton ton="secondaire" petit onClick={() => setAjout(true)}>+ Ajouter une demande validée</Bouton>}>
            <Tableau
              colonnes={[
                { label: "N°" }, { label: "Objet et imputation" }, { label: "Solde budget avant", droite: true }, { label: "Montant appelé", droite: true },
                { label: "Solde budget après", droite: true }, { label: "Mode" }, ...(modifiable ? [{ label: "" }] : []),
              ]}
            >
              {a.lignes.map((l) => (
                <Ligne key={l.id}>
                  <Cellule gris>{l.ordre}</Cellule>
                  <Cellule><Double gras haut={l.objet} bas={[l.imputation, l.ref].filter(Boolean).join(" · ")} /></Cellule>
                  <Cellule droite gris>{francs(l.soldeAvant)}</Cellule>
                  <Cellule droite gras>{francs(l.montant)}</Cellule>
                  <Cellule droite className={l.soldeFaible ? "font-bold text-[#a33a2b]" : ""}>{francs(l.soldeApres)}</Cellule>
                  <Cellule>
                    {modifiable ? (
                      <select
                        value={l.mode ?? ""}
                        aria-label={`Mode de décaissement, ligne ${l.ordre}`}
                        onChange={(e) => action.mutate({ methode: "patch", chemin: `/appels/${id}/lignes/${l.id}`, corps: { mode: e.target.value } })}
                        className="h-[34px] rounded-lg border border-[#d6dce5] bg-white px-2 text-[13px]"
                      >
                        {!l.mode && <option value="">-</option>}
                        {Object.entries(MODES).map(([cle, label]) => <option key={cle} value={cle}>{label}</option>)}
                      </select>
                    ) : (
                      MODES[l.mode]
                    )}
                  </Cellule>
                  {modifiable && (
                    <Cellule>
                      <button
                        type="button"
                        aria-label={`Retirer la ligne ${l.ordre}`}
                        disabled={action.isPending}
                        onClick={() => action.mutate({ methode: "delete", chemin: `/appels/${id}/lignes/${l.id}` })}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-base text-[#5b6678] hover:bg-[#fbe7e4] hover:text-[#a33a2b]"
                      >
                        ×
                      </button>
                    </Cellule>
                  )}
                </Ligne>
              ))}
              <tr>
                <Cellule>{""}</Cellule>
                <Cellule gras>Total</Cellule>
                <Cellule>{""}</Cellule>
                <Cellule droite className="text-[15px] font-bold">{francs(a.montant)}</Cellule>
              </tr>
            </Tableau>
            <p className="mt-2 text-[13px] text-[#5b6678]">
              Arrêté à la somme de : <b className="text-[#1c2433]">{majusculeInitiale(a.montantEnLettres)}</b>
            </p>
          </Carte>
        </div>

        <div className="space-y-4">
          <Carte titre="Circuit">
            <Etapes etapes={a.circuit.map((e) => ({ ...e, detail: detailEtape(e) }))} />
            {a.motifRenvoi && <p className="mt-3 text-[13px] font-semibold text-[#a33a2b]">Renvoyé : {a.motifRenvoi}</p>}
          </Carte>
          <Carte titre="Pièces jointes">
            {a.pieces.length === 0 ? (
              <p className="text-[13px] text-[#5b6678]">Aucune pièce</p>
            ) : (
              <ul className="space-y-2.5">
                {a.pieces.map((p) => (
                  <LigneDocument key={p.id} nom={p.libelle} action="Voir" onClick={() => navigate(FICHE_ORIGINE[p.type](p.id))} />
                ))}
              </ul>
            )}
          </Carte>
        </div>
      </div>
      {ajout && <AjouterDemande appel={a} fermer={() => setAjout(false)} />}
    </Page>
  );
}
