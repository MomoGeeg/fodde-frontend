import api from "@/api/axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// Programmes : regroupent des projets ; sans bailleur ni budget propre (somme de leurs projets).
const KEYS = { liste: () => ["programmes"], fiche: (id) => ["programmes", id] };

export const DOMAINES_PROGRAMME = [
  "Sécurité alimentaire",
  "Agriculture",
  "Santé",
  "Éducation",
  "Protection de l'enfance",
  "Gouvernance",
  "Genre et droits humains",
];

export const STATUTS_PROGRAMME = {
  BROUILLON: { libelle: "En préparation", classe: "bg-gray-100 text-gray-600" },
  EN_VALIDATION: { libelle: "En validation", classe: "bg-orange-100 text-orange-700" },
  EN_COURS: { libelle: "En cours", classe: "bg-green-100 text-green-700" },
  SUSPENDU: { libelle: "Suspendu", classe: "bg-yellow-100 text-yellow-800" },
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

export function useProgramme(id) {
  return useQuery({
    queryKey: KEYS.fiche(id),
    queryFn: () => api.get(`/api/programmes/${id}`).then((r) => r.data),
    enabled: !!id,
  });
}

/** Fiche de pilotage : avancement mensuel, résultats, financements, tranches, rapports bailleurs. */
export function usePilotageProgramme(id) {
  return useQuery({
    queryKey: [...KEYS.fiche(id), "pilotage"],
    queryFn: () => api.get(`/api/programmes/${id}/pilotage`).then((r) => r.data),
    enabled: !!id,
  });
}

/** Comptes pouvant coordonner un programme : responsable des programmes, chargé de programme, SE. */
export function usePersonnesCoordination() {
  return useQuery({
    queryKey: ["projets", "personnes"],
    queryFn: () => api.get("/api/projets/personnes").then((r) => (Array.isArray(r.data) ? r.data : [])),
    select: (liste) =>
      liste.filter((p) =>
        p.roles?.some((r) =>
          ["ROLE_RESPONSABLE_PROGRAMMES", "ROLE_CHARGE_PROGRAMME", "ROLE_SE"].includes(r),
        ),
      ),
  });
}

/** Création (id absent) ou modification (id présent) d'une fiche programme. */
export function useEnregistrerProgramme(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      id ? api.put(`/api/programmes/${id}`, payload).then((r) => r.data) : api.post("/api/programmes", payload).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.liste() });
      if (id) qc.invalidateQueries({ queryKey: KEYS.fiche(id) });
    },
  });
}

/** Soumission par le responsable des programmes (brouillon vers en validation). */
export function useSoumettreProgramme() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.patch(`/api/programmes/${id}/soumettre`).then((r) => r.data),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: KEYS.liste() });
      qc.invalidateQueries({ queryKey: KEYS.fiche(id) });
    },
  });
}

/** Validation par le RAF ou par le Directeur exécutif. */
export function useValiderProgramme(role) {
  const qc = useQueryClient();
  const chemin = role === "RAF" ? "valider-raf" : "valider-se";
  return useMutation({
    mutationFn: (id) => api.patch(`/api/programmes/${id}/${chemin}`).then((r) => r.data),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: KEYS.liste() });
      qc.invalidateQueries({ queryKey: KEYS.fiche(id) });
    },
  });
}

/** Rattache un projet au programme (le projet est déplacé s'il appartenait à un autre). */
export function useRattacherProjet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ programmeId, projetId }) =>
      api.put(`/api/programmes/${programmeId}/projets/${projetId}`).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.liste() });
      qc.invalidateQueries({ queryKey: ["projets"] });
    },
  });
}

/** Retire un projet du programme ; le projet reste, sans programme. */
export function useRetirerProjet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ programmeId, projetId }) =>
      api.delete(`/api/programmes/${programmeId}/projets/${projetId}`).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.liste() });
      qc.invalidateQueries({ queryKey: ["projets"] });
    },
  });
}
