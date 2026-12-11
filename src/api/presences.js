// Présences de la RAF : /api/rh/presences/...
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/api/axios";

const CLE = ["presences"];

export function useListeJour(date) {
  return useQuery({
    queryKey: [...CLE, "jour", date],
    queryFn: () => api.get("/api/rh/presences/jour", { params: { date } }).then((r) => r.data),
    enabled: !!date,
  });
}

export function useRecapMois(mois) {
  return useQuery({
    queryKey: [...CLE, "mois", mois],
    queryFn: () => api.get("/api/rh/presences/mois", { params: { mois } }).then((r) => r.data),
    enabled: !!mois,
  });
}

export function useFichePresence(id, mois) {
  return useQuery({
    queryKey: [...CLE, "fiche", id, mois],
    queryFn: () => api.get(`/api/rh/presences/employes/${id}`, { params: { mois } }).then((r) => r.data),
    enabled: !!id && !!mois,
  });
}

/** Absents non justifiés du jour (pastille du menu). */
export function useAbsentsDuJour() {
  return useQuery({
    queryKey: [...CLE, "absents-du-jour"],
    queryFn: () => api.get("/api/rh/presences/absents-du-jour").then((r) => r.data?.nombre ?? 0),
    staleTime: 5 * 60_000,
  });
}

export function useCloturerMois() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mois) => api.post(`/api/rh/presences/clotures/${mois}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: CLE }),
  });
}

export function useApercuImport() {
  return useMutation({
    mutationFn: (lignes) => api.post("/api/rh/presences/import/apercu", { lignes }).then((r) => r.data),
  });
}

export function useImporterPointages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (lignes) => api.post("/api/rh/presences/import", { lignes }).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: CLE }),
  });
}

// ── Ma présence et justificatifs ─────────────────────────────────────────────

export function useMaPresence(mois) {
  return useQuery({
    queryKey: [...CLE, "moi", mois],
    queryFn: () => api.get("/api/presences/moi", { params: { mois } }).then((r) => r.data),
    enabled: !!mois,
    retry: false,
  });
}

/** Dépôt : texte obligatoire, fichier facultatif (PDF, JPG ou PNG). */
export function useDeposerJustificatif() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ date, texte, fichier }) => {
      const corps = new FormData();
      corps.append("date", date);
      corps.append("texte", texte);
      if (fichier) corps.append("fichier", fichier);
      return api.post("/api/presences/justificatifs", corps).then((r) => r.data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CLE });
      qc.invalidateQueries({ queryKey: ["circuits"] });
    },
  });
}

export function useJustificatif(id) {
  return useQuery({
    queryKey: [...CLE, "justificatif", id],
    queryFn: () => api.get(`/api/presences/justificatifs/${id}`).then((r) => r.data),
    enabled: !!id,
  });
}

/** Ouvre le document joint dans un nouvel onglet (téléchargé avec le jeton de session). */
export async function ouvrirDocumentJustificatif(id) {
  const r = await api.get(`/api/presences/justificatifs/${id}/document`, { responseType: "blob" });
  const url = URL.createObjectURL(r.data);
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
