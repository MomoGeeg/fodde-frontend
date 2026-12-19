// Accueil du comptable : chiffres, demandes à traiter, alertes, décaissements par projet et soldes.
import { useCompta } from "@/api/comptabilite";
import { couleurCompte } from "@/lib/comptesTresorerie";
import { MOIS_LONGS, francs, jourMois, m1 } from "@/lib/tresorerieFormats";
import {
  Attente, Bouton, Carte, Cellule, Double, GrilleKpi, Kpi, Ligne, Onglets, Page, Pastille, PointCompte, Tableau,
} from "@/pages/comptabilite/commun";
import { ilYaJours, nomCompte } from "@/pages/comptabilite/formats";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const TYPES_ALERTE = {
  PIECE: { label: "Pièce", ton: "rouge" },
  CIRCUIT: { label: "Circuit", ton: "moutarde" },
  BANQUE: { label: "Banque", ton: "rouge" },
  ACHAT: { label: "Achat", ton: "moutarde" },
  BUDGET: { label: "Budget", ton: "bleu" },
};
const ETAPE = { SOUS_ACTIVITE: "validée RAF", MISSION: "validée RAF", ACHAT: "validée RAF", FACTURE: "facture reçue" };
const millions = (v) => `${m1(v)} M`;

export default function TableauDeBordComptable() {
  const requete = useCompta("/tableau-de-bord");
  const [onglet, setOnglet] = useState("APPELS");
  const navigate = useNavigate();
  const t = requete.data;
  if (!t) return <Page titre="Tableau de bord"><Attente requete={requete} /></Page>;

  const preparer = (d) => navigate(`/comptabilite/appels?demande=${d.id}`);
  const payer = (d) => navigate(`/comptabilite/decaissements?payer=${d.ligneId}`);
  const totalProjets = t.decaissementsParProjet.reduce((s, p) => s + Number(p.montant), 0);
  const maxProjet = Math.max(1, ...t.decaissementsParProjet.map((p) => Number(p.montant)));
  const totalSoldes = t.comptes.reduce((s, c) => s + Number(c.solde ?? 0), 0);
  const appels = onglet === "APPELS";

  return (
    <Page titre="Tableau de bord">
      <GrilleKpi>
        <Kpi libelle="Appels de fonds à préparer" valeur={t.appelsAPreparer} note={`Dont ${t.appelsAnciens} depuis plus de 3 jours`} ton="moutarde" bande="#c9932a" />
        <Kpi libelle="Décaissements à payer" valeur={t.decaissementsAPayer} note={`${francs(t.montantAPayer)} validés`} bande="#4a7c2f" />
        <Kpi
          libelle="Bons de commande en cours"
          valeur={t.bonsEnCours}
          note={`${t.livraisonsEnRetard} livraison${t.livraisonsEnRetard > 1 ? "s" : ""} en retard`}
          ton={t.livraisonsEnRetard ? "rouge" : "gris"}
          bande="#3d7a8c"
        />
        <Kpi libelle="Mouvements non rapprochés" valeur={t.nonRapproches} note={`Dernier rapprochement : ${jourMois(t.dernierRapprochement)}`} ton="rouge" bande="#c0392b" />
      </GrilleKpi>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Carte
          titre="À traiter"
          droite={
            <Link to={appels ? "/comptabilite/appels" : "/comptabilite/decaissements"} className="text-[13px] font-semibold text-[#3d6726] underline">
              Tout voir
            </Link>
          }
        >
          <Onglets
            valeur={onglet}
            changer={setOnglet}
            options={[
              { cle: "APPELS", label: "Appels de fonds à préparer", nombre: t.appelsAPreparer },
              { cle: "PAIEMENTS", label: "Décaissements à payer", nombre: t.decaissementsAPayer },
            ]}
          />
          <Tableau
            colonnes={[
              { label: "Réf." }, { label: "Objet · demandeur" }, { label: "Projet · ligne" },
              { label: "Montant", droite: true }, { label: appels ? "Reçue" : "Statut" }, { label: "" },
            ]}
            vide={(appels ? t.aPreparer : t.aPayer).length === 0 && (appels ? "Aucune demande à intégrer" : "Aucun décaissement à payer")}
          >
            {appels
              ? t.aPreparer.slice(0, 5).map((d) => (
                  <Ligne key={d.id} onClick={() => preparer(d)}>
                    <Cellule gris className="whitespace-nowrap">{d.ref}</Cellule>
                    <Cellule>
                      <Double haut={d.objet} bas={[d.demandeur, ETAPE[d.origine]].filter(Boolean).join(" · ")} className="font-semibold text-[#3d6726]" />
                    </Cellule>
                    <Cellule><Double haut={d.projet} bas={d.imputation} /></Cellule>
                    <Cellule droite gras>{francs(d.montant)}</Cellule>
                    <Cellule gris={d.joursAttente <= 3} className={`whitespace-nowrap ${d.joursAttente > 3 ? "font-semibold text-[#8a6212]" : ""}`}>
                      {ilYaJours(d.joursAttente)}
                    </Cellule>
                    <Cellule droite><Bouton petit onClick={(e) => { e.stopPropagation(); preparer(d); }}>Préparer</Bouton></Cellule>
                  </Ligne>
                ))
              : t.aPayer.slice(0, 5).map((d) => (
                  <Ligne key={d.ligneId} onClick={() => payer(d)}>
                    <Cellule gris>{d.appel}</Cellule>
                    <Cellule><Double haut={d.objet} bas={d.beneficiaire} className="font-semibold text-[#3d6726]" /></Cellule>
                    <Cellule><Double haut={d.projet} bas={d.imputation} /></Cellule>
                    <Cellule droite gras>{francs(d.montant)}</Cellule>
                    <Cellule gris className="whitespace-nowrap">Validé le {jourMois(d.valideLe)}</Cellule>
                    <Cellule droite><Bouton petit onClick={(e) => { e.stopPropagation(); payer(d); }}>Payer</Bouton></Cellule>
                  </Ligne>
                ))}
          </Tableau>
        </Carte>

        <Carte titre="Alertes">
          {t.alertes.length === 0 ? (
            <p className="text-[13px] text-[#5b6678]">Aucune alerte</p>
          ) : (
            <ul className="space-y-2.5">
              {t.alertes.map((a, i) => (
                <li key={i} className="flex items-start gap-2.5 rounded-lg bg-[#f5f6f8] p-2.5">
                  <Pastille ton={TYPES_ALERTE[a.type]?.ton} className="w-[82px] shrink-0 text-center">{TYPES_ALERTE[a.type]?.label ?? a.type}</Pastille>
                  <span className="min-w-0">
                    <span className="block text-[13px]">{a.titre}</span>
                    <span className="block text-xs text-[#5b6678]">{a.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Carte>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Carte
          titre={`Décaissements par projet · ${MOIS_LONGS[Number((t.moisDecaissements ?? "").slice(5, 7)) - 1] ?? ""}`}
          droite={<b className="text-sm">{millions(totalProjets)}</b>}
        >
          {t.decaissementsParProjet.length === 0 ? (
            <p className="text-[13px] text-[#5b6678]">Aucun décaissement</p>
          ) : (
            <ul className="space-y-3">
              {t.decaissementsParProjet.map((p) => (
                <li key={`${p.projet}-${p.bailleur}`}>
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="min-w-0">{p.projet}{p.bailleur && <span className="text-[#5b6678]"> · {p.bailleur}</span>}</span>
                    <b className="shrink-0 tabular-nums">{millions(p.montant)}</b>
                  </div>
                  <div className="mt-1.5 h-2.5 rounded-full bg-[#eef1f5]">
                    <div className="h-2.5 rounded-full bg-[#4a7c2f]" style={{ width: `${(Number(p.montant) / maxProjet) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Carte>

        <Carte titre="Soldes des comptes" droite={<b className="text-sm">{millions(totalSoldes)}</b>}>
          <Tableau
            colonnes={[{ label: "Compte" }, { label: "Solde", droite: true }, { label: "Rapprochement", className: "w-[38%]" }]}
            vide={t.comptes.length === 0 && "Aucun compte"}
          >
            {t.comptes.map((c, i) => (
              <Ligne key={c.id}>
                <Cellule gras><PointCompte couleur={couleurCompte(i)} />{nomCompte(c)}</Cellule>
                <Cellule droite gras>{c.solde == null ? null : millions(c.solde)}</Cellule>
                <Cellule>
                  {c.ecart != null ? (
                    <Pastille ton="rouge">Écart {francs(c.ecart)}</Pastille>
                  ) : c.dernierRapprochement ? (
                    <Pastille ton="vert">Au {jourMois(c.dernierRapprochement)}</Pastille>
                  ) : null}
                </Cellule>
              </Ligne>
            ))}
          </Tableau>
        </Carte>
      </div>
    </Page>
  );
}
