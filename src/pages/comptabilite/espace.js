import { R } from "@/lib/navigation";
import useAuthStore from "@/stores/auth.store";

/**
 * Les fiches (appel de fonds, bon de commande) servent aussi aux valideurs : espace affiché,
 * page de retour, et `gestion` = droit de modifier (comptable, RAF, administrateur).
 */
export function useEspace(retourComptable) {
  const roles = useAuthStore((s) => s.user?.roles) ?? [];
  if (roles.includes(R.COMPTABLE) || roles.includes(R.ADMIN)) return { gestion: true, espace: "Espace Comptabilité", retour: retourComptable };
  if (roles.includes(R.RAF)) return { gestion: true, espace: "Espace RAF", retour: { label: "À valider", to: "/validations" } };
  if (roles.includes(R.RP)) return { gestion: false, espace: "Espace RP", retour: { label: "À valider", to: "/a-valider" } };
  return { gestion: false, espace: "Direction", retour: { label: "Accueil", to: "/" } };
}
