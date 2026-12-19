import { formulaire, ouvrirPiece, useAction, useCompta } from "@/api/comptabilite";
import { TIRET, francs } from "@/lib/tresorerieFormats";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { Attente, Bouton, Carte, Cellule, Champ, Depot, Etapes, Fenetre, Ligne, LigneDocument, Page, Saisie, Tableau } from "./commun";
import Decision from "./Decision";
import { pdfBon } from "./documents";
import { useEspace } from "./espace";
import { aujourdhui, dateFr, majusculeInitiale, quantite, rang } from "./formats";

/** Les trois dépôts d'un bon : adresse, libellés et champ du fichier. */
const DEPOTS = {
  livraison: { titre: "Enregistrer la réception", champ: "bonLivraison", piece: "Bon de livraison", date: "Date de réception", succes: "Réception enregistrée" },
  facture: { titre: "Enregistrer la facture", champ: "facture", piece: "Facture du fournisseur", date: "Date de la facture", succes: "Facture enregistrée" },
  "bon-signe": { titre: "Ajouter le bon signé", champ: "fichier", piece: "Bon de commande signé", succes: "Bon signé ajouté" },
};

function FenetreDepot({ id, type, fermer }) {
  const d = DEPOTS[type];
  const [date, setDate] = useState(aujourdhui());
  const [numero, setNumero] = useState("");
  const [fichier, setFichier] = useState(null);
  const depot = useAction({ succes: d.succes, apres: fermer });
  const incomplet = type === "bon-signe" ? !fichier : !date || (type === "facture" && !numero.trim());
  return (
    <Fenetre
      titre={d.titre}
      fermer={fermer}
      libelleAction={d.titre}
      inactif={incomplet || depot.isPending}
      action={() =>
        depot.mutate({
          chemin: `/bons/${id}/${type}`,
          corps: formulaire({ date: d.date && date, numero: type === "facture" ? numero.trim() : null, [d.champ]: fichier }),
        })
      }
    >
      {d.date && (
        <div className="grid gap-3 min-[480px]:grid-cols-2">
          {type === "facture" && <Champ libelle="N° de facture"><Saisie value={numero} maxLength={60} onChange={(e) => setNumero(e.target.value)} /></Champ>}
          <Champ libelle={d.date}><Saisie type="date" max={aujourdhui()} value={date} onChange={(e) => setDate(e.target.value)} /></Champ>
        </div>
      )}
      <Depot libelle={d.piece} fichier={fichier} changer={setFichier} />
    </Fenetre>
  );
}

const detailSuivi = (e, b) => {
  const jour = e.date && dateFr(e.date);
  if (e.libelle === "Émis") return e.etat === "FAIT" ? [jour, b.signePar && `signé par ${b.signePar}`].filter(Boolean).join(" · ") : "En validation";
  if (e.etat === "FAIT") return jour || TIRET;
  if (e.libelle === "Livré" && e.etat === "EN_COURS") return "Réception à enregistrer";
  return e.libelle === "Payé" ? "Via appel de fonds" : "En attente";
};

export default function BonFiche() {
  const { id } = useParams();
  const [depot, setDepot] = useState(null);
  const { gestion, espace, retour } = useEspace({ label: "Bons de commande", to: "/comptabilite/bons" });
  const requete = useCompta(`/bons/${id}`);
  const b = requete.data;
  const proforma = useCompta(`/proformas/${b?.proformaId}`, null, { enabled: Boolean(gestion && b?.proformaId) });
  if (!b) return <Page espace={espace} fil={[retour]} titre="Bon de commande"><Attente requete={requete} /></Page>;
  const offre = proforma.data?.offres.find((o) => o.retenue);

  const infos = [
    ["Projet", b.projet],
    ["Imputation budgétaire", b.imputation],
    ["Fournisseur", [b.fournisseur, b.fournisseurAdresse].filter(Boolean).join(" · ")],
    ["Pro forma retenue", [b.proforma, offre?.recueLe && dateFr(offre.recueLe)].filter(Boolean).join(" · ")],
    ["Référence bailleur", b.referenceBailleur],
    ["Livraison", [b.livraisonPrevue && dateFr(b.livraisonPrevue), b.lieuLivraison].filter(Boolean).join(" · ")],
    ["Paiement", b.modalitesPaiement],
  ];
  const voir = (type) => () => ouvrirPiece(`/bons/${id}/documents/${type}`);
  const documents = [
    offre?.pieceNom && { nom: `Pro forma ${b.fournisseur}`, voir: () => ouvrirPiece(`/proformas/offres/${offre.id}/piece`) },
    { nom: "Bon de commande signé", voir: b.bonSigne && voir("SIGNE"), ajouter: b.statut !== "EN_VALIDATION" && "bon-signe" },
    { nom: "Bon de livraison", voir: b.bonLivraison && voir("LIVRAISON"), ajouter: b.statut === "EMIS" && "livraison" },
    b.facture && { nom: `Facture ${b.factureNumero ?? ""}`, voir: voir("FACTURE") },
  ].filter(Boolean);

  return (
    <Page
      espace={espace}
      fil={[retour, { label: b.numero }]}
      titre={`Bon de commande ${b.numero}`}
      actions={
        <>
          <Bouton ton="secondaire" onClick={() => pdfBon(b)}>Télécharger PDF</Bouton>
          {gestion && b.statut === "EMIS" && <Bouton onClick={() => setDepot("livraison")}>Enregistrer la réception</Bouton>}
          {gestion && b.statut === "LIVRE" && <Bouton onClick={() => setDepot("facture")}>Enregistrer la facture</Bouton>}
          <Decision type="ACHAT" id={id} reference={b.numero} />
        </>
      }
    >
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <Carte>
            <dl className="grid gap-x-6 gap-y-3 min-[700px]:grid-cols-2">
              {infos.map(([libelle, valeur]) => (
                <div key={libelle}>
                  <dt className="text-xs text-[#5b6678]">{libelle}</dt>
                  <dd className="mt-0.5 text-sm font-semibold">{valeur || TIRET}</dd>
                </div>
              ))}
            </dl>
          </Carte>
          <Carte titre="Articles">
            <Tableau
              colonnes={[
                { label: "N°" }, { label: "Désignation" }, { label: "Unité" }, { label: "Qté", droite: true },
                { label: "Prix unitaire", droite: true }, { label: "Prix total", droite: true },
              ]}
            >
              {b.articles.map((a) => (
                <Ligne key={a.ordre}>
                  <Cellule gris>{rang(a.ordre)}</Cellule>
                  <Cellule>{a.designation}</Cellule>
                  <Cellule gris>{a.unite}</Cellule>
                  <Cellule droite>{quantite(a.quantite)}</Cellule>
                  <Cellule droite>{francs(a.prixUnitaire)}</Cellule>
                  <Cellule droite gras>{francs(a.prixTotal)}</Cellule>
                </Ligne>
              ))}
              <tr className="border-b border-[#f0f2f6]">
                <Cellule>{""}</Cellule>
                <Cellule gras>Total TTC</Cellule>
                <td colSpan={4} className="px-2 py-2.5 text-right text-[15px] font-bold tabular-nums">{francs(b.total)}</td>
              </tr>
            </Tableau>
            <p className="mt-2.5 text-[13px] text-[#5b6678]">
              Arrêté le présent bon à la somme de : <b className="text-[#1c2433]">{majusculeInitiale(b.totalEnLettres)} TTC</b>
            </p>
          </Carte>
        </div>
        <div className="space-y-4">
          <Carte titre="Suivi">
            <Etapes etapes={b.suivi.map((e) => ({ ...e, moutarde: e.etat === "EN_COURS" && e.libelle !== "Payé", detail: detailSuivi(e, b) }))} />
          </Carte>
          <Carte titre="Documents">
            <ul className="space-y-2.5">
              {documents.map((d) =>
                d.voir ? (
                  <LigneDocument key={d.nom} nom={d.nom} action="Voir" onClick={d.voir} />
                ) : gestion && d.ajouter ? (
                  <LigneDocument key={d.nom} nom={d.nom} action="Ajouter" onClick={() => setDepot(d.ajouter)} />
                ) : (
                  <li key={d.nom} className="flex justify-between text-[13px]"><span>{d.nom}</span><span className="text-[#5b6678]">{TIRET}</span></li>
                ),
              )}
            </ul>
          </Carte>
        </div>
      </div>
      {depot && <FenetreDepot id={id} type={depot} fermer={() => setDepot(null)} />}
    </Page>
  );
}
