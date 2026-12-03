import { useQueries } from "@tanstack/react-query";
import api from "@/api/axios";

// Avancement et consommation des projets et des programmes (maquettes RP_Programmes et RP_Projets).


/** Indicateurs de chaque projet (même clé de cache que le tableau de bord RP). */
export function useIndicateursDesProjets(projets) {
  return useQueries({
    queries: projets.map((p) => ({
      queryKey: ["indicateurs", "projet", p.id],
      queryFn: async () => {
        const r = await api.get(`/api/indicateurs/projet/${p.id}`);
        return Array.isArray(r.data) ? r.data : [];
      },
      staleTime: 60_000,
    })),
  });
}

/** Avancement réel : moyenne des indicateurs (atteint sur cible, plafonné à 100 %). Null sans indicateur. */
export function avancementReel(indicateurs) {
  const taux = indicateurs
    .filter((i) => Number(i.valeurCible) > 0)
    .map((i) => Math.min(100, (Number(i.valeurAtteinte) / Number(i.valeurCible)) * 100));
  return taux.length ? taux.reduce((s, t) => s + t, 0) / taux.length : null;
}

/** Avancement attendu : temps écoulé sur la durée du projet, en %. Null sans dates. */
export function avancementAttendu(projet) {
  if (!projet.dateDebut || !projet.dateFin) return null;
  const debut = new Date(projet.dateDebut);
  const fin = new Date(projet.dateFin);
  const aujourdhui = new Date(new Date().toISOString().slice(0, 10));
  const pct = ((aujourdhui - debut) / (fin - debut)) * 100;
  return Math.max(0, Math.min(100, pct));
}

/** Budget consommé en % : dépenses validées sur budget total. Null sans budget. */
export function consommation(depense, budget) {
  const b = Number(budget) || 0;
  return b > 0 ? Math.min(100, ((Number(depense) || 0) / b) * 100) : null;
}

