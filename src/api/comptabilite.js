// Espace Comptabilité : lectures, actions et pièces (/api/comptabilite).
import api from "@/api/axios";
import { messageErreur } from "@/lib/erreurs";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const BASE = "/api/comptabilite";

/** GET d'une adresse de l'espace ; les filtres vides ne partent pas. */
export function useCompta(chemin, params, options) {
  const filtres = Object.fromEntries(Object.entries(params ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  return useQuery({
    queryKey: ["comptabilite", chemin, filtres],
    queryFn: () => api.get(BASE + chemin, { params: filtres }).then((r) => r.data),
    placeholderData: keepPreviousData,
    ...options,
  });
}

/** Formulaire multipart : champs vides ignorés. */
export function formulaire(champs) {
  const corps = new FormData();
  Object.entries(champs).forEach(([cle, v]) => {
    if (v !== undefined && v !== null && v !== "") corps.append(cle, v);
  });
  return corps;
}

/** Action (POST par défaut) : rafraîchit tout l'espace, affiche le résultat ou l'erreur du serveur. */
export function useAction({ succes, apres } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ methode = "post", chemin, corps }) => api.request({ method: methode, url: BASE + chemin, data: corps }).then((r) => r.data),
    onSuccess: (donnees, variables) => {
      if (succes) toast.success(succes);
      queryClient.invalidateQueries({ queryKey: ["comptabilite"] });
      queryClient.invalidateQueries({ queryKey: ["tresorerie"] });
      apres?.(donnees, variables);
    },
    onError: (e) => toast.error(messageErreur(e)),
  });
}

/** Ouvre une pièce dans un nouvel onglet (la fenêtre s'ouvre au clic, avant la réponse). */
export async function ouvrirPiece(chemin) {
  const fenetre = window.open("", "_blank");
  try {
    const { data } = await api.get(BASE + chemin, { responseType: "blob" });
    const url = URL.createObjectURL(data);
    if (fenetre) fenetre.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch {
    fenetre?.close();
    toast.error("Aucun fichier joint.");
  }
}

/** Génère le fichier Sage du mois et le télécharge. */
export async function exporterSage(mois) {
  const { data, headers } = await api.post(`${BASE}/sage/export`, { mois }, { responseType: "blob" });
  const url = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = url;
  const nom = /filename\*=UTF-8''([^;]+)/i.exec(headers["content-disposition"] ?? "")?.[1];
  a.download = nom ? decodeURIComponent(nom) : `export-sage-${mois}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
