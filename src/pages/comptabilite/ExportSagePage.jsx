import { exporterSage, useCompta } from "@/api/comptabilite";
import { francs, jourMois } from "@/lib/tresorerieFormats";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Attente, Bouton, Carte, Cellule, GrilleKpi, Kpi, Ligne, NavMois, Onglets, Page, Pastille, Tableau } from "./commun";
import { moisCourant } from "./formats";

const ONGLETS = [
  { cle: "TOUTES", label: "Toutes" },
  { cle: "PRETE", label: "Prêtes" },
  { cle: "COMPTE_MANQUANT", label: "À compléter" },
  { cle: "EXPORTEE", label: "Déjà exportées" },
];
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

export default function ExportSagePage() {
  const queryClient = useQueryClient();
  const [mois, setMois] = useState(moisCourant());
  const [onglet, setOnglet] = useState("TOUTES");
  const [generation, setGeneration] = useState(false);
  const requete = useCompta("/sage", { mois });
  const s = requete.data;
  const dans = (cle) => [...(s?.lignes ?? [])].reverse().filter((l) => cle === "TOUTES" || l.etat === cle);
  const lignes = dans(onglet);

  const generer = async () => {
    setGeneration(true);
    try {
      await exporterSage(mois);
      toast.success("Fichier Sage généré");
      queryClient.invalidateQueries({ queryKey: ["comptabilite"] });
    } catch {
      toast.error("Le fichier Sage n'a pas pu être généré.");
    } finally {
      setGeneration(false);
    }
  };

  return (
    <Page fil={[{ label: "Export Sage" }]} titre="Export Sage" actions={<Bouton disabled={!s?.pretes || generation} onClick={generer}>Générer le fichier Sage</Bouton>}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <NavMois mois={mois} changer={setMois} />
        <Pastille ton="moutarde">Format d'import Sage à confirmer</Pastille>
      </div>
      {!s ? (
        <Attente requete={requete} />
      ) : (
        <>
          <GrilleKpi>
            <Kpi
              libelle="Opérations du mois"
              valeur={s.operations}
              note={[pluriel(s.sorties, "sortie"), pluriel(s.entrees, "entrée"), pluriel(s.virements, "virement")].join(" · ")}
              bande="#3d7a8c"
            />
            <Kpi libelle="Prêtes à exporter" valeur={s.pretes} note={francs(s.montantPret)} bande="#4a7c2f" />
            <Kpi libelle="Sans justificatif" valeur={s.sansJustificatif} note="Exportables, à régulariser" ton="moutarde" bande="#c9932a" />
            <Kpi libelle="Sans compte Sage" valeur={s.sansCompte} note="À compléter avant export" ton="rouge" bande="#c0392b" />
          </GrilleKpi>
          <Carte>
            <Onglets valeur={onglet} changer={setOnglet} options={ONGLETS.map((o) => ({ ...o, nombre: dans(o.cle).length }))} />
            <Tableau
              colonnes={[
                { label: "Date" }, { label: "Journal" }, { label: "Pièce" }, { label: "Libellé" }, { label: "Compte Sage" }, { label: "Analytique" },
                { label: "Montant", droite: true }, { label: "Justificatif" }, { label: "État" },
              ]}
              vide={lignes.length === 0 && "Aucune opération"}
            >
              {lignes.map((l) => (
                <Ligne key={l.id}>
                  <Cellule gris>{jourMois(l.date)}</Cellule>
                  <Cellule gras>{l.journal}</Cellule>
                  <Cellule>{l.piece}</Cellule>
                  <Cellule>{l.libelle}</Cellule>
                  <Cellule gras>{l.compteSage ?? <Link to="/comptabilite/parametres" className="whitespace-nowrap text-[#a33a2b] hover:underline">À renseigner</Link>}</Cellule>
                  <Cellule gris className="text-xs">{l.analytique}</Cellule>
                  <Cellule droite gras>{francs(l.debit ?? l.credit)}</Cellule>
                  <Cellule className={`font-semibold ${l.justificatif ? "text-[#3d6726]" : "text-[#8a6212]"}`}>{l.justificatif ? "Joint" : "Manquant"}</Cellule>
                  <Cellule>
                    {l.etat === "EXPORTEE" ? (
                      <Pastille>Exportée le {jourMois(l.exporteeLe)}</Pastille>
                    ) : l.etat === "PRETE" ? (
                      <Pastille ton="vert">Prête</Pastille>
                    ) : (
                      <Pastille ton="rouge">Compte manquant</Pastille>
                    )}
                  </Cellule>
                </Ligne>
              ))}
            </Tableau>
          </Carte>
        </>
      )}
    </Page>
  );
}
