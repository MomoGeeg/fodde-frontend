import api from "@/api/axios";

// Sous-activités programmées par le terrain : liste, fiche et circuit de validation (RP, puis RAF).
export const sousActivitesApi = {
  liste: (params) => api.get("/api/sous-activites", { params }).then((r) => r.data),
  fiche: (id) => api.get(`/api/sous-activites/${id}`).then((r) => r.data),
  validerRp: (id) => api.patch(`/api/sous-activites/${id}/valider-rp`).then((r) => r.data),
  renvoyer: (id, commentaire) =>
    api.patch(`/api/sous-activites/${id}/renvoyer`, { commentaire }).then((r) => r.data),
};
