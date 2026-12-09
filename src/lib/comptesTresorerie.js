// Couleur d'un compte de trésorerie selon sa place dans l'ordre d'affichage (ordre_affichage côté base).
// Partagé par le tableau de bord RAF et la page Trésorerie : un compte garde la même couleur partout.
export const COULEURS_COMPTES = ["#4a7c2f", "#1a1a1a", "#3d7a8c", "#c9932a"];

export const couleurCompte = (index) => COULEURS_COMPTES[index % COULEURS_COMPTES.length];
