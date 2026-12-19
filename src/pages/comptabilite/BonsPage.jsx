import { useCompta } from "@/api/comptabilite";
import { francs } from "@/lib/tresorerieFormats";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Attente, Carte, Cellule, Double, Ligne, Onglets, Page, Pastille, Tableau } from "./commun";
import { STATUTS_BON, dateFr } from "./formats";

const ONGLETS = [
  { cle: "TOUS", label: "Tous" },
  { cle: "EMIS", label: "Émis" },
  { cle: "LIVRE", label: "Livrés" },
  { cle: "FACTURE", label: "Facturés" },
  { cle: "PAYE", label: "Payés" },
];

export default function BonsPage() {
  const navigate = useNavigate();
  const [onglet, setOnglet] = useState("TOUS");
  const requete = useCompta("/bons");
  const liste = requete.data ?? [];
  const dans = (cle) => liste.filter((b) => cle === "TOUS" || b.statut === cle);
  const lignes = dans(onglet);
  return (
    <Page fil={[{ label: "Bons de commande" }]} titre="Bons de commande">
      {!requete.data ? (
        <Attente requete={requete} />
      ) : (
        <Carte>
          <Onglets valeur={onglet} changer={setOnglet} options={ONGLETS.map((o) => ({ ...o, nombre: dans(o.cle).length }))} />
          <Tableau
            colonnes={[
              { label: "N°" }, { label: "Fournisseur" }, { label: "Projet · imputation" }, { label: "Montant TTC", droite: true },
              { label: "Livraison prévue" }, { label: "Statut" },
            ]}
            vide={lignes.length === 0 && "Aucun bon de commande"}
          >
            {lignes.map((b) => (
              <Ligne key={b.id} onClick={() => navigate(`/comptabilite/bons/${b.id}`)}>
                <Cellule gras className="whitespace-nowrap">{b.numero}</Cellule>
                <Cellule gras>{b.fournisseur}</Cellule>
                <Cellule><Double haut={b.projet} bas={b.imputation} /></Cellule>
                <Cellule droite gras>{francs(b.montant)}</Cellule>
                <Cellule gris={!b.enRetard} className={b.enRetard ? "font-bold text-[#a33a2b]" : ""}>{dateFr(b.livraisonPrevue)}{b.enRetard && " · en retard"}</Cellule>
                <Cellule><Pastille ton={STATUTS_BON[b.statut]?.ton}>{STATUTS_BON[b.statut]?.label ?? b.statut}</Pastille></Cellule>
              </Ligne>
            ))}
          </Tableau>
        </Carte>
      )}
    </Page>
  );
}
