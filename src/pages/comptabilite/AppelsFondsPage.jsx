import { useAction, useCompta } from "@/api/comptabilite";
import { francs, jourMois } from "@/lib/tresorerieFormats";
import { Segments } from "@/pages/tresorerie/commun";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Attente, Bouton, Carte, Cellule, Double, Ligne, Onglets, Page, Pastille, Tableau } from "./commun";
import { STATUTS_APPEL, dateFr, nomCompte } from "./formats";

const ONGLETS = [
  { cle: "TOUS", label: "Tous", statuts: null },
  { cle: "VALIDATION", label: "En validation", statuts: ["VALIDATION_RAF", "VALIDATION_RP"] },
  { cle: "A_PAYER", label: "À payer", statuts: ["VALIDE", "DECAISSE_PARTIEL"] },
  { cle: "DECAISSES", label: "Décaissés", statuts: ["DECAISSE"] },
];

function DemandesAIntegrer({ demandes, comptes }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const demandee = demandes.find((d) => d.id === params.get("demande"));
  const [compte, setCompte] = useState(demandee?.compteId ?? "TOUS");
  const [choix, setChoix] = useState(() => new Set(demandee ? [demandee.id] : []));
  const creation = useAction({ succes: "Appel de fonds créé", apres: (r) => navigate(`/comptabilite/appels/${r.id}`) });

  const lignes = demandes.filter((d) => compte === "TOUS" || d.compteId === compte);
  const retenues = demandes.filter((d) => choix.has(d.id));
  const banques = new Set(retenues.map((d) => d.compteId));
  const total = retenues.reduce((s, d) => s + Number(d.montant), 0);
  const basculer = (id) =>
    setChoix((avant) => {
      const suite = new Set(avant);
      if (!suite.delete(id)) suite.add(id);
      return suite;
    });

  return (
    <Carte
      titre="Demandes validées à intégrer"
      droite={
        <Segments
          libelle="Compte"
          valeur={compte}
          changer={setCompte}
          options={[{ cle: "TOUS", label: "Tous" }, ...comptes.filter((c) => c.type !== "CAISSE").map((c) => ({ cle: c.id, label: c.nom }))]}
        />
      }
    >
      <Tableau
        colonnes={[
          { label: "", className: "w-11" }, { label: "Réf." }, { label: "Objet · demandeur" }, { label: "Projet · ligne budgétaire" },
          { label: "Compte" }, { label: "Montant", droite: true }, { label: "Validée le" },
        ]}
        vide={lignes.length === 0 && "Aucune demande à intégrer"}
      >
        {lignes.map((d) => (
          <Ligne key={d.id} onClick={() => basculer(d.id)}>
            <Cellule>
              <input
                type="checkbox"
                checked={choix.has(d.id)}
                onChange={() => basculer(d.id)}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Sélectionner ${d.ref}`}
                className="block h-[18px] w-[18px] accent-[#4a7c2f]"
              />
            </Cellule>
            <Cellule gris className="whitespace-nowrap">{d.ref}</Cellule>
            <Cellule><Double gras haut={d.objet} bas={d.demandeur} /></Cellule>
            <Cellule><Double haut={d.projet} bas={d.imputation} /></Cellule>
            <Cellule>{d.compte}</Cellule>
            <Cellule droite gras>{francs(d.montant)}</Cellule>
            <Cellule gris={d.joursAttente <= 3} className={d.joursAttente > 3 ? "font-semibold text-[#8a6212]" : ""}>{jourMois(d.valideeLe)}</Cellule>
          </Ligne>
        ))}
      </Tableau>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-4">
        {banques.size > 1 ? (
          <p className="text-[13px] font-semibold text-[#a33a2b]">Une seule banque par appel de fonds</p>
        ) : (
          <p className="text-[13px] font-semibold text-[#5b6678]">
            {retenues.length} ligne{retenues.length > 1 ? "s" : ""} · {francs(total)}
            {retenues.length > 0 && ` · ${nomCompte(comptes.find((c) => c.id === retenues[0].compteId))}`}
          </p>
        )}
        <Bouton
          disabled={banques.size !== 1 || creation.isPending}
          onClick={() => creation.mutate({ chemin: "/appels", corps: { demandes: retenues.map((d) => ({ origine: d.origine, id: d.id })) } })}
        >
          Créer l'appel de fonds
        </Bouton>
      </div>
    </Carte>
  );
}

export default function AppelsFondsPage() {
  const navigate = useNavigate();
  const [onglet, setOnglet] = useState("TOUS");
  const demandes = useCompta("/demandes-integrables");
  const comptes = useCompta("/comptes");
  const appels = useCompta("/appels");
  const liste = appels.data ?? [];
  const dans = (o) => liste.filter((a) => !o.statuts || o.statuts.includes(a.statut));
  const lignes = dans(ONGLETS.find((o) => o.cle === onglet));

  return (
    <Page fil={[{ label: "Appels de fonds" }]} titre="Appels de fonds">
      {demandes.data && comptes.data ? (
        <DemandesAIntegrer demandes={demandes.data} comptes={comptes.data} />
      ) : (
        <Attente requete={demandes.isError ? demandes : comptes} />
      )}
      {appels.data ? (
        <Carte
          titre="Appels de fonds"
          droite={<Onglets filet={false} valeur={onglet} changer={setOnglet} options={ONGLETS.map((o) => ({ ...o, nombre: dans(o).length }))} />}
        >
          <Tableau
            colonnes={[
              { label: "N°" }, { label: "Compte" }, { label: "Date" }, { label: "Lignes", droite: true },
              { label: "Montant appelé", droite: true }, { label: "Statut", className: "w-[20%]" },
            ]}
            vide={lignes.length === 0 && "Aucun appel de fonds"}
          >
            {lignes.map((a) => (
              <Ligne key={a.id} onClick={() => navigate(`/comptabilite/appels/${a.id}`)}>
                <Cellule gras>{a.numero}</Cellule>
                <Cellule>{a.compte}</Cellule>
                <Cellule gris>{dateFr(a.date)}</Cellule>
                <Cellule droite>{a.lignes}</Cellule>
                <Cellule droite gras>{francs(a.montant)}</Cellule>
                <Cellule><Pastille ton={STATUTS_APPEL[a.statut]?.ton}>{STATUTS_APPEL[a.statut]?.label ?? a.statut}</Pastille></Cellule>
              </Ligne>
            ))}
          </Tableau>
        </Carte>
      ) : (
        <Attente requete={appels} />
      )}
    </Page>
  );
}
