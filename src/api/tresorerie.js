import api from "@/api/axios";
import { useQuery } from "@tanstack/react-query";

/** Page Trésorerie : comptes, évolution des soldes, entrées et sorties par mois. */
export function useTresorerie() {
  return useQuery({
    queryKey: ["tresorerie"],
    queryFn: () => api.get("/api/tresorerie").then((r) => r.data),
  });
}

/**
 * Mouvements d'un compte sur une période (dates ISO).
 * sens : ENTREES ou SORTIES ; rapprochement : RAPPROCHES ou NON_RAPPROCHES (tous si absent).
 */
export function useMouvementsTresorerie(compteId, du, au, sens, rapprochement) {
  return useQuery({
    queryKey: ["tresorerie", "mouvements", compteId, du, au, sens ?? null, rapprochement ?? null],
    queryFn: () =>
      api.get("/api/tresorerie/mouvements", { params: { compteId, du, au, sens, rapprochement } }).then((r) => r.data),
    enabled: Boolean(compteId && du && au),
  });
}

/** Plan de trésorerie, vue MOIS ou SEMAINE. La simulation se calcule côté page, rien n'est écrit. */
export function usePlanTresorerie(vue) {
  return useQuery({
    queryKey: ["tresorerie", "plan", vue],
    queryFn: () => api.get("/api/tresorerie/plan", { params: { vue } }).then((r) => r.data),
  });
}
