import { formulaire, useAction, useCompta } from "@/api/comptabilite";
import { couleurCompte } from "@/lib/comptesTresorerie";
import { francs, jourMois } from "@/lib/tresorerieFormats";
import { Segments } from "@/pages/tresorerie/commun";
import { useState } from "react";
import { Attente, Bouton, Carte, Cellule, Champ, Depot, Fenetre, Ligne, Liste, Montant, Page, Pastille, PointCompte, Saisie, Tableau } from "./commun";
import { aujourdhui, bornes, decaler, libelleMois, moisCourant, nomCompte } from "./formats";

const TAILLE = 10;
const TYPES = [
  { cle: "TOUS", label: "Tous" },
  { cle: "ENTREE", label: "Entrées", filtre: { sens: "ENTREE" } },
  { cle: "SORTIE", label: "Sorties", filtre: { sens: "SORTIE" } },
  { cle: "VIREMENT", label: "Virements", filtre: { origine: "VIREMENT" } },
];
const ORIGINES = {
  APPEL_FONDS: { label: "AF", ton: "bleu" },
  VIREMENT: { label: "Virement", ton: "gris" },
  TRANCHE: { label: "Tranche", ton: "vert" },
  CHARGES_SOCIALES: { label: "Charges sociales", ton: "gris" },
  FRAIS_BANCAIRES: { label: "Frais bancaires", ton: "gris" },
  AUTRE: { label: "Autre", ton: "gris" },
};
const RAPPROCHE = {
  RAPPROCHE: { label: "Oui", classe: "font-semibold text-[#3d6726]" },
  PIECE_MANQUANTE: { label: "Pièce manquante", classe: "font-semibold text-[#a33a2b]" },
};
const NON = { label: "Non", classe: "text-[#5b6678]" };
const MOTIFS = ["Approvisionnement de la caisse", "Remboursement de préfinancement", "Frais de structure", "Autre"];

const soldeDe = (c) => c && `Solde : ${francs(c.disponible)}${c.plafond != null ? ` · plafond ${francs(c.plafond)}` : ""}`;

function FenetreVirement({ comptes, fermer }) {
  const caisse = comptes.find((c) => c.type === "CAISSE");
  const principal = comptes.find((c) => c.type === "COURANT") ?? comptes[0];
  const [debitId, setDebit] = useState(principal?.id ?? "");
  const [creditId, setCredit] = useState(caisse?.id ?? "");
  const [montant, setMontant] = useState("");
  const [date, setDate] = useState(aujourdhui());
  const [motif, setMotif] = useState(MOTIFS[0]);
  const [reference, setReference] = useState("");
  const [ordre, setOrdre] = useState(null);
  const virement = useAction({ succes: "Virement enregistré", apres: fermer });
  const debit = comptes.find((c) => c.id === debitId);
  const credit = comptes.find((c) => c.id === creditId);

  const m = Number(montant || 0);
  let refus = null;
  if (debitId && debitId === creditId) refus = "Les deux comptes doivent être différents";
  else if (m && debit && m > Number(debit.disponible ?? 0)) refus = "Solde insuffisant";
  else if (m && credit?.plafond != null && Number(credit.disponible ?? 0) + m > Number(credit.plafond)) refus = "Le plafond de la caisse serait dépassé";

  return (
    <Fenetre
      titre="Virement entre comptes"
      fermer={fermer}
      libelleAction="Enregistrer le virement"
      inactif={!debitId || !creditId || !m || !date || Boolean(refus) || virement.isPending}
      action={() => virement.mutate({ chemin: "/virements", corps: formulaire({ debitId, creditId, montant, date, motif, reference: reference.trim(), ordre }) })}
    >
      <div className="grid items-start gap-3 min-[480px]:grid-cols-[1fr_auto_1fr]">
        {[["Compte débité", debitId, setDebit, debit], ["Compte crédité", creditId, setCredit, credit]].map(([libelle, valeur, changer, compte], i) => [
          i === 1 && <span key="fleche" aria-hidden="true" className="hidden pt-8 text-base text-[#5b6678] min-[480px]:block">→</span>,
          <div key={libelle}>
            <Champ libelle={libelle}>
              <Liste value={valeur} onChange={(e) => changer(e.target.value)}>
                {comptes.map((c) => <option key={c.id} value={c.id}>{nomCompte(c)}</option>)}
              </Liste>
            </Champ>
            <p className="mt-1 text-xs text-[#5b6678]">{soldeDe(compte)}</p>
          </div>,
        ])}
      </div>
      <div className="grid gap-3 min-[480px]:grid-cols-2">
        <Champ libelle="Montant"><Montant valeur={montant} changer={setMontant} /></Champ>
        <Champ libelle="Date"><Saisie type="date" max={aujourdhui()} value={date} onChange={(e) => setDate(e.target.value)} /></Champ>
      </div>
      {refus && <p className="text-[13px] font-semibold text-[#a33a2b]">{refus}</p>}
      <Champ libelle="Motif">
        <Liste value={motif} onChange={(e) => setMotif(e.target.value)}>{MOTIFS.map((x) => <option key={x}>{x}</option>)}</Liste>
      </Champ>
      <Champ libelle="Référence bancaire"><Saisie value={reference} maxLength={100} onChange={(e) => setReference(e.target.value)} /></Champ>
      <Depot libelle="Ordre de virement signé" fichier={ordre} changer={setOrdre} />
    </Fenetre>
  );
}

function FenetreMouvement({ comptes, fermer }) {
  const { data: projets = [] } = useCompta("/projets");
  const [f, setF] = useState({ compteId: comptes[0]?.id ?? "", sens: "SORTIE", montant: "", date: aujourdhui(), libelle: "", origine: "AUTRE", projetId: "", reference: "" });
  const mouvement = useAction({ succes: "Mouvement enregistré", apres: fermer });
  const changer = (cle) => (e) => setF({ ...f, [cle]: e.target.value });
  return (
    <Fenetre
      titre="Mouvement"
      fermer={fermer}
      libelleAction="Enregistrer le mouvement"
      inactif={!f.compteId || !Number(f.montant) || !f.date || !f.libelle.trim() || mouvement.isPending}
      action={() =>
        mouvement.mutate({
          chemin: "/mouvements",
          corps: { ...f, montant: Number(f.montant), libelle: f.libelle.trim(), projetId: f.projetId || null, reference: f.reference.trim() || null },
        })
      }
    >
      <Champ libelle="Compte">
        <Liste value={f.compteId} onChange={changer("compteId")}>{comptes.map((c) => <option key={c.id} value={c.id}>{nomCompte(c)}</option>)}</Liste>
      </Champ>
      <Segments libelle="Sens" valeur={f.sens} changer={(sens) => setF({ ...f, sens })} options={[{ cle: "ENTREE", label: "Entrée" }, { cle: "SORTIE", label: "Sortie" }]} />
      <Champ libelle="Libellé"><Saisie value={f.libelle} maxLength={200} onChange={changer("libelle")} /></Champ>
      <div className="grid gap-3 min-[480px]:grid-cols-2">
        <Champ libelle="Montant"><Montant valeur={f.montant} changer={(montant) => setF({ ...f, montant })} /></Champ>
        <Champ libelle="Date"><Saisie type="date" max={aujourdhui()} value={f.date} onChange={changer("date")} /></Champ>
        <Champ libelle="Origine">
          <Liste value={f.origine} onChange={changer("origine")}>
            {["TRANCHE", "CHARGES_SOCIALES", "FRAIS_BANCAIRES", "AUTRE"].map((o) => <option key={o} value={o}>{ORIGINES[o].label}</option>)}
          </Liste>
        </Champ>
        <Champ libelle="Référence"><Saisie value={f.reference} maxLength={100} onChange={changer("reference")} /></Champ>
      </div>
      <Champ libelle="Projet">
        <Liste value={f.projetId} onChange={changer("projetId")}>
          <option value="">-</option>
          {projets.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
        </Liste>
      </Champ>
    </Fenetre>
  );
}

/** Cinq pages au plus, autour de la page courante. */
function Pagination({ page, pages, changer }) {
  if (pages <= 1) return null;
  const debut = Math.max(1, Math.min(page - 2, pages - 4));
  const numeros = Array.from({ length: Math.min(5, pages) }, (_, i) => debut + i);
  const classe = "h-8 min-w-8 rounded-lg border px-2 text-[13px] disabled:opacity-45";
  return (
    <nav aria-label="Pages" className="mt-3 flex justify-end gap-1.5">
      <button type="button" aria-label="Page précédente" disabled={page <= 1} onClick={() => changer(page - 1)} className={`${classe} border-[#e5e7eb]`}>‹</button>
      {numeros.map((n) => (
        <button key={n} type="button" aria-current={n === page ? "page" : undefined} onClick={() => changer(n)} className={`${classe} ${n === page ? "border-[#4a7c2f] bg-[#4a7c2f] font-bold text-white" : "border-[#e5e7eb] bg-white"}`}>
          {n}
        </button>
      ))}
      <button type="button" aria-label="Page suivante" disabled={page >= pages} onClick={() => changer(page + 1)} className={`${classe} border-[#e5e7eb]`}>›</button>
    </nav>
  );
}

export default function MouvementsPage() {
  const [compteId, setCompte] = useState("TOUS");
  const [type, setType] = useState("TOUS");
  const [mois, setMois] = useState(moisCourant());
  const [page, setPage] = useState(1);
  const [fenetre, setFenetre] = useState(null);
  const comptes = useCompta("/comptes");
  const requete = useCompta("/mouvements", {
    compteId: compteId === "TOUS" ? null : compteId, ...bornes(mois), ...TYPES.find((t) => t.cle === type).filtre, page, taille: TAILLE,
  });
  const filtrer = (changer) => (v) => {
    changer(v);
    setPage(1);
  };
  const liste = comptes.data ?? [];
  const couleur = Object.fromEntries(liste.map((c, i) => [c.id, couleurCompte(i)]));
  const compteDe = (id) => liste.find((c) => c.id === id);
  const m = requete.data;

  return (
    <Page
      fil={[{ label: "Mouvements et virements" }]}
      titre="Mouvements et virements"
      actions={
        <>
          <Bouton ton="secondaire" disabled={!comptes.data} onClick={() => setFenetre("MOUVEMENT")}>+ Mouvement</Bouton>
          <Bouton disabled={!comptes.data} onClick={() => setFenetre("VIREMENT")}>+ Virement entre comptes</Bouton>
        </>
      }
    >
      {!m || !comptes.data ? (
        <Attente requete={requete.isError ? requete : comptes} />
      ) : (
        <Carte>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <Segments libelle="Compte" valeur={compteId} changer={filtrer(setCompte)} options={[{ cle: "TOUS", label: "Tous" }, ...liste.map((c) => ({ cle: c.id, label: c.nom }))]} />
            <div className="flex flex-wrap gap-2">
              <Segments libelle="Type" valeur={type} changer={filtrer(setType)} options={TYPES} />
              <span className="relative">
                <select
                  aria-label="Période"
                  value={mois}
                  onChange={(e) => filtrer(setMois)(e.target.value)}
                  className="h-[34px] cursor-pointer appearance-none rounded-lg border border-[#d6dce5] bg-white pl-3 pr-7 text-[13px] font-semibold"
                >
                  {Array.from({ length: 24 }, (_, i) => decaler(moisCourant(), -i)).map((x) => <option key={x} value={x}>{libelleMois(x)}</option>)}
                </select>
                <span aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px]">▾</span>
              </span>
            </div>
          </div>
          <Tableau
            colonnes={[
              { label: "Date" }, { label: "Compte" }, { label: "Libellé" }, { label: "Origine" },
              { label: "Entrée", droite: true }, { label: "Sortie", droite: true }, { label: "Rapproché" },
            ]}
            vide={m.lignes.length === 0 && "Aucun mouvement"}
          >
            {m.lignes.map((l) => {
              const origine = ORIGINES[l.origine] ?? ORIGINES.AUTRE;
              const rapproche = RAPPROCHE[l.rapprochement] ?? NON;
              return (
                <Ligne key={l.id}>
                  <Cellule gris>{jourMois(l.date)}</Cellule>
                  <Cellule className="whitespace-nowrap"><PointCompte couleur={couleur[l.compteId]} />{nomCompte(compteDe(l.compteId) ?? { nom: l.compte })}</Cellule>
                  <Cellule>{l.libelle}</Cellule>
                  <Cellule><Pastille ton={origine.ton}>{l.origine === "APPEL_FONDS" ? `AF ${l.origineRef ?? ""}` : origine.label}</Pastille></Cellule>
                  <Cellule droite gras className="text-[#3d6726]">{francs(l.entree)}</Cellule>
                  <Cellule droite gras>{francs(l.sortie)}</Cellule>
                  <Cellule className={`whitespace-nowrap ${rapproche.classe}`}>{rapproche.label}</Cellule>
                </Ligne>
              );
            })}
          </Tableau>
          <Pagination page={page} pages={Math.ceil(m.total / TAILLE)} changer={setPage} />
        </Carte>
      )}
      {fenetre === "VIREMENT" && <FenetreVirement comptes={liste} fermer={() => setFenetre(null)} />}
      {fenetre === "MOUVEMENT" && <FenetreMouvement comptes={liste} fermer={() => setFenetre(null)} />}
    </Page>
  );
}
