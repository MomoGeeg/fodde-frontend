// Moteur des circuits de validation (serveur) : ce qui attend la personne connectée.
import api from "@/api/axios";
import { useQuery } from "@tanstack/react-query";

/** Demandes dont l'étape courante attend un rôle de l'utilisateur (jamais les siennes). */
export function useAValider(actif = true) {
  return useQuery({
    queryKey: ["circuits", "a-valider"],
    queryFn: () => api.get("/api/circuits/a-valider").then((r) => (Array.isArray(r.data) ? r.data : [])),
    enabled: actif,
    staleTime: 60_000,
  });
}
