import { useQuery } from "@tanstack/react-query";
import api from "@/api/axios";

/** Fiche projet (vue pilotage) : avancement, indicateurs, sous-activités, localités, budget. */
export function usePilotageProjet(id) {
  return useQuery({
    queryKey: ["projet", id, "pilotage"],
    queryFn: () => api.get(`/api/projets/${id}/pilotage`).then((r) => r.data),
    enabled: !!id,
  });
}
