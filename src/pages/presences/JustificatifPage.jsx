// Justificatif de présence, ouvert depuis « À valider » (décision : Valider ou Renvoyer sur cette liste).
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { TIRET } from "@/lib/tresorerieFormats";
import { ouvrirDocumentJustificatif, useJustificatif } from "@/api/presences";
import { Chargement, Pastille } from "@/pages/rh/raf/commun";
import { jourCourt } from "@/pages/rh/raf/presences/commun";

const ETATS = {
  EN_ATTENTE: { label: "En attente", fond: "#fbf1dc", texte: "#8a6212" },
  VALIDE: { label: "Validé", fond: "#e8f2e1", texte: "#3d6726" },
  REFUSE: { label: "Refusé", fond: "#fbe7e4", texte: "#a33a2b" },
};

export default function JustificatifPage() {
  const { id } = useParams();
  const { data: j, isLoading, isError } = useJustificatif(id);
  if (isLoading || isError) return <Chargement erreur={isError} />;
  const etat = ETATS[j.statut] ?? ETATS.EN_ATTENTE;
  const ouvrir = () => ouvrirDocumentJustificatif(j.id).catch(() => toast.error("Impossible d'ouvrir le document"));

  return (
    <div className="space-y-4 font-inter text-[#1c2433]">
      <p className="text-[13px] text-[#5b6678]">
        <Link to="/validations" className="hover:text-[#1a1a1a] hover:underline">À valider</Link> › Justificatif de présence
      </p>
      <section className="max-w-[640px] rounded-xl border border-[#e5e7eb] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold leading-tight text-[#1a1a1a]">
              {j.nature === "ABSENCE" ? "Absence" : "Retard"} du {jourCourt(j.date)}
            </h1>
            <p className="text-[13px] text-[#5b6678]">{[j.employe, j.poste].filter(Boolean).join(" · ") || TIRET}</p>
          </div>
          <Pastille fond={etat.fond} texte={etat.texte}>{etat.label}</Pastille>
        </div>
        <p className="mt-4 whitespace-pre-line text-sm">{j.texte}</p>
        {j.documentNom && (
          <button type="button" onClick={ouvrir} className="mt-4 inline-flex h-9 items-center rounded-lg border border-[#d6dce5] bg-white px-3 text-[13px] font-semibold hover:bg-[#f5f6f8]">
            {j.documentNom}
          </button>
        )}
        {j.statut === "REFUSE" && j.motifRefus && <p className="mt-4 text-[13px] font-semibold text-[#a33a2b]">Refusé : {j.motifRefus}</p>}
      </section>
    </div>
  );
}
