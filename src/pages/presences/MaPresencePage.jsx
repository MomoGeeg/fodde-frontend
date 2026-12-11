// Ma présence : fiche de présence de la personne connectée, avec ses justificatifs.
import { useSearchParams } from "react-router-dom";
import { useMaPresence } from "@/api/presences";
import { messageErreur } from "@/api/rhRaf";
import { Chargement } from "@/pages/rh/raf/commun";
import { FilAriane, moisCourant } from "@/pages/rh/raf/presences/commun";
import FicheVue from "@/pages/rh/raf/presences/FicheVue";

export default function MaPresencePage() {
  const [params, setParams] = useSearchParams();
  const courant = moisCourant();
  const mois = /^\d{4}-\d{2}$/.test(params.get("mois") ?? "") && params.get("mois") <= courant ? params.get("mois") : courant;
  const { data: f, isLoading, isError, error } = useMaPresence(mois);

  if (isLoading) return <Chargement />;
  if (isError) {
    return (
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-6 font-inter text-sm text-[#5b6678]">
        {messageErreur(error, "Impossible de charger votre présence.")}
      </div>
    );
  }
  return (
    <FicheVue
      f={f}
      mois={mois}
      courant={courant}
      setMois={(m) => setParams({ mois: m })}
      fil={<FilAriane etapes={[{ libelle: "Ma présence" }]} />}
      peutJustifier
    />
  );
}
