import api from "@/api/axios";
import { getAllProjets } from "@/api/projetService";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// Équipe d'un projet constituée par la RH à partir des fiches employés.

/** Projets lancés : seuls ceux-ci reçoivent une équipe. */
export const STATUTS_LANCES = ["ACTIF", "SUSPENDU", "EN_CLOTURE"];

export const FONCTIONS = {
  CHARGE_PROJET: "Chargé de projet",
  MEMBRE: "Membre",
};

const cleEquipe = (projetId) => ["rh-equipe-projet", projetId];
const cleCandidats = (projetId) => ["rh-equipe-candidats", projetId];

export function useProjetsLances() {
  return useQuery({
    queryKey: ["rh-projets-lances"],
    queryFn: getAllProjets,
    select: (projets) => projets.filter((p) => STATUTS_LANCES.includes(p.statut)),
  });
}

export function useProjetRH(projetId) {
  return useQuery({
    queryKey: ["rh-projet", projetId],
    queryFn: () => api.get(`/api/projets/${projetId}`).then((r) => r.data),
    enabled: !!projetId,
  });
}

export function useEquipeProjet(projetId) {
  return useQuery({
    queryKey: cleEquipe(projetId),
    queryFn: () => api.get(`/api/projets/${projetId}/equipe-employes`).then((r) => r.data),
    enabled: !!projetId,
  });
}

export function useCandidatsEquipe(projetId) {
  return useQuery({
    queryKey: cleCandidats(projetId),
    queryFn: () => api.get(`/api/projets/${projetId}/equipe-employes/candidats`).then((r) => r.data),
    enabled: !!projetId,
  });
}

export function useAjouterMembreEquipe(projetId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      api.post(`/api/projets/${projetId}/equipe-employes`, payload).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cleEquipe(projetId) });
      qc.invalidateQueries({ queryKey: cleCandidats(projetId) });
    },
  });
}

export function useRetirerMembreEquipe(projetId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (employeId) => api.delete(`/api/projets/${projetId}/equipe-employes/${employeId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cleEquipe(projetId) });
      qc.invalidateQueries({ queryKey: cleCandidats(projetId) });
    },
  });
}
