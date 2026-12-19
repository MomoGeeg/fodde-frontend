import { formulaire, ouvrirPiece, useAction, useCompta } from "@/api/comptabilite";
import api from "@/api/axios";
import { messageErreur } from "@/lib/erreurs";
import { TIRET, francs } from "@/lib/tresorerieFormats";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Attente, Bouton, Carte, Cellule, Champ, Depot, Double, Fenetre, LienVert, Ligne, Liste, Montant, Page, Pastille, Saisie, Tableau } from "./commun";
import { pdfProforma } from "./documents";
import { aujourdhui, dateFr, quantite, rang } from "./formats";

const NOUVEAU = "NOUVEAU";

function AjouterOffre({ p, fermer }) {
  const { data: fournisseurs = [] } = useCompta("/fournisseurs");
  const attendues = p.offres.filter((o) => !o.recueLe);
  const [fournisseur, setFournisseur] = useState(attendues[0]?.fournisseurId ?? "");
  const [nouveau, setNouveau] = useState({ nom: "", adresse: "", telephone: "" });
  const [montant, setMontant] = useState("");
  const [delaiJours, setDelai] = useState("");
  const [date, setDate] = useState(aujourdhui());
  const [piece, setPiece] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const offre = useAction({ succes: "Offre ajoutée", apres: fermer });
  const autres = fournisseurs.filter((f) => !p.offres.some((o) => o.fournisseurId === f.id));

  // Un fournisseur pas encore consulté est d'abord ajouté à la demande, puis son offre est enregistrée.
  const enregistrer = async () => {
    setEnvoi(true);
    try {
      const base = "/api/comptabilite";
      let fournisseurId = fournisseur;
      if (fournisseur === NOUVEAU) {
        fournisseurId = (await api.post(`${base}/fournisseurs`, nouveau)).data.id;
        setFournisseur(fournisseurId);
      }
      let cible = p.offres.find((o) => o.fournisseurId === fournisseurId);
      if (!cible) {
        await api.post(`${base}/proformas/${p.id}/fournisseurs`, { fournisseurId });
        cible = (await api.get(`${base}/proformas/${p.id}`)).data.offres.find((o) => o.fournisseurId === fournisseurId);
      }
      await offre.mutateAsync({ chemin: `/proformas/${p.id}/offres/${cible.id}`, corps: formulaire({ montant, delaiJours, date, piece }) }).catch(() => {});
    } catch (e) {
      toast.error(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Fenetre
      titre="Ajouter une offre"
      fermer={fermer}
      libelleAction="Enregistrer l'offre"
      inactif={envoi || !fournisseur || (fournisseur === NOUVEAU && !nouveau.nom.trim()) || !Number(montant)}
      action={enregistrer}
    >
      <Champ libelle="Fournisseur">
        <Liste value={fournisseur} onChange={(e) => setFournisseur(e.target.value)}>
          <option value="" />
          {attendues.map((o) => <option key={o.fournisseurId} value={o.fournisseurId}>{o.fournisseur}</option>)}
          {autres.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
          <option value={NOUVEAU}>Nouveau fournisseur</option>
        </Liste>
      </Champ>
      {fournisseur === NOUVEAU && (
        <div className="grid gap-3 min-[480px]:grid-cols-3">
          <Champ libelle="Nom"><Saisie value={nouveau.nom} maxLength={150} onChange={(e) => setNouveau({ ...nouveau, nom: e.target.value })} /></Champ>
          <Champ libelle="Adresse"><Saisie value={nouveau.adresse} maxLength={200} onChange={(e) => setNouveau({ ...nouveau, adresse: e.target.value })} /></Champ>
          <Champ libelle="Téléphone"><Saisie value={nouveau.telephone} maxLength={30} onChange={(e) => setNouveau({ ...nouveau, telephone: e.target.value })} /></Champ>
        </div>
      )}
      <div className="grid gap-3 min-[480px]:grid-cols-3">
        <Champ libelle="Montant TTC"><Montant valeur={montant} changer={setMontant} /></Champ>
        <Champ libelle="Reçue le"><Saisie type="date" max={aujourdhui()} value={date} onChange={(e) => setDate(e.target.value)} /></Champ>
        <Champ libelle="Délai (jours)"><Saisie inputMode="numeric" value={delaiJours} onChange={(e) => setDelai(e.target.value.replace(/\D/g, "").slice(0, 3))} /></Champ>
      </div>
      <Depot libelle="Pro forma du fournisseur" fichier={piece} changer={setPiece} />
    </Fenetre>
  );
}

function CreerBon({ p, offre, fermer }) {
  const navigate = useNavigate();
  const [prix, setPrix] = useState({});
  const [champs, setChamps] = useState({ referenceBailleur: "", dateLivraison: "", lieuLivraison: "", modalitesPaiement: "" });
  const creation = useAction({ succes: "Bon de commande soumis à la validation", apres: (r) => navigate(`/comptabilite/bons/${r.id}`) });
  const total = p.articles.reduce((s, a) => s + Number(a.quantite) * Number(prix[a.ordre] || 0), 0);
  const depasse = total > Number(offre.montant);
  const champ = (cle) => ({ value: champs[cle], onChange: (e) => setChamps({ ...champs, [cle]: e.target.value }) });
  return (
    <Fenetre
      titre="Créer le bon de commande"
      fermer={fermer}
      libelleAction="Créer le bon de commande"
      inactif={p.articles.some((a) => !prix[a.ordre]) || total <= 0 || depasse || creation.isPending}
      action={() =>
        creation.mutate({
          chemin: `/proformas/${p.id}/bon-commande`,
          corps: { ...champs, dateLivraison: champs.dateLivraison || null, prix: p.articles.map((a) => ({ ordre: a.ordre, prixUnitaire: Number(prix[a.ordre]) })) },
        })
      }
    >
      <div className="flex items-center justify-between gap-4 rounded-[10px] bg-[#f5f6f8] px-3.5 py-3 text-[13px]">
        <span className="font-semibold">{offre.fournisseur}</span>
        <b className="text-lg text-[#1a1a1a] tabular-nums">{francs(offre.montant)}</b>
      </div>
      <Tableau colonnes={[{ label: "Désignation" }, { label: "Qté", droite: true }, { label: "Prix unitaire", className: "w-36" }, { label: "Prix total", droite: true }]}>
        {p.articles.map((a) => (
          <Ligne key={a.ordre}>
            <Cellule>{a.designation}</Cellule>
            <Cellule droite>{quantite(a.quantite)}</Cellule>
            <Cellule><Montant aria-label={`Prix unitaire ${a.designation}`} valeur={prix[a.ordre] ?? ""} changer={(v) => setPrix({ ...prix, [a.ordre]: v })} /></Cellule>
            <Cellule droite gras>{prix[a.ordre] ? francs(Number(a.quantite) * Number(prix[a.ordre])) : TIRET}</Cellule>
          </Ligne>
        ))}
        <tr>
          <Cellule gras>Total TTC</Cellule>
          <Cellule>{""}</Cellule>
          <Cellule>{""}</Cellule>
          <Cellule droite className={`font-bold ${depasse ? "text-[#a33a2b]" : ""}`}>{francs(total)}</Cellule>
        </tr>
      </Tableau>
      <div className="grid gap-3 min-[480px]:grid-cols-2">
        <Champ libelle="Référence bailleur"><Saisie maxLength={100} {...champ("referenceBailleur")} /></Champ>
        <Champ libelle="Date de livraison"><Saisie type="date" min={aujourdhui()} {...champ("dateLivraison")} /></Champ>
        <Champ libelle="Lieu de livraison"><Saisie maxLength={200} {...champ("lieuLivraison")} /></Champ>
        <Champ libelle="Modalités de paiement"><Saisie maxLength={200} {...champ("modalitesPaiement")} /></Champ>
      </div>
    </Fenetre>
  );
}

function Comparatif({ p }) {
  const navigate = useNavigate();
  const retenue = p.offres.find((o) => o.retenue);
  const [choix, setChoix] = useState(retenue?.id ?? null);
  const [motif, setMotif] = useState(p.motifChoix ?? "");
  const [fenetre, setFenetre] = useState(null);
  const choixOffre = useAction();
  const ferme = p.statut === "BC_EMIS";
  const offre = p.offres.find((o) => o.id === choix);
  const motifManquant = offre && !offre.moinsDisant && !motif.trim();

  /** Garde le choix et son motif ; l'offre la moins disante n'exige pas de motif. */
  const garder = (o, texte) => {
    if (!o || (!o.moinsDisant && !texte.trim())) return;
    if (o.retenue && (p.motifChoix ?? "") === texte.trim()) return;
    choixOffre.mutate({ methode: "put", chemin: `/proformas/${p.id}/retenue`, corps: { offreId: o.id, motif: texte.trim() } });
  };
  const choisir = (o) => {
    if (ferme || !o.recueLe) return;
    setChoix(o.id);
    garder(o, motif);
  };
  const creer = async () => {
    try {
      await choixOffre.mutateAsync({ methode: "put", chemin: `/proformas/${p.id}/retenue`, corps: { offreId: offre.id, motif: motif.trim() } });
      setFenetre("BON");
    } catch {
      // Message déjà affiché par l'action.
    }
  };

  return (
    <Carte titre="Comparatif des offres" droite={!ferme && <Bouton ton="secondaire" petit onClick={() => setFenetre("OFFRE")}>+ Ajouter une offre</Bouton>}>
      <Tableau
        colonnes={[{ label: "", className: "w-9" }, { label: "Fournisseur" }, { label: "Reçue le" }, { label: "Montant TTC", droite: true }, { label: "Délai" }, { label: "Pièce" }]}
        vide={p.offres.length === 0 && "Aucun fournisseur consulté"}
      >
        {p.offres.map((o) => (
          <Ligne key={o.id} onClick={!ferme && o.recueLe ? () => choisir(o) : undefined} className={choix === o.id ? "bg-[#f3f8ef]" : ""}>
            <Cellule>
              <input type="radio" name="offre" checked={choix === o.id} disabled={ferme || !o.recueLe} onChange={() => choisir(o)} aria-label={`Retenir ${o.fournisseur}`} className="block h-[18px] w-[18px] accent-[#4a7c2f]" />
            </Cellule>
            <Cellule><Double gras haut={o.fournisseur} bas={o.adresse} /></Cellule>
            <Cellule gris>{dateFr(o.recueLe)}</Cellule>
            <Cellule droite gras>
              {francs(o.montant)}
              {o.moinsDisant && <Pastille ton="vert" className="ml-2">Moins disant</Pastille>}
            </Cellule>
            <Cellule className="whitespace-nowrap">{o.delaiJours == null ? TIRET : `${o.delaiJours} jour${o.delaiJours > 1 ? "s" : ""}`}</Cellule>
            <Cellule>
              {o.pieceNom ? <LienVert onClick={(e) => { e.stopPropagation(); ouvrirPiece(`/proformas/offres/${o.id}/piece`); }}>Voir</LienVert> : TIRET}
            </Cellule>
          </Ligne>
        ))}
      </Tableau>
      <Champ libelle="Motif du choix" className="mt-3">
        <Saisie value={motif} maxLength={500} disabled={ferme} onChange={(e) => setMotif(e.target.value)} onBlur={() => garder(offre, motif)} className={motifManquant ? "!border-[#c0392b]" : ""} />
      </Champ>
      {p.motifRenvoi && <p className="mt-3 text-[13px] font-semibold text-[#a33a2b]">Bon de commande renvoyé : {p.motifRenvoi}</p>}
      <div className="mt-3 flex justify-end">
        {ferme ? (
          <Bouton ton="secondaire" onClick={() => navigate(`/comptabilite/bons/${p.bonCommandeId}`)}>Voir {p.bonCommande}</Bouton>
        ) : (
          <Bouton disabled={!offre || motifManquant || choixOffre.isPending} onClick={creer}>Créer le bon de commande</Bouton>
        )}
      </div>
      {fenetre === "OFFRE" && <AjouterOffre p={p} fermer={() => setFenetre(null)} />}
      {fenetre === "BON" && offre && <CreerBon p={p} offre={offre} fermer={() => setFenetre(null)} />}
    </Carte>
  );
}

export default function ProformaFiche() {
  const { id } = useParams();
  const requete = useCompta(`/proformas/${id}`);
  const envoi = useAction({ succes: "Demande marquée comme envoyée" });
  const p = requete.data;
  const fil = [{ label: "Pro forma", to: "/comptabilite/proformas" }];
  if (!p) return <Page fil={fil} titre="Demande de pro forma"><Attente requete={requete} /></Page>;
  const infos = [
    ["Projet", p.projet], ["Imputation", p.imputation], ["Demandeur", p.demandeur],
    ["Date limite des offres", dateFr(p.dateLimite)], ["Fournisseurs consultés", p.fournisseursConsultes],
  ];
  return (
    <Page
      fil={[...fil, { label: p.numero }]}
      titre={`${p.numero} · ${p.objet}`}
      actions={
        <>
          <Bouton ton="secondaire" onClick={() => pdfProforma(p)}>Télécharger la demande (PDF)</Bouton>
          {p.statut === "A_ENVOYER" && (
            <Bouton disabled={envoi.isPending || p.offres.length === 0} onClick={() => envoi.mutate({ chemin: `/proformas/${id}/envoyer` })}>Marquer comme envoyée</Bouton>
          )}
        </>
      }
    >
      <Carte>
        <dl className="flex flex-wrap gap-x-7 gap-y-3">
          {infos.map(([libelle, valeur]) => (
            <div key={libelle}>
              <dt className="text-xs text-[#5b6678]">{libelle}</dt>
              <dd className="mt-0.5 text-sm font-semibold">{valeur ?? TIRET}</dd>
            </div>
          ))}
        </dl>
      </Carte>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <Carte titre="Articles demandés">
          <Tableau colonnes={[{ label: "N°" }, { label: "Désignation" }, { label: "Unité" }, { label: "Qté", droite: true }]} vide={p.articles.length === 0 && "Aucun article"}>
            {p.articles.map((a) => (
              <Ligne key={a.ordre}>
                <Cellule gris>{rang(a.ordre)}</Cellule>
                <Cellule>{a.designation}</Cellule>
                <Cellule gris>{a.unite}</Cellule>
                <Cellule droite gras>{quantite(a.quantite)}</Cellule>
              </Ligne>
            ))}
          </Tableau>
        </Carte>
        <Comparatif key={p.id} p={p} />
      </div>
    </Page>
  );
}
