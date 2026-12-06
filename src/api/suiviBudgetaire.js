// Suivi budgétaire (espace RP) : liste des budgets des projets, fiche budget, réaménagements.
import api from "@/api/axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const n = (v) => Number(v) || 0;
const MOINS = "−";
const INSECABLE = " ";

/** Montant en millions : « 52,0 M » (décimale fixe) ou « 13 M » / « 1,6 M » (décimale si utile). */
export function enMillions(v, { fixe = true } = {}) {
  if (v === null || v === undefined) return "-";
  const m = Math.round((n(v) / 1_000_000) * 10) / 10;
  const texte = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: fixe ? 1 : 0,
    maximumFractionDigits: 1,
  }).format(Math.abs(m));
  return `${m < 0 ? `${MOINS}${INSECABLE}` : ""}${texte}${INSECABLE}M`;
}

export const moisAnnee = (iso) => (iso ? `${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "-");

const joursAvant = (iso) => Math.ceil((new Date(iso) - new Date(new Date().toDateString())) / 86_400_000);
const depuisJours = (iso) => -joursAvant(iso);

export const SEUIL_DEBLOQUE = 2_000_000;
export const SEUIL_ACCORD_BAILLEUR = 0.1;

/** Consommation d'un projet de la liste : dépensé / budget, en %. */
export const consommationProjet = (p) => (n(p.budget) > 0 && p.depense !== null ? (n(p.depense) / n(p.budget)) * 100 : null);

/** Débloqué non justifié à signaler : 2 M ou plus, ou plus ancien que 30 jours. */
export const debloqueEnAlerte = (p) =>
  p.debloqueNonJustifie !== null && n(p.debloqueNonJustifie) > 0 &&
  (n(p.debloqueNonJustifie) >= SEUIL_DEBLOQUE || (p.debloqueDepuis && depuisJours(p.debloqueDepuis) > 30));

/** Une seule alerte par projet, dans l'ordre : consommation en avance, fin proche, débloqué ancien. */
export function alerteProjet(p) {
  const conso = consommationProjet(p);
  if (conso !== null && p.avancement !== null && p.avancement !== undefined) {
    const ecart = Math.round(conso - n(p.avancement));
    if (ecart > 20) return `Consommation en avance de ${ecart} pts`;
  }
  if (p.dateFin && p.budget !== null) {
    const jours = joursAvant(p.dateFin);
    const nonDepense = n(p.budget) - n(p.depense);
    if (jours >= 0 && jours <= 60 && nonDepense > 0) {
      return `Fin dans ${jours} jours · ${enMillions(nonDepense)} non dépensés`;
    }
  }
  if (p.debloqueNonJustifie !== null && n(p.debloqueNonJustifie) > 0 && p.debloqueDepuis && depuisJours(p.debloqueDepuis) > 30) {
    return `${enMillions(p.debloqueNonJustifie)} débloqués non justifiés depuis plus de 30 jours`;
  }
  return null;
}

/** Somme d'un champ ; null (« - ») si aucun projet n'a la donnée. */
const somme = (projets, champ) =>
  projets.some((p) => p[champ] !== null && p[champ] !== undefined) ? projets.reduce((s, p) => s + n(p[champ]), 0) : null;

/**
 * Regroupe les projets par programme : totaux, consommation (dépensé / budget), avancement pondéré par le
 * budget (projets qui ont un budget et un avancement), nombre de projets en alerte.
 * Les projets doivent déjà porter `conso` et `alerte`.
 */
export function parProgramme(projets) {
  const groupes = new Map();
  for (const p of projets) {
    const cle = p.programmeId ?? "sans";
    if (!groupes.has(cle)) groupes.set(cle, { cle, code: p.programmeCode, titre: p.programmeTitre ?? "Sans programme", projets: [] });
    groupes.get(cle).projets.push(p);
  }
  return [...groupes.values()].map((g) => {
    const budget = somme(g.projets, "budget");
    const depense = somme(g.projets, "depense");
    const ponderes = g.projets.filter((p) => n(p.budget) > 0 && p.avancement !== null && p.avancement !== undefined);
    const poids = ponderes.reduce((s, p) => s + n(p.budget), 0);
    return {
      ...g,
      budget,
      recu: somme(g.projets, "recu"),
      depense,
      debloqueNonJustifie: somme(g.projets, "debloqueNonJustifie"),
      conso: n(budget) > 0 && depense !== null ? (n(depense) / n(budget)) * 100 : null,
      avancement: poids > 0 ? ponderes.reduce((s, p) => s + n(p.avancement) * n(p.budget), 0) / poids : null,
      enAlerte: g.projets.filter((p) => p.alerte).length,
    };
  });
}

/** Consommation d'une ligne = engagé / budget révisé, en %. */
export const consommationLigne = (l) => (n(l.revise) > 0 ? (n(l.engage) / n(l.revise)) * 100 : null);

export function useBudgetsProjets(exercice) {
  return useQuery({
    queryKey: ["suivi-budgetaire", "projets", exercice || "tout"],
    queryFn: () => api.get("/api/suivi-budgetaire/projets", { params: exercice ? { exercice } : {} }).then((r) => r.data),
  });
}

export function useFicheBudget(projetId) {
  return useQuery({
    queryKey: ["suivi-budgetaire", "fiche", projetId],
    queryFn: () => api.get(`/api/suivi-budgetaire/projets/${projetId}`).then((r) => r.data),
    enabled: !!projetId,
  });
}

export function useProposerReamenagement(projetId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (corps) => api.post(`/api/suivi-budgetaire/projets/${projetId}/reamenagements`, corps).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["suivi-budgetaire"] }),
  });
}
