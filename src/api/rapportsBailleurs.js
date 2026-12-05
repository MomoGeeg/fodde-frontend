import api from "@/api/axios";

// Rapports dus aux bailleurs : liste, dépôt (fichier et annexes), téléchargement.
export const rapportsBailleursApi = {
  liste: (params) => api.get("/api/rapports-bailleurs", { params }).then((r) => r.data),
  deposer: (id, form) => api.post(`/api/rapports-bailleurs/${id}/depot`, form).then((r) => r.data),
};

export const TYPES_RAPPORT = [
  { value: "NARRATIF_FINANCIER", label: "Narratif + financier" },
  { value: "NARRATIF", label: "Narratif" },
  { value: "FINANCIER", label: "Financier" },
];

export const STATUTS_RAPPORT = {
  A_PRODUIRE: { label: "À produire", classe: "bg-orange-50 text-orange-700" },
  DEPOSE: { label: "Déposé", classe: "bg-blue-50 text-blue-700" },
  TRANSMIS: { label: "Transmis", classe: "bg-green-50 text-green-700" },
};
