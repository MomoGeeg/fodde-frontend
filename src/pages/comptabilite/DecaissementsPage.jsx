import { formulaire, ouvrirPiece, useAction, useCompta } from "@/api/comptabilite";
import { francs, jourMois } from "@/lib/tresorerieFormats";
import { Segments } from "@/pages/tresorerie/commun";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Attente, Bouton, Carte, Cellule, Champ, Depot, Double, Fenetre, Ligne, Liste, Onglets, Page, Pastille, Saisie, Tableau } from "./commun";
import { MODES, aujourdhui, nomCompte } from "./formats";

const REFERENCE = { ESPECES: "N° de décharge", CHEQUE: "N° de chèque", VIREMENT: "Référence du virement" };
const PIECE = { ESPECES: "Décharge signée du bénéficiaire", CHEQUE: "Copie du chèque", VIREMENT: "Avis de virement" };
const ECHEANCE = { OK: "gris", PROCHE: "moutarde", RETARD: "rouge" };

function Resume({ d }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-[10px] bg-[#f5f6f8] px-3.5 py-3">
      <div className="min-w-0 text-[13px]">
        <p className="font-semibold">{[d.beneficiaire, d.objet].filter(Boolean).join(" · ")}</p>
        <p className="text-[#5b6678]">{d.appel} · ligne {d.ligneOrdre} · {d.projet}</p>
      </div>
      <b className="shrink-0 text-lg text-[#1a1a1a] tabular-nums">{francs(d.montant)}</b>
    </div>
  );
}

function FenetrePaiement({ d, comptes, fermer }) {
  const [compteId, setCompteId] = useState(d.compteId ?? "");
  const [mode, setMode] = useState(d.mode ?? "ESPECES");
  const [reference, setReference] = useState("");
  const [date, setDate] = useState(aujourdhui());
  const [piece, setPiece] = useState(null);
  const paiement = useAction({ succes: "Paiement enregistré", apres: fermer });
  return (
    <Fenetre
      titre="Enregistrer le paiement"
      fermer={fermer}
      libelleAction="Enregistrer le paiement"
      inactif={!compteId || !reference.trim() || !date || paiement.isPending}
      action={() => paiement.mutate({ chemin: `/decaissements/${d.ligneId}/payer`, corps: formulaire({ compteId, mode, reference: reference.trim(), date, piece }) })}
    >
      <Resume d={d} />
      <Champ libelle="Compte débité">
        <Liste value={compteId} onChange={(e) => setCompteId(e.target.value)}>
          {comptes.map((c) => <option key={c.id} value={c.id}>{[nomCompte(c), c.banque].filter(Boolean).join(" · ")}</option>)}
        </Liste>
      </Champ>
      <div className="text-[13px] font-semibold">
        Mode de paiement
        <div className="mt-1.5 font-normal">
          <Segments libelle="Mode de paiement" valeur={mode} changer={setMode} options={Object.entries(MODES).map(([cle, label]) => ({ cle, label }))} />
        </div>
      </div>
      <div className="grid gap-3 min-[480px]:grid-cols-2">
        <Champ libelle={REFERENCE[mode]}><Saisie value={reference} maxLength={60} onChange={(e) => setReference(e.target.value)} /></Champ>
        <Champ libelle="Date de paiement"><Saisie type="date" value={date} max={aujourdhui()} onChange={(e) => setDate(e.target.value)} /></Champ>
      </div>
      <Depot libelle={PIECE[mode]} fichier={piece} changer={setPiece} />
    </Fenetre>
  );
}

function FenetreJustification({ d, fermer }) {
  const [justificatif, setJustificatif] = useState(null);
  const justification = useAction({ succes: "Décaissement justifié", apres: fermer });
  return (
    <Fenetre
      titre="Justifier le décaissement"
      fermer={fermer}
      libelleAction="Enregistrer le justificatif"
      inactif={!justificatif || justification.isPending}
      action={() => justification.mutate({ chemin: `/decaissements/paiements/${d.decaissementId}/justifier`, corps: formulaire({ justificatif }) })}
    >
      <Resume d={d} />
      <Depot libelle="Justificatif" fichier={justificatif} changer={setJustificatif} />
    </Fenetre>
  );
}

export default function DecaissementsPage() {
  const [params, setParams] = useSearchParams();
  const [onglet, setOnglet] = useState("A_PAYER");
  const [ouverte, setOuverte] = useState(null);
  const requete = useCompta("/decaissements", { onglet });
  const comptes = useCompta("/comptes");
  const p = requete.data;
  // « Payer » depuis l'accueil : la fenêtre s'ouvre sur la ligne demandée.
  const demandee = params.get("payer") && p?.lignes.find((l) => l.ligneId === params.get("payer") && !l.decaissementId);
  const d = ouverte ?? demandee;
  const fermer = () => {
    setOuverte(null);
    if (params.has("payer")) setParams({}, { replace: true });
  };

  return (
    <Page fil={[{ label: "Décaissements" }]} titre="Décaissements">
      {!p ? (
        <Attente requete={requete} />
      ) : (
        <Carte>
          <Onglets
            valeur={onglet}
            changer={setOnglet}
            options={[
              { cle: "A_PAYER", label: "À payer", nombre: p.aPayer },
              { cle: "A_JUSTIFIER", label: "Payés · à justifier", nombre: p.aJustifier },
              { cle: "JUSTIFIES", label: "Justifiés", nombre: p.justifies },
            ]}
          />
          <Tableau
            colonnes={[
              { label: "Appel de fonds" }, { label: "Bénéficiaire · objet" }, { label: "Projet · ligne" }, { label: "Montant", droite: true },
              { label: "Mode" }, { label: "Statut" }, { label: "" },
            ]}
            vide={p.lignes.length === 0 && "Aucun décaissement"}
          >
            {p.lignes.map((l) => (
              <Ligne key={l.ligneId} onClick={() => (l.justifieLe ? ouvrirPiece(`/decaissements/paiements/${l.decaissementId}/piece`) : setOuverte(l))}>
                <Cellule><Double gras haut={l.appel} bas={`Ligne ${l.ligneOrdre}`} /></Cellule>
                <Cellule><Double gras haut={l.beneficiaire} bas={l.objet} /></Cellule>
                <Cellule><Double haut={l.projet} bas={l.imputation} /></Cellule>
                <Cellule droite gras>{francs(l.montant)}</Cellule>
                <Cellule>{MODES[l.mode]}</Cellule>
                <Cellule gris className="whitespace-nowrap">{l.payeLe ? `Payé le ${jourMois(l.payeLe)}` : `Validé le ${jourMois(l.valideLe)}`}</Cellule>
                <Cellule>
                  {!l.payeLe ? (
                    <Bouton petit onClick={(e) => { e.stopPropagation(); setOuverte(l); }}>Payer</Bouton>
                  ) : l.justifieLe ? (
                    <Pastille ton="vert">{jourMois(l.justifieLe)}</Pastille>
                  ) : (
                    <Pastille ton={ECHEANCE[l.echeance]}>{l.echeance === "RETARD" ? "En retard · " : "Avant le "}{jourMois(l.dateLimite)}</Pastille>
                  )}
                </Cellule>
              </Ligne>
            ))}
          </Tableau>
        </Carte>
      )}
      {d && !d.decaissementId && comptes.data && <FenetrePaiement key={d.ligneId} d={d} comptes={comptes.data} fermer={fermer} />}
      {d?.decaissementId && <FenetreJustification key={d.ligneId} d={d} fermer={fermer} />}
    </Page>
  );
}
