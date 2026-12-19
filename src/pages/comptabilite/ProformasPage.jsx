import { useAction, useCompta } from "@/api/comptabilite";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Attente, Bouton, Carte, Cellule, Champ, Double, Fenetre, Ligne, LienVert, Liste, Onglets, Page, Pastille, Saisie, Tableau } from "./commun";
import { aujourdhui, dateFr } from "./formats";

const ONGLETS = [
  { cle: "TOUTES", label: "Toutes" },
  { cle: "A_ENVOYER", label: "À envoyer" },
  { cle: "EN_COURS", label: "Offres en cours" },
  { cle: "A_COMPARER", label: "À comparer" },
  { cle: "BC_EMIS", label: "Bon de commande émis" },
];
const TON = { A_ENVOYER: "gris", EN_COURS: "bleu", A_COMPARER: "moutarde", BC_EMIS: "vert" };
const ARTICLE = { designation: "", unite: "", quantite: "" };

function NouvelleDemande({ fermer }) {
  const navigate = useNavigate();
  const { data: projets = [] } = useCompta("/projets");
  const { data: fournisseurs = [] } = useCompta("/fournisseurs");
  const [objet, setObjet] = useState("");
  const [projetId, setProjetId] = useState("");
  const [ligneBudgetId, setLigne] = useState("");
  const [dateLimite, setDateLimite] = useState("");
  const [articles, setArticles] = useState([ARTICLE]);
  const [consultes, setConsultes] = useState([]);
  const creation = useAction({ succes: "Demande de pro forma créée", apres: (r) => navigate(`/comptabilite/proformas/${r.id}`) });

  const remplis = articles.filter((a) => a.designation.trim());
  const complet = objet.trim() && projetId && ligneBudgetId && remplis.length > 0 && remplis.every((a) => Number(a.quantite) > 0);
  const modifier = (i, cle, v) => setArticles(articles.map((a, j) => (j === i ? { ...a, [cle]: v } : a)));

  return (
    <Fenetre
      titre="Demande de pro forma"
      fermer={fermer}
      libelleAction="Créer la demande"
      inactif={!complet || creation.isPending}
      action={() =>
        creation.mutate({
          chemin: "/proformas",
          corps: {
            objet: objet.trim(), projetId, ligneBudgetId, dateLimite: dateLimite || null, fournisseurs: consultes,
            articles: remplis.map((a) => ({ designation: a.designation.trim(), unite: a.unite.trim(), quantite: Number(a.quantite) })),
          },
        })
      }
    >
      <Champ libelle="Objet"><Saisie value={objet} maxLength={200} onChange={(e) => setObjet(e.target.value)} autoFocus /></Champ>
      <div className="grid gap-3 min-[480px]:grid-cols-2">
        <Champ libelle="Projet">
          <Liste value={projetId} onChange={(e) => { setProjetId(e.target.value); setLigne(""); }}>
            <option value="" />
            {projets.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
          </Liste>
        </Champ>
        <Champ libelle="Date limite des offres"><Saisie type="date" min={aujourdhui()} value={dateLimite} onChange={(e) => setDateLimite(e.target.value)} /></Champ>
      </div>
      <Champ libelle="Imputation budgétaire">
        <Liste value={ligneBudgetId} disabled={!projetId} onChange={(e) => setLigne(e.target.value)}>
          <option value="" />
          {(projets.find((p) => p.id === projetId)?.lignes ?? []).map((l) => <option key={l.id} value={l.id}>{l.libelle}</option>)}
        </Liste>
      </Champ>
      <div className="text-[13px]">
        <div className="mb-1.5 grid grid-cols-[1fr_110px_80px_28px] gap-2 font-semibold"><span>Articles</span><span>Unité</span><span>Qté</span></div>
        <div className="space-y-2">
          {articles.map((a, i) => (
            <div key={i} className="grid grid-cols-[1fr_110px_80px_28px] items-center gap-2">
              <Saisie aria-label={`Désignation ${i + 1}`} value={a.designation} maxLength={200} onChange={(e) => modifier(i, "designation", e.target.value)} />
              <Saisie aria-label={`Unité ${i + 1}`} value={a.unite} maxLength={40} onChange={(e) => modifier(i, "unite", e.target.value)} />
              <Saisie aria-label={`Quantité ${i + 1}`} inputMode="decimal" value={a.quantite} onChange={(e) => modifier(i, "quantite", e.target.value.replace(",", ".").replace(/[^\d.]/g, ""))} />
              {articles.length > 1 && (
                <button type="button" aria-label={`Retirer l'article ${i + 1}`} onClick={() => setArticles(articles.filter((_, j) => j !== i))} className="text-base text-[#5b6678] hover:text-[#a33a2b]">×</button>
              )}
            </div>
          ))}
        </div>
        <LienVert className="mt-2" onClick={() => setArticles([...articles, ARTICLE])}>+ Ajouter un article</LienVert>
      </div>
      <fieldset className="text-[13px]">
        <legend className="mb-1.5 font-semibold">Fournisseurs consultés</legend>
        <div className="grid max-h-36 gap-x-4 gap-y-1.5 overflow-y-auto rounded-lg border border-[#d6dce5] p-3 min-[480px]:grid-cols-2">
          {fournisseurs.map((f) => (
            <label key={f.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#4a7c2f]"
                checked={consultes.includes(f.id)}
                onChange={(e) => setConsultes(e.target.checked ? [...consultes, f.id] : consultes.filter((x) => x !== f.id))}
              />
              {f.nom}
            </label>
          ))}
        </div>
      </fieldset>
    </Fenetre>
  );
}

export default function ProformasPage() {
  const navigate = useNavigate();
  const [onglet, setOnglet] = useState("TOUTES");
  const [creation, setCreation] = useState(false);
  const requete = useCompta("/proformas");
  const liste = requete.data ?? [];
  const dans = (cle) => liste.filter((p) => cle === "TOUTES" || p.statut === cle);
  const lignes = dans(onglet);
  const depassee = (p) => p.dateLimite && p.dateLimite <= aujourdhui() && ["A_ENVOYER", "EN_COURS"].includes(p.statut);

  return (
    <Page fil={[{ label: "Pro forma" }]} titre="Demandes de pro forma" actions={<Bouton onClick={() => setCreation(true)}>+ Demande de pro forma</Bouton>}>
      {!requete.data ? (
        <Attente requete={requete} />
      ) : (
        <Carte>
          <Onglets valeur={onglet} changer={setOnglet} options={ONGLETS.map((o) => ({ ...o, nombre: dans(o.cle).length }))} />
          <Tableau
            colonnes={[
              { label: "N°" }, { label: "Objet · demandeur" }, { label: "Projet · imputation" }, { label: "Offres reçues", droite: true },
              { label: "Date limite" }, { label: "Statut" },
            ]}
            vide={lignes.length === 0 && "Aucune demande de pro forma"}
          >
            {lignes.map((p) => (
              <Ligne key={p.id} onClick={() => navigate(`/comptabilite/proformas/${p.id}`)}>
                <Cellule gras className="whitespace-nowrap">{p.numero}</Cellule>
                <Cellule><Double gras haut={p.objet} bas={p.demandeur} /></Cellule>
                <Cellule><Double haut={p.projet} bas={p.imputation} /></Cellule>
                <Cellule droite gras>{p.recues} / {p.consultees}</Cellule>
                <Cellule gris={!depassee(p)} className={depassee(p) ? "font-semibold text-[#8a6212]" : ""}>{dateFr(p.dateLimite)}</Cellule>
                <Cellule>
                  <Pastille ton={TON[p.statut]}>{p.statut === "BC_EMIS" ? `${p.bonCommande ?? "Bon de commande"} émis` : ONGLETS.find((o) => o.cle === p.statut)?.label}</Pastille>
                </Cellule>
              </Ligne>
            ))}
          </Tableau>
        </Carte>
      )}
      {creation && <NouvelleDemande fermer={() => setCreation(false)} />}
    </Page>
  );
}
