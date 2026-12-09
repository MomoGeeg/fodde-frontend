// Calcul du plan de trésorerie à partir de GET /api/tresorerie/plan, simulation comprise.
// La simulation ne fait que décaler des tranches en mémoire : rien n'est écrit en base.

/** Date ISO + n mois (le jour est ramené au dernier jour d'un mois plus court). */
export function ajouterMois(iso, n) {
  const [a, m, j] = iso.split("-").map(Number);
  const cible = new Date(a, m - 1 + n, 1);
  const dernier = new Date(cible.getFullYear(), cible.getMonth() + 1, 0).getDate();
  const jour = Math.min(j, dernier);
  return `${cible.getFullYear()}-${String(cible.getMonth() + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
}

/** Index de la période d'une date ISO : avant la première, 0 ; après la dernière, -1 (même règle que l'API). */
export function indexPeriode(periodes, iso) {
  if (!iso) return -1;
  for (let i = 0; i < periodes.length; i++) {
    if (iso <= periodes[i].fin) return i;
  }
  return -1;
}

/**
 * Calcule le tableau du plan.
 * retards : { [idTranche]: nombre de mois } ; une tranche décalée au-delà de la dernière période sort du plan.
 * Renvoie periodes, entrees (une ligne par bailleur), sorties, soldes de début et de fin, totaux, nombre de tranches.
 */
export function calculerPlan(plan, retards = {}) {
  if (!plan) return null;
  const periodes = plan.periodes ?? [];
  const n = periodes.length;
  const zeros = () => Array(n).fill(0);

  const parBailleur = new Map();
  let nbTranches = 0;
  for (const t of plan.tranches ?? []) {
    if (!parBailleur.has(t.bailleur)) parBailleur.set(t.bailleur, zeros());
    const decalage = retards[t.id] ?? 0;
    const i = indexPeriode(periodes, decalage ? ajouterMois(t.date, decalage) : t.date);
    if (i >= 0) {
      parBailleur.get(t.bailleur)[i] += Number(t.montant ?? 0);
      nbTranches++;
    }
  }
  // Ordre des lignes : celui de l'API (total sans simulation, décroissant) ; un bailleur sorti du plan garde sa ligne.
  const ordre = (plan.entrees ?? []).map((l) => l.libelle);
  for (const b of parBailleur.keys()) if (!ordre.includes(b)) ordre.push(b);
  const entrees = ordre.map((b) => ({ code: b, libelle: b, montants: parBailleur.get(b) ?? zeros() }));
  const sorties = (plan.sorties ?? []).map((l) => ({ ...l, montants: l.montants.map((v) => Number(v ?? 0)) }));

  const somme = (lignes, i) => lignes.reduce((s, l) => s + l.montants[i], 0);
  const totalEntrees = periodes.map((_, i) => somme(entrees, i));
  const totalSorties = periodes.map((_, i) => somme(sorties, i));
  const actuel = plan.soldeActuel == null ? null : Number(plan.soldeActuel);
  const debut = [];
  const fin = [];
  let solde = actuel;
  for (let i = 0; i < n; i++) {
    debut.push(solde);
    solde = solde == null ? null : solde + totalEntrees[i] - totalSorties[i];
    fin.push(solde);
  }
  return {
    periodes,
    entrees,
    sorties,
    debut,
    fin,
    totalEntrees,
    totalSorties,
    nbTranches,
    soldeActuel: actuel,
    seuil: plan.seuil == null ? null : Number(plan.seuil),
  };
}
