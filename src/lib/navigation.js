import {
  CircleDollarSign,
  File,
  Handshake,
  Settings,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  FileArchive,
  FileCheck,
  FileText,
  FolderKanban,
  History,
  Home,
  Layers,
  Send,
  Check,
  Landmark,
  MapPin,
  Package,
  PieChart,
  Receipt,
  Star,
  Target,
  Truck,
  TriangleAlert,
  UserCog,
  UserPlus,
  Users,
  Clock,
  CalendarCheck,
  List,
  Upload,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Menu unique de l'application.
// Organisé par sujet (et non par rôle) : chaque entrée liste les rôles qui la
// voient. Les mêmes listes protègent les routes (voir routes/index.jsx), donc
// un rôle ne peut ouvrir que ce que son menu affiche.
// ─────────────────────────────────────────────────────────────────────────────

export const R = {
  ADMIN: "ROLE_ADMIN",
  SE: "ROLE_SE",
  RAF: "ROLE_RAF",
  COMPTABLE: "ROLE_COMPTABLE",
  RH: "ROLE_RH",
  RP: "ROLE_RESPONSABLE_PROGRAMMES",
  CP: "ROLE_CHARGE_PROGRAMME",
  RSE: "ROLE_RESPONSABLE_SE",
  LOG: "ROLE_RESPONSABLE_LOGISTIQUE",
  TT: "ROLE_TECHNICIEN_TERRAIN",
  SUP: "ROLE_SUPERVISEUR",
  ANIM: "ROLE_ANIMATEUR",
  ANTENNE: "ROLE_ANTENNE",
  COM: "ROLE_CHARGE_COMMUNICATION",
};

/** Groupes de rôles réutilisés par le menu et les routes. */
export const ACCES = {
  projets: [R.SE, R.RAF, R.RP, R.CP, R.RSE],
  depenses: [R.COMPTABLE, R.RAF, R.SE],
  saisieDepenses: [R.COMPTABLE, R.RAF],
  budgetsProjets: [R.COMPTABLE, R.RAF, R.SE, R.RP],
  budgetAnnuel: [R.RAF, R.SE],
  /** La RAF exerce aussi la fonction RH. */
  rh: [R.RH, R.RAF, R.SE],
  employes: [R.RH, R.SE, R.RAF, R.RP],
  /** Toutes les demandes à valider par le RAF, au même endroit. */
  validations: [R.RAF],
  suiviEvaluation: [R.RSE, R.CP, R.RP, R.SE, R.RAF],
  direction: [R.SE],
  validationDocuments: [R.SE],
  logistique: [R.LOG, R.RAF, R.SE, R.ADMIN],
  saisieLogistique: [R.LOG, R.ADMIN],
  administration: [R.ADMIN],
  comptabilite: [R.COMPTABLE, R.RAF, R.ADMIN],
  /** Fiches lues aussi par les valideurs : RP (appels de fonds) et Directeur exécutif (bons). */
  fichesComptabilite: [R.COMPTABLE, R.RAF, R.ADMIN, R.RP, R.SE],
  /** Le coordonnateur (chef de projet) valide le suivi de ses animateurs. */
  terrain: [R.TT, R.SUP, R.ANIM, R.CP, R.RP, R.ADMIN],
  superviseur: [R.SUP, R.CP, R.RP, R.ADMIN],
  /** Plannings et rapports validés par le coordonnateur. */
  rapportsTerrain: [R.RAF, R.RP, R.SE, R.RSE, R.ADMIN],
};

// ─────────────────────────────────────────────────────────────────────────────
// Ce que chaque métier voit dans son menu : seulement ce dont il a besoin au
// quotidien. C'est plus étroit que les droits d'accès (ACCES) : une page hors
// menu reste ouverte depuis un lien (accueil, fiche…) si le rôle y a droit.
// `menu` absent = tout le monde ; `menu: []` = personne (module pas prêt).
// `sauf` : rôles pour qui l'entrée est masquée quand ils n'ont pas d'autre rôle.
// ─────────────────────────────────────────────────────────────────────────────
export const MENU = {
  direction: [R.SE],
  projets: [R.SE, R.RAF, R.RP, R.CP, R.RSE],
  activites: [R.RP, R.RAF, R.SE],
  depenses: [R.COMPTABLE, R.RAF, R.SE],
  budgetsProjets: [R.COMPTABLE, R.RAF, R.SE, R.RP],
  budgetAnnuel: [R.RAF],
  bailleurs: [R.RP, R.SE],
  employes: [R.RH, R.SE, R.RP],
  rhSeulement: [R.RH],
  indicateurs: [R.RSE, R.CP, R.RP, R.SE],
  documentsAValider: [R.SE],
  administration: [R.ADMIN],
  logistique: [R.LOG, R.RAF, R.SE],
  pasPret: [],
  /** Les RH gèrent le personnel : pas de missions ni d'achats à demander. */
  sansDemandesTerrain: [R.RH],
  /** Achats : demandés par tout utilisateur, validés par le RP et le RAF, bon du comptable, vérifiés par le RAF et le DE. */
  acquisitions: Object.values(R),
  /** Techniciens, animateurs et superviseurs : congés seulement. */
  sansMissions: [R.RH, R.TT, R.SUP, R.ANIM],
  terrain: [R.TT, R.SUP, R.ANIM],
  suiviTerrain: [R.TT, R.SUP, R.ANIM, R.CP],
  superviseur: [R.SUP, R.CP],
  rapportsTerrain: [R.RAF, R.RP, R.SE, R.RSE],
  aValiderRP: [R.RP],
};

export const NAVIGATION = [
  {
    items: [{ label: "Accueil", path: "/", icon: Home, exact: true }],
  },
  {
    titre: "Projets et budgets",
    items: [
      { label: "Projets", path: "/projets", icon: FolderKanban, menu: MENU.projets },
      { label: "Activités", path: "/activites", icon: CheckSquare, menu: MENU.activites },
      { label: "Suivi budgétaire", path: "/finances/budgets", icon: PieChart, menu: MENU.budgetsProjets },
      { label: "Budget annuel", path: "/raf/budgets", icon: Landmark, menu: MENU.budgetAnnuel },
      { label: "Bailleurs", path: "/bailleurs", icon: Handshake, menu: MENU.bailleurs },
      { label: "Trésorerie", path: "/raf/tresorerie", icon: Landmark, menu: MENU.pasPret },
    ],
  },
  {
    titre: "Demandes",
    items: [
      { label: "Dépenses", path: "/finances/depenses", icon: Receipt, menu: MENU.depenses },
      { label: "Missions", path: "/missions", icon: MapPin, sauf: MENU.sansMissions },
      { label: "Acquisitions", path: "/acquisitions", icon: Package, menu: MENU.acquisitions },
      { label: "Congés", path: "/conges", icon: CalendarDays },
      { label: "Ma présence", path: "/ma-presence", icon: CalendarCheck },
    ],
  },
  {
    titre: "Direction",
    items: [
      { label: "Validations", path: "/secretariat/validations", icon: FileCheck, menu: MENU.direction },
      { label: "Rapports reçus", path: "/secretariat/rapports", icon: FileText, menu: MENU.direction },
    ],
  },
  {
    titre: "Terrain",
    items: [
      { label: "Planning et rapports", path: "/terrain/suivi", icon: ClipboardList, menu: MENU.suiviTerrain },
      { label: "Mon équipe", path: "/terrain/equipe", icon: Users, menu: MENU.superviseur },
      { label: "Rapports de terrain", path: "/terrain/rapports", icon: FileText, menu: MENU.rapportsTerrain },
    ],
  },
  {
    titre: "Équipe",
    items: [
      { label: "Employés", path: "/rh/employes", icon: Users, menu: MENU.employes },
      { label: "Évaluations", path: "/rh/evaluations", icon: Star, menu: MENU.rhSeulement },
      { label: "Alertes RH", path: "/rh/alertes", icon: TriangleAlert, menu: MENU.rhSeulement },
      { label: "Équipes projets", path: "/rh/equipes", icon: FolderKanban, menu: MENU.rhSeulement },
    ],
  },
  {
    titre: "Suivi-évaluation",
    items: [
      { label: "Indicateurs", path: "/se/indicateurs", icon: Target, menu: MENU.indicateurs },
    ],
  },
  {
    titre: "Administration",
    items: [
      { label: "Utilisateurs", path: "/admin/utilisateurs", icon: UserCog, menu: MENU.administration },
      { label: "Comptes", path: "/admin/sans-compte", icon: UserPlus, menu: MENU.administration },
      { label: "Connexions", path: "/admin/connexions", icon: History, menu: MENU.administration },
    ],
  },
  {
    items: [
      { label: "Documents", path: "/documents", icon: FileArchive, exact: true },
      { label: "Documents à valider", path: "/documents/validation", icon: FileCheck, menu: MENU.documentsAValider },
      { label: "Logistique", path: "/logistique", icon: Truck, menu: MENU.logistique },
    ],
  },
];

/** Entrée de NAVIGATION par son adresse (même libellé et même icône partout). */
const entree = (path) => NAVIGATION.flatMap((section) => section.items).find((item) => item.path === path);

/**
 * Menu du Directeur exécutif : il dirige et consulte, il ne saisit rien. Ses décisions
 * sont toutes sur l'accueil (« À valider ») ; le reste est rangé en trois sujets.
 */
const NAVIGATION_SE = [
  { items: [entree("/")] },
  { titre: "Projets", items: ["/projets", "/finances/budgets", "/bailleurs", "/se/indicateurs"].map(entree) },
  {
    titre: "Activité",
    items: ["/finances/depenses", "/missions", "/acquisitions", "/conges", "/terrain/rapports", "/ma-presence"].map(entree),
  },
  { titre: "Organisation", items: ["/rh/employes", "/logistique", "/documents"].map(entree) },
];

/**
 * Menu du responsable des programmes : ce qu'il pilote (programmes, projets, budget,
 * résultats). Ni RH, ni logistique, ni outils du suivi-évaluation.
 */
// Menu propre au RAF (maquette « Espace RAF », 07/12/2026). La RAF fait aussi la RH ; la logistique
// est un service à part. Pas d'entrée Programmes, Projets ni Comptabilité : la fiche d'un programme
// ou d'un projet s'ouvre depuis le Suivi budgétaire. `prete: false` = page pas encore construite :
// l'entrée est masquée (et sa section si elle n'a plus rien). `espace` = groupe sans titre.
const NAVIGATION_RAF = [
  { items: [{ label: "Accueil", path: "/", icon: Home, exact: true }] },
  {
    titre: "Demandes",
    items: [
      { label: "À valider", path: "/validations", icon: Check, compteur: "aValider" },
      { label: "Mes demandes", path: "/mes-demandes", icon: Send },
      { label: "Ma présence", path: "/ma-presence", icon: CalendarCheck },
    ],
  },
  {
    titre: "Finances",
    items: [
      { label: "Suivi budgétaire", path: "/finances/budgets", icon: PieChart },
      { label: "Avances à justifier", path: "/finances/avances", icon: CircleDollarSign },
      { label: "Trésorerie", path: "/raf/tresorerie", icon: Landmark },
      { label: "Bailleurs et conventions", path: "/bailleurs", icon: Users },
    ],
  },
  {
    titre: "Ressources humaines",
    items: [
      { label: "Employés", path: "/rh/employes", icon: Users },
      { label: "Équipes projets", path: "/rh/equipes", icon: Layers },
      { label: "Congés", path: "/conges", icon: CalendarDays },
      { label: "Présences", path: "/rh/presences", icon: Clock, compteur: "absentsDuJour" },
      { label: "Évaluations", path: "/rh/evaluations", icon: Star },
    ],
  },
  {
    espace: true,
    items: [
      { label: "Documents", path: "/documents", icon: File, exact: true },
      { label: "Paramètres", path: "/raf/parametres", icon: Settings },
    ],
  },
];

// Menu du comptable (maquette « Espace Comptabilité », 19/12/2026). `blanc` = groupe sans titre, détaché par un simple espace.
const NAVIGATION_COMPTABLE = [
  { items: [{ label: "Accueil", path: "/", icon: Home, exact: true }] },
  {
    titre: "À traiter",
    items: [
      { label: "Appels de fonds", path: "/comptabilite/appels", icon: File, compteur: "appelsAPreparer" },
      { label: "Décaissements", path: "/comptabilite/decaissements", icon: CircleDollarSign, compteur: "decaissementsAPayer" },
    ],
  },
  {
    titre: "Achats",
    items: [
      { label: "Pro forma", path: "/comptabilite/proformas", icon: ClipboardList },
      { label: "Bons de commande", path: "/comptabilite/bons", icon: List },
    ],
  },
  {
    titre: "Trésorerie",
    items: [
      { label: "Mouvements et virements", path: "/comptabilite/mouvements", icon: Landmark },
      { label: "Rapprochement bancaire", path: "/comptabilite/rapprochement", icon: Check },
    ],
  },
  { titre: "Comptabilité", items: [{ label: "Export Sage", path: "/comptabilite/sage", icon: Upload }] },
  { titre: "Demandes", items: [{ label: "Mes demandes", path: "/mes-demandes", icon: Send }] },
  {
    blanc: true,
    items: [
      { label: "Documents", path: "/documents", icon: File, exact: true },
      { label: "Paramètres", path: "/comptabilite/parametres", icon: Settings },
    ],
  },
];

/** Vrai pour le comptable sans rôle de la RAF, de direction, de programmes ni d'administration. */
export const estComptableSeul = (userRoles = []) =>
  aAcces(userRoles, [R.COMPTABLE]) && !aAcces(userRoles, [R.RAF, R.SE, R.RP, R.ADMIN]);

/** Menu sans les entrées dont la page n'existe pas encore, ni les sections devenues vides. */
const sansPagesAbsentes = (menu) =>
  menu
    .map((section) => ({ ...section, items: section.items.filter((item) => item.prete !== false) }))
    .filter((section) => section.items.length > 0);

/** Vrai pour le RAF sans rôle de direction, de programmes ni d'administration : il a son menu fixe. */
export const estRAFSeul = (userRoles = []) =>
  aAcces(userRoles, [R.RAF]) && !aAcces(userRoles, [R.SE, R.RP, R.ADMIN]);

const NAVIGATION_RP = [
  { items: [entree("/")] },
  {
    titre: "Projets",
    items: [
      { label: "Programmes et projets", path: "/projets", icon: FolderKanban },
      { label: "Activités", path: "/activites", icon: CheckSquare },
    ],
  },
  {
    titre: "Demandes",
    items: [
      { label: "À valider", path: "/a-valider", icon: FileCheck },
      { label: "Mes demandes", path: "/mes-demandes", icon: ClipboardList },
      { label: "Ma présence", path: "/ma-presence", icon: CalendarCheck },
    ],
  },
  {
    titre: "Budget",
    items: [
      { label: "Suivi budgétaire", path: "/finances/budgets", icon: PieChart },
      { label: "Bailleurs et conventions", path: "/bailleurs", icon: Handshake },
    ],
  },
  {
    titre: "Résultats",
    items: [
      { label: "Indicateurs et évaluations", path: "/se/indicateurs", icon: Target },
      { label: "Rapports", path: "/rapports-bailleurs", icon: FileText },
      { label: "Documents", path: "/documents", icon: FileArchive, exact: true },
    ],
  },
];

/**
 * Vrai pour un compte qui n'a que le rôle administrateur. Son métier est la
 * gestion des comptes utilisateurs, rien d'autre : un seul espace, /admin.
 * (Un compte qui cumule admin et un rôle métier garde son menu métier.)
 */
export const estAdminSeul = (userRoles = []) => userRoles.length > 0 && userRoles.every((r) => r === R.ADMIN);

/** Adresse d'accueil d'un administrateur seul. */
export const ACCUEIL_ADMIN = "/admin/utilisateurs";

/** Vrai si l'utilisateur possède au moins un des rôles (ou si aucun rôle n'est exigé). */
export function aAcces(userRoles = [], roles) {
  if (!roles || roles.length === 0) return true;
  return userRoles.some((r) => roles.includes(r));
}

/** Vrai si tous les rôles de l'utilisateur font partie de la liste (et qu'il en a au moins un). */
const seulement = (userRoles, roles) => userRoles.length > 0 && userRoles.every((r) => roles.includes(r));

/** Vrai pour le Directeur exécutif (sans autre rôle) : il décide et consulte, il ne saisit rien. */
export const neCreeRien = (userRoles = []) => seulement(userRoles, [R.SE]);

/** Vrai si l'utilisateur ne fait pas de demandes de terrain (missions, achats). */
export const sansDemandesTerrain = (userRoles = []) => seulement(userRoles, MENU.sansDemandesTerrain);

/** Vrai pour le technicien terrain, l'animateur ou le superviseur sans autre rôle. */
export const estTerrain = (userRoles = []) => seulement(userRoles, MENU.terrain);

/** Vrai si l'entrée doit figurer dans le menu de cet utilisateur. */
const dansMenu = (userRoles, item) =>
  (!item.menu || userRoles.some((r) => item.menu.includes(r))) && !(item.sauf && seulement(userRoles, item.sauf));

/** Menu de l'utilisateur, selon son métier : sections vides retirées. */
export function menuPour(userRoles = []) {
  // L'administrateur gère uniquement les comptes : rien d'autre dans son menu.
  if (estAdminSeul(userRoles)) {
    return NAVIGATION.filter((section) => section.titre === "Administration");
  }
  if (neCreeRien(userRoles)) return NAVIGATION_SE;
  // Le RP seul (sans rôle de direction, RH, RAF, comptabilité, logistique ni admin) a son menu fixe.
  if (aAcces(userRoles, [R.RP]) && !aAcces(userRoles, [R.SE, R.RAF, R.RH, R.COMPTABLE, R.LOG, R.ADMIN])) {
    return NAVIGATION_RP;
  }
  if (estComptableSeul(userRoles)) return NAVIGATION_COMPTABLE;
  if (estRAFSeul(userRoles)) return sansPagesAbsentes(NAVIGATION_RAF);
  const menu = NAVIGATION.map((section) => ({
    ...section,
    items: section.items.filter((item) => dansMenu(userRoles, item)),
  })).filter((section) => section.items.length > 0);
  return aAcces(userRoles, [R.RP]) ? regrouperApresDemandes(menu) : menu;
}

/**
 * Menu du RP : tout ce qui suit « Demandes » (terrain, équipe, indicateurs, documents)
 * forme un seul groupe sans titre, séparé par un trait, pour que le menu tienne sans défiler.
 */
function regrouperApresDemandes(menu) {
  const i = menu.findIndex((section) => section.titre === "Demandes");
  if (i < 0 || i === menu.length - 1) return menu;
  const suite = menu.slice(i + 1);
  return [...menu.slice(0, i + 1), { separe: true, items: suite.flatMap((section) => section.items) }];
}

/** Libellé de la page courante (entrée de menu la plus précise qui correspond). */
export function titrePage(pathname) {
  let meilleur = null;
  for (const section of [...NAVIGATION, ...sansPagesAbsentes(NAVIGATION_RAF).slice(1), ...NAVIGATION_COMPTABLE.slice(1)]) {
    for (const item of section.items) {
      const chemin = item.path.split("?")[0];
      const correspond = chemin === "/" ? pathname === "/" : pathname === chemin || pathname.startsWith(chemin + "/");
      if (correspond && (!meilleur || chemin.length > meilleur.path.split("?")[0].length)) meilleur = item;
    }
  }
  return meilleur?.label ?? "";
}

/** Nom de l'espace affiché dans le fil d'Ariane des pages communes. */
export const espaceDe = (userRoles = []) => {
  if (estComptableSeul(userRoles)) return "Espace Comptabilité";
  return estRAFSeul(userRoles) ? "Espace RAF" : "Espace RP";
};

/** Libellés lisibles des rôles (affichés sous le nom de l'utilisateur). */
export const LIBELLES_ROLES = {
  ROLE_ADMIN: "Administrateur",
  ROLE_SE: "Directeur exécutif",
  ROLE_RAF: "Responsable administratif et financier",
  ROLE_COMPTABLE: "Comptable",
  ROLE_RH: "Ressources humaines",
  ROLE_RESPONSABLE_PROGRAMMES: "Responsable des programmes",
  ROLE_CHARGE_PROGRAMME: "Chargé de programme",
  ROLE_RESPONSABLE_SE: "Responsable suivi-évaluation",
  ROLE_RESPONSABLE_LOGISTIQUE: "Responsable logistique",
  ROLE_SUPERVISEUR: "Superviseur",
  ROLE_TECHNICIEN_TERRAIN: "Technicien terrain",
  ROLE_ANIMATEUR: "Animateur",
  ROLE_ANTENNE: "Responsable d'antenne",
  ROLE_CHARGE_COMMUNICATION: "Chargé de communication",
};
