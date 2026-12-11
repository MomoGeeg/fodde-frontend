// Fiche de présence d'un employé (maquette Présences RAF, page 3).
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useFichePresence } from "@/api/presences";
import { Chargement } from "../commun";
import { FilAriane, boutonContour, moisCourant, nomEmploye } from "./commun";
import FicheVue from "./FicheVue";

export default function FichePresencePage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const courant = moisCourant();
  const mois = /^\d{4}-\d{2}$/.test(params.get("mois") ?? "") && params.get("mois") <= courant ? params.get("mois") : courant;
  const { data: f, isLoading, isError } = useFichePresence(id, mois);

  if (isLoading || isError) return <Chargement erreur={isError} />;
  return (
    <FicheVue
      f={f}
      mois={mois}
      courant={courant}
      setMois={(m) => setParams({ mois: m })}
      fil={
        <FilAriane
          etapes={[
            { libelle: "Espace RAF" },
            { libelle: "Présences", to: "/rh/presences" },
            { libelle: "Récapitulatif", to: `/rh/presences/recapitulatif?mois=${mois}` },
            { libelle: nomEmploye(f.employe) },
          ]}
        />
      }
      action={<Link to={`/rh/employes/${f.employe.id}`} className={boutonContour}>Dossier de l'employé</Link>}
    />
  );
}
