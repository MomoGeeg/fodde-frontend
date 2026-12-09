import api from "@/api/axios";
import { useQuery } from "@tanstack/react-query";

/** Page Trésorerie : comptes, évolution des soldes, entrées et sorties par mois, prévision à 30 jours. */
export function useTresorerie() {
  return useQuery({
    queryKey: ["tresorerie"],
    queryFn: () => api.get("/api/tresorerie").then((r) => r.data),
  });
}

/** Mouvements d'un compte sur une période (dates ISO). */
export function useMouvementsTresorerie(compteId, du, au) {
  return useQuery({
    queryKey: ["tresorerie", "mouvements", compteId, du, au],
    queryFn: () => api.get("/api/tresorerie/mouvements", { params: { compteId, du, au } }).then((r) => r.data),
    enabled: Boolean(compteId && du && au),
  });
}
