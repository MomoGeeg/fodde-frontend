// ─────────────────────────────────────────────────────────────────────────────
// Acquisitions : tout utilisateur peut en demander une, sur son projet ou son périmètre.
// Circuit : demande → validation du RP et du RAF (dans le même temps) → approuvée
// → bon de commande du comptable → vérification du bon par le RAF et le Directeur
// exécutif (dans le même temps) → conforme.
// ─────────────────────────────────────────────────────────────────────────────
import api from "@/api/axios";
import { useProjets } from "@/api/depenses";
import { R, aAcces } from "@/lib/navigation";
import useAuthStore from "@/stores/auth.store";
import { useQuery } from "@tanstack/react-query";

export const STATUTS_ACQUISITION = {
  EN_ATTENTE: { label: "En validation", ton: "info" },
  APPROUVEE: { label: "Approuvée", ton: "attention" },
  BON_COMMANDE: { label: "Bon établi", ton: "attention" },
  CONFORME: { label: "Conforme", ton: "succes" },
  REJETEE: { label: "Rejetée", ton: "danger" },
};

export const CATEGORIES_ACQUISITION = {
  EQUIPEMENT: "Équipement",
  INFORMATIQUE: "Informatique",
  MOBILIER: "Mobilier",
  VEHICULE: "Véhicule",
  MATERIEL_AGRICOLE: "Matériel agricole",
  MATERIEL_MEDICAL: "Matériel médical",
  AUTRE: "Autre",
};

// La logistique voit toutes les acquisitions pour inventorier celles qui sont conformes.
const VOIT_TOUT = [R.RAF, R.RP, R.SE, R.ADMIN, R.LOG, R.COMPTABLE];

export function useAcquisitions() {
  const { user } = useAuthStore();
  const voitTout = aAcces(user?.roles ?? [], VOIT_TOUT);
  return useQuery({
    queryKey: ["acquisitions", voitTout ? "toutes" : "miennes"],
    queryFn: async () => {
      const { data } = await api.get(voitTout ? "/api/acquisitions" : "/api/acquisitions/mes-acquisitions");
      return (Array.isArray(data) ? data : []).sort((x, y) => (y.createdAt ?? "").localeCompare(x.createdAt ?? ""));
    },
    enabled: !!user,
    staleTime: 30_000,
  });
}

/** Projets actifs : tout utilisateur peut demander un achat pour l'un d'eux. */
export function useProjetsActifs() {
  const requete = useProjets();
  const projets = (requete.data ?? []).filter((p) => p.statut === "ACTIF");
  return { ...requete, data: projets };
}

export const creerAcquisition = (payload, userId) =>
  api.post("/api/acquisitions", payload, { params: { userId } }).then((r) => r.data);

export const etablirBon = (id, payload) =>
  api.post(`/api/acquisitions/${id}/bon-commande`, payload).then((r) => r.data);

const ETAPES_ACQUISITION = [
  { code: "EN_ATTENTE", label: "Demandée" },
  { code: "APPROUVEE", label: "Approuvée" },
  { code: "BON_COMMANDE", label: "Bon établi" },
  { code: "CONFORME", label: "Conforme" },
];

export const etapesAcquisition = () => ETAPES_ACQUISITION;

/** Demandes qui attendent l'action de l'utilisateur, selon son rôle et ce qu'il a déjà fait. */
export const estATraiter = (a, roles) => actionsAttendues(a, roles).length > 0;

function actionsAttendues(a, roles) {
  const attend = [];
  if (a.statut === "EN_ATTENTE") {
    if (aAcces(roles, [R.RP]) && !a.valideRp) attend.push("valider-rp");
    if (aAcces(roles, [R.RAF]) && !a.valideRaf) attend.push("valider-raf");
  }
  if (a.statut === "APPROUVEE" && aAcces(roles, [R.COMPTABLE])) attend.push("bon");
  if (a.statut === "BON_COMMANDE") {
    if (aAcces(roles, [R.RAF]) && !a.conformeRaf) attend.push("conforme-raf");
    if (aAcces(roles, [R.SE]) && !a.conformeDe) attend.push("conforme-de");
  }
  return attend;
}

const rejet = (url, texte) => ({
  cle: "rejeter",
  label: "Rejeter",
  style: "danger",
  motif: true,
  confirmation: texte,
  executer: async (motif) => {
    await api.patch(url, { motif });
    return "Acquisition rejetée";
  },
});

export function actionsAcquisition(a, roles) {
  const attend = actionsAttendues(a, roles);
  const actions = [];
  if (attend.includes("valider-rp")) {
    actions.push({
      cle: "valider",
      label: "Valider (RP)",
      style: "principal",
      confirmation: "Valider cette acquisition en tant que responsable des programmes ?",
      executer: async () => {
        await api.patch(`/api/acquisitions/${a.id}/valider-rp`);
        return "Validation du RP enregistrée";
      },
    });
  }
  if (attend.includes("valider-raf")) {
    actions.push({
      cle: "valider",
      label: "Valider (RAF)",
      style: "principal",
      confirmation: "Valider cette acquisition en tant que RAF ?",
      executer: async () => {
        await api.patch(`/api/acquisitions/${a.id}/valider-raf`);
        return "Validation du RAF enregistrée";
      },
    });
  }
  if (attend.includes("conforme-raf")) {
    actions.push({
      cle: "conforme",
      label: "Bon conforme (RAF)",
      style: "principal",
      confirmation: "Confirmer que l'achat décaissé correspond à l'acquisition ?",
      executer: async () => {
        await api.patch(`/api/acquisitions/${a.id}/conforme-raf`);
        return "Vérification du RAF enregistrée";
      },
    });
  }
  if (attend.includes("conforme-de")) {
    actions.push({
      cle: "conforme",
      label: "Bon conforme (DE)",
      style: "principal",
      confirmation: "Confirmer que l'achat décaissé correspond à l'acquisition ?",
      executer: async () => {
        await api.patch(`/api/acquisitions/${a.id}/conforme-de`);
        return "Vérification du Directeur exécutif enregistrée";
      },
    });
  }
  if (attend.includes("valider-rp") || attend.includes("valider-raf")) {
    actions.push(rejet(`/api/acquisitions/${a.id}/rejeter`, "Rejeter cette acquisition ? Le motif sera visible par le demandeur."));
  }
  if (attend.includes("conforme-raf") || attend.includes("conforme-de")) {
    actions.push(rejet(`/api/acquisitions/${a.id}/rejeter-bon`, "Rejeter ce bon de commande ? Le motif sera visible par le demandeur."));
  }
  return actions;
}
