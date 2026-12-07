import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/api/axios";

// ── Constantes UI ──────────────────────────────────────────────────────────────

export const TYPE_OPTIONS = [
  // Financier / RAF
  { value: "JUSTIFICATIF",       label: "Justificatif",         categorie: "Financier" },
  { value: "FACTURE",            label: "Facture",              categorie: "Financier" },
  { value: "RAPPORT_FINANCIER",  label: "Rapport financier",    categorie: "Financier" },
  { value: "CONTRAT_PRESTATAIRE",label: "Contrat prestataire",  categorie: "Financier" },
  { value: "ACQUISITION",        label: "Acquisition",          categorie: "Financier" },
  // RH
  { value: "CONTRAT_EMPLOI",     label: "Contrat d'emploi",     categorie: "RH" },
  { value: "BULLETIN_SALAIRE",   label: "Bulletin de salaire",  categorie: "RH" },
  { value: "EVALUATION_RH",      label: "Évaluation RH",        categorie: "RH" },
  // Programmes
  { value: "RAPPORT_ACTIVITE",   label: "Rapport d'activité",   categorie: "Programmes" },
  { value: "RAPPORT_MISSION",    label: "Rapport de mission",   categorie: "Programmes" },
  { value: "PLAN_TRAVAIL",       label: "Plan de travail",      categorie: "Programmes" },
  // S&E
  { value: "RAPPORT_SUIVI",      label: "Fiche ou rapport de suivi", categorie: "S&E" },
  { value: "RAPPORT_EVALUATION", label: "Rapport d'évaluation", categorie: "S&E" },
  { value: "PLAN_SE",            label: "Plan S&E",             categorie: "S&E" },
  { value: "DONNEES_COLLECTE",   label: "Données de collecte",  categorie: "S&E" },
  { value: "PHOTO_TERRAIN",      label: "Photo terrain",        categorie: "S&E" },
  // Direction
  { value: "CONVENTION_BAILLEUR",label: "Convention bailleur",  categorie: "Direction" },
  { value: "INSTITUTIONNEL",     label: "Institutionnel",       categorie: "Direction" },
  { value: "PV_REUNION",         label: "Compte rendu ou PV de réunion", categorie: "Direction" },
  // Autre
  { value: "AUTRE",              label: "Autre",                categorie: "Autre" },
];

// Types qu'un utilisateur peut déposer, selon son métier. Les agents de terrain
// reprennent ce qu'ils ont décrit dans leurs fiches (rapport et planning
// mensuels, fiche de suivi ou de visite, données Kobo et Excel, photos, comptes
// rendus) ; ils ne déposent ni pièces financières ni documents RH.
const TERRAIN = ["RAPPORT_ACTIVITE", "PLAN_TRAVAIL", "PHOTO_TERRAIN", "AUTRE"];
const FINANCIER = ["FACTURE", "RAPPORT_FINANCIER", "CONTRAT_PRESTATAIRE", "ACQUISITION"];
const TYPES_RH = ["CONTRAT_EMPLOI", "BULLETIN_SALAIRE", "EVALUATION_RH"];
const PROGRAMMES = ["RAPPORT_ACTIVITE", "RAPPORT_MISSION", "PLAN_TRAVAIL"];
const SUIVI_EVALUATION = ["RAPPORT_SUIVI", "RAPPORT_EVALUATION", "PLAN_SE", "DONNEES_COLLECTE", "PHOTO_TERRAIN"];

export const TYPES_PAR_ROLE = {
  // L'administrateur gère les comptes, pas les documents.
  ROLE_ADMIN: [],
  // Le SE consulte tous les documents mais ne dépose que les siens (direction).
  ROLE_SE: ["CONVENTION_BAILLEUR", "INSTITUTIONNEL", "PV_REUNION", "RAPPORT_MISSION", "AUTRE"],
  ROLE_RAF: [...FINANCIER, ...TYPES_RH, "CONVENTION_BAILLEUR", "RAPPORT_MISSION", "PV_REUNION", "AUTRE"],
  ROLE_COMPTABLE: ["FACTURE", "RAPPORT_FINANCIER", "ACQUISITION", "AUTRE"],
  ROLE_RH: [...TYPES_RH, "RAPPORT_MISSION", "PV_REUNION", "AUTRE"],
  ROLE_RESPONSABLE_PROGRAMMES: [...PROGRAMMES, "CONVENTION_BAILLEUR", "PV_REUNION", "AUTRE"],
  ROLE_CHARGE_PROGRAMME: [...PROGRAMMES, "PV_REUNION", "AUTRE"],
  ROLE_RESPONSABLE_SE: [...SUIVI_EVALUATION, "RAPPORT_ACTIVITE", "RAPPORT_MISSION", "PV_REUNION", "AUTRE"],
  ROLE_RESPONSABLE_LOGISTIQUE: ["ACQUISITION", "RAPPORT_MISSION", "PV_REUNION", "AUTRE"],
  ROLE_CHARGE_COMMUNICATION: ["PHOTO_TERRAIN", "INSTITUTIONNEL", "RAPPORT_ACTIVITE", "PV_REUNION", "AUTRE"],
  ROLE_ANTENNE: [...PROGRAMMES, "PHOTO_TERRAIN", "PV_REUNION", "AUTRE"],
  // Technicien : rapport et planning au superviseur, données Kobo et Excel au suivi-évaluation, photos.
  ROLE_TECHNICIEN_TERRAIN: [...TERRAIN, "DONNEES_COLLECTE"],
  ROLE_TECHNICIEN: [...TERRAIN, "DONNEES_COLLECTE"],
  // Animateur : rapport, planning, fiche de suivi, photos et PV de réunion au coordonnateur.
  ROLE_ANIMATEUR: [...TERRAIN, "RAPPORT_SUIVI", "PV_REUNION"],
  // Superviseur : rapport, planning, comptes rendus, fiche de visite, synthèse des données, photos.
  ROLE_SUPERVISEUR: [...TERRAIN, "RAPPORT_SUIVI", "DONNEES_COLLECTE", "PV_REUNION"],
};

// Justificatif : commun à tous (sauf l'administrateur, qui ne dépose rien).
const TYPE_COMMUN = "JUSTIFICATIF";

/** Types que l'utilisateur peut choisir (filtre et dépôt), selon ses rôles. */
export function typesPourRoles(roles = []) {
  // L'administrateur seul ne dépose ni ne filtre de documents.
  if (roles.every((r) => r === "ROLE_ADMIN")) return [];
  const permis = new Set([TYPE_COMMUN, ...roles.flatMap((r) => TYPES_PAR_ROLE[r] ?? [])]);
  // Rôle inconnu de la liste (hors administrateur) : seulement « Justificatif » et « Autre ».
  if (permis.size === 1) permis.add("AUTRE");
  return TYPE_OPTIONS.filter((t) => permis.has(t.value));
}

export const STATUT_CONFIG = {
  BROUILLON:     { label: "Brouillon",       bg: "bg-gray-100",   text: "text-gray-600"  },
  EN_VALIDATION: { label: "En validation",   bg: "bg-yellow-100", text: "text-yellow-700"},
  VALIDE:        { label: "Validé",          bg: "bg-green-100",  text: "text-green-700" },
  REJETE:        { label: "Rejeté",          bg: "bg-red-100",    text: "text-red-700"   },
  ARCHIVE:       { label: "Archivé",         bg: "bg-slate-100",  text: "text-slate-500" },
};

export function typeLabel(value) {
  return TYPE_OPTIONS.find((t) => t.value === value)?.label ?? value;
}

// ── Query keys ─────────────────────────────────────────────────────────────────

const KEYS = {
  all:        () => ["documents"],
  list:       (p) => ["documents", "list", p ?? {}],
  detail:     (id) => ["documents", id],
  versions:   (id) => ["documents", id, "versions"],
  validation: () => ["documents", "en-validation"],
};

// ── Queries ────────────────────────────────────────────────────────────────────

export function useDocuments(params = {}) {
  return useQuery({
    queryKey: KEYS.list(params),
    queryFn: () => api.get("/api/documents", { params }).then((r) => r.data),
  });
}

export function useDocument(id) {
  return useQuery({
    queryKey: KEYS.detail(id),
    queryFn: () => api.get(`/api/documents/${id}`).then((r) => r.data),
    enabled: !!id,
  });
}

export function useDocumentsEnValidation() {
  return useQuery({
    queryKey: KEYS.validation(),
    queryFn: () => api.get("/api/documents/en-validation").then((r) => r.data),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
}

export function useVersionsDocument(documentId) {
  return useQuery({
    queryKey: KEYS.versions(documentId),
    queryFn: () =>
      api.get(`/api/documents/${documentId}/versions`).then((r) => r.data),
    enabled: !!documentId,
  });
}

// ── Mutations ──────────────────────────────────────────────────────────────────

export function useCreerDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.post("/api/documents", data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.all() }),
  });
}

export function useSoumettreValidation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      api.patch(`/api/documents/${id}/soumettre`).then((r) => r.data),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: KEYS.all() });
      qc.invalidateQueries({ queryKey: KEYS.detail(id) });
    },
  });
}

export function useValiderDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      api.patch(`/api/documents/${id}/valider`).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.all() });
      qc.invalidateQueries({ queryKey: KEYS.validation() });
    },
  });
}

export function useRejeterDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, motif }) =>
      api.patch(`/api/documents/${id}/rejeter`, { motif }).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.all() });
      qc.invalidateQueries({ queryKey: KEYS.validation() });
    },
  });
}

export function useArchiverDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      api.patch(`/api/documents/${id}/archiver`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.all() }),
  });
}

export function useSupprimerDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.delete(`/api/documents/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.all() }),
  });
}

// Suppression : l'auteur seulement ; impossible après une validation (le document reste à archiver).
export function peutSupprimerDocument(doc, userId) {
  if (!doc || !userId || doc.createdBy !== userId) return false;
  if (doc.statut === "ARCHIVE") return false;
  return !(doc.requiresValidation && (doc.statut === "EN_VALIDATION" || doc.statut === "VALIDE"));
}

// ── Fichiers ───────────────────────────────────────────────────────────────────

export const FORMATS_ACCEPTES = ".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.zip";
export const TAILLE_MAX_OCTETS = 25 * 1024 * 1024;

/** Vérifie un fichier avant envoi. Renvoie un message d'erreur ou null. */
export function verifierFichier(fichier) {
  if (!fichier) return "Veuillez sélectionner un fichier";
  const ext = fichier.name.split(".").pop()?.toLowerCase();
  if (!FORMATS_ACCEPTES.split(",").includes(`.${ext}`)) {
    return "Format non autorisé (PDF, DOCX, XLSX, JPG, PNG, ZIP)";
  }
  if (fichier.size > TAILLE_MAX_OCTETS) return "Fichier trop volumineux (25 Mo maximum)";
  return null;
}

/** Envoie le fichier au backend, qui le range dans le stockage privé et crée une version. */
export function deposerFichier(documentId, fichier) {
  const formData = new FormData();
  formData.append("fichier", fichier);
  return api
    .post(`/api/documents/${documentId}/fichier`, formData)
    .then((r) => r.data);
}

export function useDeposerFichier(documentId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fichier) => deposerFichier(documentId, fichier),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.versions(documentId) });
      qc.invalidateQueries({ queryKey: KEYS.detail(documentId) });
    },
  });
}

/** Message d'erreur lisible, y compris quand la réponse est un Blob (téléchargement). */
export async function messageErreur(err, defaut) {
  const data = err?.response?.data;
  if (data instanceof Blob) {
    try {
      return JSON.parse(await data.text())?.erreur ?? defaut;
    } catch {
      return defaut;
    }
  }
  return data?.erreur ?? defaut;
}

// Formats que le navigateur affiche tel quel : ils s'ouvrent dans un onglet.
const TYPES_AFFICHABLES = ["application/pdf", "image/jpeg", "image/png"];

// Extension de repli, quand l'URL de la version n'est pas connue (liste des documents).
const EXTENSIONS = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/zip": "zip",
};

/**
 * Ouvre ou télécharge le fichier d'une version (requête authentifiée, le backend vérifie les droits).
 * Un PDF ou une image s'affiche dans `fenetre`, l'onglet ouvert pendant le clic ; les autres
 * formats, ou `forcerTelechargement`, sont téléchargés. Renvoie "ouvert" ou "telecharge".
 */
export async function telechargerFichier(documentId, version, titreDocument, fenetre = null, { forcerTelechargement = false } = {}) {
  const res = await api.get(
    `/api/documents/${documentId}/versions/${version.id}/fichier`,
    { responseType: "blob" },
  );
  const type = res.data.type || "application/octet-stream";
  const url = URL.createObjectURL(res.data);

  if (!forcerTelechargement && fenetre && TYPES_AFFICHABLES.includes(type)) {
    fenetre.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return "ouvert";
  }

  fenetre?.close();
  const extension = (version.url ?? "").split(".").pop() || EXTENSIONS[type] || "";
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = `${titreDocument}-v${version.version}.${extension}`;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "telecharge";
}
