import { useQuery } from "@tanstack/react-query";
import { rapportsBailleursApi } from "@/api/rapportsBailleurs";
import { useAValider } from "@/api/circuits";
import { useValidationsRAF } from "@/api/validationsRAF";
import { useAbsentsDuJour } from "@/api/presences";
import { useCompta } from "@/api/comptabilite";

/** Rapports aux bailleurs à produire dont l'échéance tombe dans les 30 jours ou est dépassée. */
function useRapportsAProduire() {
  return useQuery({
    queryKey: ["rapports-bailleurs", "a-produire"],
    queryFn: async () => {
      const annee = new Date().getFullYear();
      const listes = await Promise.all([annee - 1, annee].map((a) => rapportsBailleursApi.liste({ annee: a }).catch(() => [])));
      const limite = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
      const uniques = [...new Map(listes.flat().map((r) => [r.id, r])).values()];
      return uniques.filter((r) => r.statut === "A_PRODUIRE" && r.echeance && r.echeance <= limite);
    },
    staleTime: 5 * 60_000,
  });
}

function Pastille({ nombre }) {
  if (!nombre) return null;
  return (
    <span className="ml-auto rounded-[10px] bg-[#c9932a] px-2 py-0.5 text-[11px] font-bold leading-4 text-[#1a1a1a] tabular-nums">
      {nombre}
    </span>
  );
}

function CompteurValidations() {
  const { data = [] } = useValidationsRAF();
  return <Pastille nombre={data.length} />;
}

/** Ce qui attend l'utilisateur d'après le moteur des circuits, tous types confondus. */
function CompteurAValider() {
  const { data = [] } = useAValider();
  return <Pastille nombre={data.length} />;
}

function CompteurRapports() {
  const { data = [] } = useRapportsAProduire();
  return <Pastille nombre={data.length} />;
}

/** Absents non justifiés du jour (Présences). */
function CompteurAbsents() {
  const { data = 0 } = useAbsentsDuJour();
  return <Pastille nombre={data} />;
}

/** Demandes à intégrer et lignes à payer (menu du comptable). */
function CompteurComptable({ cle }) {
  const { data } = useCompta("/compteurs", null, { staleTime: 60_000 });
  return <Pastille nombre={data?.[cle]} />;
}

/** Compteur affiché à droite d'une entrée du menu (`compteur` de l'entrée). */
export default function CompteurMenu({ cle }) {
  if (cle === "aValider") return <CompteurAValider />;
  if (cle === "validationsRAF") return <CompteurValidations />;
  if (cle === "rapportsAProduire") return <CompteurRapports />;
  if (cle === "absentsDuJour") return <CompteurAbsents />;
  if (cle === "appelsAPreparer" || cle === "decaissementsAPayer") return <CompteurComptable cle={cle} />;
  return null;
}
