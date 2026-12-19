// Paramètres du comptable : correspondances avec Sage (comptes, journaux, codes analytiques).
import { useAction, useCompta } from "@/api/comptabilite";
import { Attente, Carte, Cellule, Double, Ligne, Page, Saisie, Tableau } from "./commun";

/** Code enregistré en quittant le champ ou avec Entrée ; vide = correspondance retirée. */
function Code({ libelle, valeur, enregistrer }) {
  return (
    <Saisie
      key={valeur ?? ""}
      aria-label={libelle}
      defaultValue={valeur ?? ""}
      maxLength={20}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      onBlur={(e) => e.target.value.trim() !== (valeur ?? "") && enregistrer(e.target.value.trim())}
      className={`!h-[34px] max-w-40 ${valeur ? "" : "!border-[#c0392b]"}`}
    />
  );
}

export default function ParametresComptaPage() {
  const requete = useCompta("/sage/parametres");
  const changement = useAction({ succes: "Enregistré" });
  const p = requete.data;
  const garder = (type, id) => (valeur) => changement.mutate({ methode: "put", chemin: "/sage/parametres", corps: { type, id, valeur } });
  const colonne = { label: "Code", className: "w-44" };
  return (
    <Page fil={[{ label: "Paramètres" }]} titre="Paramètres">
      {!p ? (
        <Attente requete={requete} />
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <Carte titre="Comptes Sage des lignes budgétaires">
            <Tableau colonnes={[{ label: "Projet · ligne" }, { ...colonne, label: "Compte Sage" }]} vide={p.lignes.length === 0 && "Aucune ligne budgétaire"}>
              {p.lignes.map((l) => (
                <Ligne key={l.id}>
                  <Cellule><Double gras haut={[l.imputation, l.intitule].filter(Boolean).join(" ")} bas={l.projet} /></Cellule>
                  <Cellule><Code libelle={`Compte Sage ${l.imputation}`} valeur={l.compteSage} enregistrer={garder("LIGNE", l.id)} /></Cellule>
                </Ligne>
              ))}
            </Tableau>
          </Carte>
          <div className="space-y-4">
            <Carte titre="Opérations sans ligne budgétaire">
              <Tableau colonnes={[{ label: "Opération" }, { ...colonne, label: "Compte Sage" }]}>
                {[
                  ["Tranches reçues", "TRANCHES", p.compteTranches],
                  ["Virements entre comptes", "VIREMENTS", p.compteVirements],
                  ["Charges sociales", "CHARGES_SOCIALES", p.compteChargesSociales],
                  ["Frais bancaires", "FRAIS_BANCAIRES", p.compteFraisBancaires],
                  ["Autres opérations", "AUTRES", p.compteAutres],
                ].map(([libelle, type, valeur]) => (
                  <Ligne key={type}>
                    <Cellule gras>{libelle}</Cellule>
                    <Cellule><Code libelle={`Compte Sage : ${libelle}`} valeur={valeur} enregistrer={garder(type)} /></Cellule>
                  </Ligne>
                ))}
              </Tableau>
            </Carte>
            {[["Journaux", "Compte", "JOURNAL", p.journaux], ["Codes analytiques", "Projet", "PROJET", p.projets]].map(([titre, libelle, type, lignes]) => (
              <Carte key={type} titre={titre}>
                <Tableau colonnes={[{ label: libelle }, colonne]} vide={lignes.length === 0 && "Aucun élément"}>
                  {lignes.map((l) => (
                    <Ligne key={l.id}>
                      <Cellule gras>{l.nom}</Cellule>
                      <Cellule><Code libelle={`${titre} ${l.nom}`} valeur={l.code} enregistrer={garder(type, l.id)} /></Cellule>
                    </Ligne>
                  ))}
                </Tableau>
              </Carte>
            ))}
          </div>
        </div>
      )}
    </Page>
  );
}
