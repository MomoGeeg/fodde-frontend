import api from "@/api/axios";

// Rapports dus aux bailleurs : liste, dépôt (fichier et annexes), téléchargement.
export const rapportsBailleursApi = {
  liste: (params) => api.get("/api/rapports-bailleurs", { params }).then((r) => r.data),
  deposer: (id, form) => api.post(`/api/rapports-bailleurs/${id}/depot`, form).then((r) => r.data),
};

// Le serveur renvoie le fichier sans type précis : on le déduit de l'extension pour l'afficher dans l'onglet.
const TYPES_AFFICHABLES = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };

/**
 * Ouvre le fichier du rapport dans l'onglet `fenetre` (ouvert pendant le clic) quand le navigateur sait
 * l'afficher (PDF, image), sinon le télécharge sous son nom d'origine.
 */
export async function telechargerRapport(rapport, fenetre = null, { forcerTelechargement = false } = {}) {
  const { data } = await api.get(`/api/rapports-bailleurs/${rapport.id}/fichier`, { responseType: "blob" });
  const nom = rapport.fichierNom || "rapport";
  const type = TYPES_AFFICHABLES[nom.split(".").pop()?.toLowerCase()];

  if (!forcerTelechargement && fenetre && type) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    fenetre.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return "ouvert";
  }

  fenetre?.close();
  const url = URL.createObjectURL(data);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nom;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "telecharge";
}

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
