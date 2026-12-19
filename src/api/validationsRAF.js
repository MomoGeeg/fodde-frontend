// Demandes à valider par le RAF, toutes au même endroit (page « Validations » et compteur du menu).
import api from "@/api/axios";
import { useQuery } from "@tanstack/react-query";
import { TYPES_CONGE } from "@/api/conges";
import useAuthStore from "@/stores/auth.store";

const liste = (url) =>
  api
    .get(url)
    .then((r) => (Array.isArray(r.data) ? r.data : []))
    .catch(() => []);

export const TYPES_VALIDATION = [
  { cle: "DEPENSE", label: "Dépenses" },
  { cle: "MISSION", label: "Missions" },
  { cle: "ACQUISITION", label: "Acquisitions" },
  { cle: "CONGE", label: "Congés" },
  { cle: "PROGRAMME", label: "Programmes" },
  { cle: "SOUS_ACTIVITE", label: "Sous-activités" },
  { cle: "PRESENCE", label: "Justificatifs" },
  { cle: "APPEL_DE_FONDS", label: "Appels de fonds" },
  { cle: "ACHAT", label: "Bons de commande" },
];

const LIBELLE_TYPE = {
  DEPENSE: "Dépense",
  MISSION: "Mission",
  ACQUISITION: "Acquisition",
  CONGE: "Congé",
  PROGRAMME: "Programme",
  SOUS_ACTIVITE: "Sous-activité",
  PRESENCE: "Justificatif de présence",
  APPEL_DE_FONDS: "Appel de fonds",
  ACHAT: "Bon de commande",
};

/** Circuits branchés sur le moteur : leur liste vient de CircuitValidationService, jamais des anciennes règles. */
const LIENS_MOTEUR = {
  SOUS_ACTIVITE: (id) => `/activites/${id}`,
  PRESENCE: (id) => `/presences/justificatifs/${id}`,
  APPEL_DE_FONDS: (id) => `/comptabilite/appels/${id}`,
  ACHAT: (id) => `/comptabilite/bons/${id}`,
};

/**
 * Ce qui attend le RAF : dépenses soumises ou vérifiées, missions soumises ou organisées,
 * acquisitions à valider ou bons de commande à vérifier, congés validés par les RH,
 * programmes soumis sans sa validation.
 */
async function charger() {
  const [soumises, verifiees, missions, acquisitions, conges, employes, programmes] = await Promise.all([
    liste("/api/depenses?statut=SOUMISE"),
    liste("/api/depenses?statut=VERIFIEE"),
    liste("/api/missions"),
    liste("/api/acquisitions"),
    liste("/api/conges/en-attente"),
    liste("/api/employes"),
    liste("/api/programmes"),
  ]);
  const moteur = await liste("/api/circuits/a-valider/detail");
  const moi = useAuthStore.getState().user?.id;
  const mesFiches = new Set(employes.filter((e) => moi && e.userId === moi).map((e) => e.id));
  const nomEmploye = Object.fromEntries(employes.map((e) => [e.id, `${e.prenom ?? ""} ${e.nom ?? ""}`.trim()]));
  const lignes = [
    ...[...soumises, ...verifiees].map((d) => ({
      cle: `dep-${d.id}`,
      type: "DEPENSE",
      ref: d.numeroPiece,
      intitule: d.libelle,
      projetCode: d.projetCode,
      projetDetail: d.ligneBudgetaireIntitule,
      demandeur: d.saisiParNom,
      montant: d.montant,
      date: d.createdAt,
      lien: `/finances/depenses/${d.id}`,
    })),
    ...missions
      .filter((m) => m.statut === "SOUMISE" || m.statut === "ORGANISEE")
      .map((m) => ({
        cle: `mis-${m.id}`,
        type: "MISSION",
        ref: m.destination,
        intitule: m.motif,
        projetCode: m.projetCode,
        projetDetail: `${m.nbJours} j`,
        demandeur: m.demandeurNom,
        montant: m.budgetEstime,
        date: m.createdAt,
        lien: `/missions/${m.id}`,
      })),
    ...acquisitions
      .filter((a) => (a.statut === "EN_ATTENTE" && !a.valideRaf) || (a.statut === "BON_COMMANDE" && !a.conformeRaf))
      .map((a) => ({
        cle: `acq-${a.id}`,
        type: "ACQUISITION",
        ref: a.statut === "BON_COMMANDE" ? a.bonNumero : a.codeActif,
        intitule: a.statut === "BON_COMMANDE" ? `Bon de commande : ${a.designation}` : a.designation,
        projetCode: a.projetCode,
        projetDetail: a.perimetreNom,
        demandeur: a.soumisPar,
        montant: a.statut === "BON_COMMANDE" ? a.bonMontant : a.valeur,
        date: a.createdAt,
        lien: `/acquisitions/${a.id}`,
      })),
    // La RAF fait aussi l'étape RH ; jamais ses propres congés.
    ...conges
      .filter((c) => ["EN_ATTENTE", "VALIDE_RH"].includes(c.statut) && !mesFiches.has(c.employeId))
      .map((c) => ({
        cle: `con-${c.id}`,
        type: "CONGE",
        ref: null,
        intitule: `${TYPES_CONGE[c.typeConge] ?? "Congé"} · ${c.nbJours ?? "?"} j`,
        projetCode: null,
        projetDetail: null,
        demandeur: nomEmploye[c.employeId] ?? null,
        montant: null,
        date: c.createdAt,
        lien: `/conges/${c.id}`,
      })),
    ...programmes
      .filter((p) => p.statut === "EN_VALIDATION" && !p.valideRaf)
      .map((p) => ({
        cle: `prg-${p.id}`,
        type: "PROGRAMME",
        ref: p.code,
        intitule: p.titre,
        projetCode: null,
        projetDetail: `${p.nombreDeProjets ?? 0} projet${p.nombreDeProjets > 1 ? "s" : ""}`,
        demandeur: null,
        montant: p.budgetTotal,
        date: null,
        lien: `/projets/programmes/${p.id}`,
      })),
  ];
  // Demandes des circuits branchés sur le moteur (sous-activités) : décidées ici même.
  for (const d of moteur.filter((m) => m.branche && LIENS_MOTEUR[m.type])) {
    const x = d.detail ?? {};
    lignes.push({
      cle: `moteur-${d.type}-${d.demandeId}`,
      type: d.type,
      demandeId: d.demandeId,
      branche: true,
      detail: x,
      ref: x.ref ?? null,
      intitule: x.objet ?? d.etapeAttendue,
      projetCode: null,
      projetDetail: x.projet ?? null,
      demandeur: [x.demandeur, d.etapeFranchie].filter(Boolean).join(" · ") || null,
      montant: x.montant ?? null,
      date: x.recue ?? null,
      lien: LIENS_MOTEUR[d.type](d.demandeId),
    });
  }
  return lignes
    .map((l) => ({ ...l, typeLibelle: LIBELLE_TYPE[l.type] }))
    .sort((x, y) => (x.date ?? "9999").localeCompare(y.date ?? "9999"));
}

export function useValidationsRAF(actif = true) {
  return useQuery({ queryKey: ["validations-raf"], queryFn: charger, enabled: actif, staleTime: 60_000 });
}
