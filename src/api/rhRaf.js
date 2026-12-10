// Pages Ressources humaines de l'espace RAF : /api/rh/...
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api from "@/api/axios";

export const messageErreur = (err, defaut) => err?.response?.data?.message || defaut;

export function useEmployesRaf() {
  return useQuery({
    queryKey: ["rh-raf", "employes"],
    queryFn: () => api.get("/api/rh/employes/tableau").then((r) => r.data),
  });
}

// ── Équipes projets ──────────────────────────────────────────────────────────

export function useProjetsEquipes() {
  return useQuery({
    queryKey: ["rh-raf", "equipes"],
    queryFn: () => api.get("/api/rh/equipes").then((r) => r.data),
  });
}

export function useEquipe(projetId) {
  return useQuery({
    queryKey: ["rh-raf", "equipes", projetId],
    queryFn: () => api.get(`/api/rh/equipes/${projetId}`).then((r) => r.data),
    enabled: !!projetId,
  });
}

export function useAffectables(actif) {
  return useQuery({
    queryKey: ["rh-raf", "affectables"],
    queryFn: () => api.get("/api/rh/equipes/affectables").then((r) => r.data),
    enabled: actif,
  });
}

/** Ajout (projetId) ou modification (id) d'une affectation ; l'erreur reste dans le formulaire. */
export function useEnregistrerAffectation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, projetId, ...corps }) =>
      (id ? api.put(`/api/rh/affectations/${id}`, corps) : api.post(`/api/rh/equipes/${projetId}/affectations`, corps)).then((r) => r.data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ["rh-raf"] });
      toast.success(id ? "Affectation modifiée" : "Employé affecté");
    },
  });
}

export function useRetirerAffectation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete(`/api/rh/affectations/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rh-raf"] });
      toast.success("Employé retiré de l'équipe");
    },
    onError: (err) => toast.error(messageErreur(err, "Impossible de retirer cet employé")),
  });
}

// ── Congés ───────────────────────────────────────────────────────────────────

/** Tableau de la page Congés ; mois au format « 2026-12 » pour le calendrier. */
export function useCongesRaf(mois) {
  return useQuery({
    queryKey: ["rh-raf", "conges", mois],
    queryFn: () => api.get("/api/rh/conges/tableau", { params: mois ? { mois } : {} }).then((r) => r.data),
    placeholderData: (precedent) => precedent,
  });
}

/** Validation ou refus (motif obligatoire) d'une demande, par l'étape du circuit CONGE. */
export function useDeciderConge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, refus, motif }) =>
      api.patch(`/api/conges/${id}/${refus ? "rejeter" : "approuver"}`, null, refus ? { params: { motif } } : undefined).then((r) => r.data),
    onSuccess: (_, { refus }) => {
      qc.invalidateQueries({ queryKey: ["rh-raf"] });
      qc.invalidateQueries({ queryKey: ["conges"] });
      toast.success(refus ? "Demande refusée" : "Congé validé");
    },
  });
}

// ── Évaluations ──────────────────────────────────────────────────────────────

export function useEvaluationsRaf(annee) {
  return useQuery({
    queryKey: ["rh-raf", "evaluations", annee ?? null],
    queryFn: () => api.get("/api/rh/evaluations", { params: annee ? { annee } : {} }).then((r) => r.data),
    placeholderData: (precedent) => precedent,
  });
}

export function useNouvelleCampagne() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (corps) => api.post("/api/rh/evaluations/campagnes", corps).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rh-raf", "evaluations"] });
      toast.success("Campagne créée");
    },
  });
}

/** Planification (évaluateur et date) ou note d'une évaluation ; l'erreur reste dans le formulaire. */
export function useEnregistrerEvaluation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, ...corps }) => api.patch(`/api/rh/evaluations/${id}/${action}`, corps),
    onSuccess: (_, { action }) => {
      qc.invalidateQueries({ queryKey: ["rh-raf", "evaluations"] });
      toast.success(action === "planifier" ? "Évaluation planifiée" : "Note enregistrée");
    },
  });
}
