import api from "@/api/axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// Programmes : regroupent des projets. Le budget est la somme des budgets des projets.
const KEYS = { liste: () => ["programmes"] };

export const STATUTS_PROGRAMME = {
  EN_PREPARATION: { libelle: "En préparation", classe: "bg-gray-100 text-gray-600" },
  EN_COURS: { libelle: "En cours", classe: "bg-green-100 text-green-700" },
  CLOTURE: { libelle: "Clôturé", classe: "bg-purple-100 text-purple-700" },
};

export function useProgrammes() {
  return useQuery({
    queryKey: KEYS.liste(),
    queryFn: async () => {
      const r = await api.get("/api/programmes");
      return Array.isArray(r.data) ? r.data : [];
    },
    staleTime: 60_000,
  });
}

export function useCreerProgramme() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => api.post("/api/programmes", payload).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.liste() }),
  });
}
