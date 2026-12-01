import { estATraiter } from "@/api/acquisitions";
import api from "@/api/axios";
import { R, aAcces, estTerrain, sansDemandesTerrain } from "@/lib/navigation";
import useAuthStore from "@/stores/auth.store";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";
import TableauDeBordRH from "./TableauDeBordRH";
import TableauDeBordRP from "./TableauDeBordRP";
import BudgetsProjets from "@/components/tableau/BudgetsProjets";
import { usePortefeuille } from "./portefeuille";
import TableauDeBordSE from "./TableauDeBordSE";
import TableauDeBordTerrain from "./TableauDeBordTerrain";

// ─────────────────────────────────────────────────────────────────────────────
// Page d'accueil commune : ce que j'ai à faire, où en sont mes demandes,
// les alertes, et au plus 4 chiffres clés. Remplace les tableaux de bord
// par rôle. Chaque bloc n'apparaît que pour les rôles concernés.
// ─────────────────────────────────────────────────────────────────────────────

/** GET qui renvoie une liste vide si le rôle n'a pas accès ou si l'appel échoue. */
const liste = (url) =>
  api
    .get(url)
    .then((r) => (Array.isArray(r.data) ? r.data : []))
    .catch(() => []);

const fcfa = (n) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Number(n) || 0) + " F CFA";

/** Construit la liste « À traiter » selon les rôles. */
async function chargerATraiter(roles, userId) {
  const taches = [];
  const ajouter = (libelle, nombre, lien) => {
    if (nombre > 0) taches.push({ libelle, nombre, lien });
  };

  const appels = [];

  if (aAcces(roles, [R.RAF])) {
    appels.push(
      Promise.all([liste("/api/depenses?statut=SOUMISE"), liste("/api/depenses?statut=VERIFIEE")]).then(
        ([soumises, verifiees]) =>
          ajouter("Dépenses à vérifier ou valider", soumises.length + verifiees.length, "/finances/depenses"),
      ),
      liste("/api/missions").then((m) =>
        ajouter(
          "Missions à valider (équipe et budget)",
          m.filter((x) => x.statut === "SOUMISE" || x.statut === "ORGANISEE").length,
          "/missions",
        ),
      ),
      liste("/api/conges/en-attente").then((c) =>
        ajouter("Congés à approuver", c.filter((x) => x.statut === "VALIDE_RH").length, "/conges"),
      ),
    );
  }

  // Missions : chaque service à son étape (RAF, SE, logistique, comptabilité)
  appels.push(
    liste("/api/missions").then((m) => {
      if (aAcces(roles, [R.LOG]))
        ajouter("Missions à organiser (véhicule, chauffeur)", m.filter((x) => x.statut === "APPROUVEE_N1").length, "/missions");
      if (aAcces(roles, [R.SE]))
        ajouter("Missions à valider", m.filter((x) => x.statut === "EN_VALIDATION_SE").length, "/missions");
      if (aAcces(roles, [R.COMPTABLE]))
        ajouter("Missions : fonds à débloquer", m.filter((x) => x.statut === "VALIDEE").length, "/missions");
    }),
  );

  if (aAcces(roles, [R.SE])) {
    appels.push(
      liste("/api/depenses?statut=EN_APPROBATION_SE").then((d) =>
        ajouter("Dépenses à approuver", d.length, "/finances/depenses"),
      ),
      liste("/api/projets").then((p) =>
        ajouter("Projets à valider", p.filter((x) => x.statut === "EN_VALIDATION").length, "/secretariat/validations"),
      ),
      liste("/api/allocations/en-validation").then((a) =>
        ajouter("Allocations budgétaires à valider", a.length, "/secretariat/validations"),
      ),
      liste("/api/documents/en-validation").then((d) =>
        ajouter("Documents à valider", d.length, "/documents/validation"),
      ),
    );
  }

  // Acquisitions : validation (RP, RAF), bon de commande (comptable), vérification (RAF, DE)
  if (aAcces(roles, [R.RP, R.RAF, R.COMPTABLE, R.SE])) {
    appels.push(
      liste("/api/acquisitions").then((a) =>
        ajouter("Acquisitions à traiter", a.filter((x) => estATraiter(x, roles)).length, "/acquisitions"),
      ),
    );
  }

  if (aAcces(roles, [R.CP])) {
    appels.push(
      liste("/api/suivis-terrain/equipe").then((s) =>
        ajouter("Plannings et rapports à valider", s.filter((x) => x.aDecider).length, "/terrain/suivi"),
      ),
    );
  }

  if (aAcces(roles, [R.COMPTABLE])) {
    appels.push(
      liste(`/api/depenses/mes-depenses?userId=${userId}`).then((d) => {
        ajouter("Dépenses rejetées à corriger", d.filter((x) => x.statut === "REJETEE").length, "/finances/depenses");
        ajouter("Brouillons à soumettre", d.filter((x) => x.statut === "BROUILLON").length, "/finances/depenses");
      }),
    );
  }

  await Promise.all(appels);
  return taches;
}

/** Suivi des demandes de l'utilisateur : missions, achats, congés et, pour le comptable, dépenses. */
async function chargerMesDemandes(roles, userId) {
  const [missions, achats, depenses, conges] = await Promise.all([
    liste("/api/missions/mes-missions"),
    liste("/api/acquisitions/mes-acquisitions"),
    aAcces(roles, [R.COMPTABLE]) ? liste(`/api/depenses/mes-depenses?userId=${userId}`) : Promise.resolve([]),
    liste("/api/conges/mes-conges"),
  ]);
  const compter = (l, statuts) => l.filter((x) => statuts.includes(x.statut)).length;
  return [
    { libelle: "Dépenses en cours de validation", nombre: compter(depenses, ["SOUMISE", "VERIFIEE", "EN_APPROBATION_SE"]), lien: "/finances/depenses?vue=toutes" },
    { libelle: "Dépenses rejetées", nombre: compter(depenses, ["REJETEE"]), lien: "/finances/depenses" },
    { libelle: "Missions en préparation", nombre: compter(missions, ["SOUMISE", "APPROUVEE_N1", "ORGANISEE", "EN_VALIDATION_SE", "VALIDEE"]), lien: "/missions?vue=toutes" },
    { libelle: "Missions prêtes à venir", nombre: missions.filter((x) => x.statut === "PRETE" && x.dateFin >= new Date().toISOString().slice(0, 10)).length, lien: "/missions?vue=toutes" },
    { libelle: "Achats en attente", nombre: compter(achats, ["EN_ATTENTE"]), lien: "/acquisitions?vue=toutes" },
    { libelle: "Achats approuvés", nombre: compter(achats, ["APPROUVEE", "BON_COMMANDE"]), lien: "/acquisitions?vue=toutes" },
    { libelle: "Achats conformes", nombre: compter(achats, ["CONFORME"]), lien: "/acquisitions?vue=toutes" },
    { libelle: "Congés en attente", nombre: compter(conges, ["EN_ATTENTE", "VALIDE_RH"]), lien: "/conges?vue=toutes" },
    { libelle: "Congés approuvés à venir", nombre: conges.filter((c) => c.statut === "APPROUVE" && c.dateFin >= new Date().toISOString().slice(0, 10)).length, lien: "/conges?vue=toutes" },
  ].filter((r) => r.nombre > 0);
}

/** 4 chiffres clés pour la direction et le RAF. */
async function chargerChiffres(roles) {
  const [projets, stats, avances] = await Promise.all([
    liste("/api/projets"),
    api
      .get("/api/depenses/stats/mois-courant")
      .then((r) => r.data?.total ?? 0)
      .catch(() => null),
    aAcces(roles, [R.RAF, R.SE]) ? liste("/api/avances?justifiee=false") : Promise.resolve(null),
  ]);
  const actifs = projets.filter((p) => p.statut === "ACTIF");
  const chiffres = [
    { libelle: "Projets actifs", valeur: actifs.length, lien: "/projets" },
    {
      libelle: "Budget des projets actifs",
      valeur: fcfa(actifs.reduce((s, p) => s + Number(p.budgetTotal ?? 0), 0)),
      lien: "/finances/budgets",
    },
  ];
  if (stats !== null) chiffres.push({ libelle: "Dépenses validées ce mois", valeur: fcfa(stats), lien: "/finances/depenses" });
  if (avances !== null) chiffres.push({ libelle: "Avances non justifiées", valeur: avances.length });
  return chiffres;
}

/**
 * Titre de l'accueil selon le métier. Plusieurs rôles : celui du tableau de bord affiché
 * (SE, RP, RH, terrain), puis les autres dans l'ordre de la liste.
 */
function titreAccueil(roles, { estSE, estRP, estRH, terrain }) {
  if (estSE) return "Vue d'ensemble de l'ONG";
  if (estRP) return "Pilotage des programmes";
  if (estRH) return "Gestion du personnel";
  if (terrain) {
    if (aAcces(roles, [R.SUP])) return "Supervision du terrain";
    if (aAcces(roles, [R.TT])) return "Mes périmètres et activités";
    return "Mes activités de terrain";
  }
  const titres = [
    [R.RAF, "Finances et validations"],
    [R.CP, "Suivi de mes projets"],
    [R.COMPTABLE, "Comptabilité"],
    [R.RSE, "Suivi-évaluation"],
    [R.LOG, "Logistique et parc"],
    [R.COM, "Communication"],
    [R.ADMIN, "Administration des comptes"],
  ];
  return titres.find(([role]) => aAcces(roles, [role]))?.[1] ?? "Mon espace";
}

/** Date du jour en toutes lettres : « Lundi 24 novembre 2026 ». */
function dateDuJour() {
  const texte = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/** Règle de budget des projets en cours (accueil du RAF). */
function BudgetsDuPortefeuille() {
  const { lignesProjets, chargeProjets } = usePortefeuille();
  return <BudgetsProjets projets={lignesProjets.map((l) => l.projet)} chargement={chargeProjets} />;
}

export default function AccueilPage() {
  const { user } = useAuthStore();
  const roles = user?.roles ?? [];

  // Le Secrétaire exécutif a son tableau de bord (vue d'ensemble de l'ONG).
  const estSE = aAcces(roles, [R.SE]);
  const voitAlertes = !estSE && aAcces(roles, [R.RAF, R.ADMIN]);
  const voitChiffres = !estSE && aAcces(roles, [R.RAF]);
  // Le responsable des programmes a son propre tableau de bord (s'il n'a pas aussi un rôle de direction).
  const estRP = aAcces(roles, [R.RP]) && !aAcces(roles, [R.SE, R.RAF]);
  // Les RH ont aussi leur tableau de bord (sauf s'ils ont un rôle de direction ou de programme).
  const estRH = aAcces(roles, [R.RH]) && !aAcces(roles, [R.SE, R.RAF, R.RP]);
  // Techniciens terrain et superviseurs : leurs périmètres, formations et activités.
  const terrain = estTerrain(roles);
  const tableauDeBord = estSE || estRP || estRH || terrain;
  // Le SE ne fait pas de demandes ; les RH n'en suivent pas depuis l'accueil.
  const sansMesDemandes = estSE || estRH;

  const aTraiter = useQuery({
    queryKey: ["accueil", "a-traiter", roles],
    queryFn: () => chargerATraiter(roles, user?.id),
    enabled: !tableauDeBord,
    staleTime: 60_000,
  });
  const mesDemandes = useQuery({
    queryKey: ["accueil", "mes-demandes", user?.id],
    queryFn: () => chargerMesDemandes(roles, user?.id),
    enabled: !sansMesDemandes,
    staleTime: 60_000,
  });
  const alertes = useQuery({
    queryKey: ["accueil", "alertes"],
    queryFn: () => liste("/api/alertes").then((a) => a.filter((x) => !x.lue).slice(0, 5)),
    enabled: voitAlertes,
    staleTime: 60_000,
  });
  const chiffres = useQuery({
    queryKey: ["accueil", "chiffres", roles],
    queryFn: () => chargerChiffres(roles),
    enabled: voitChiffres,
    staleTime: 5 * 60_000,
  });

  // « Mes demandes » : sur l'accueil RP, elle est placée à côté des activités à suivre.
  const mesDemandesBloc = sansMesDemandes ? null : (
          <section className="rounded-xl border border-filet bg-white">
            <div className="flex items-center justify-between border-b border-filet px-4 py-3">
              <h2 className="text-[15px] font-semibold text-encre">Mes demandes</h2>
              {terrain ? (
                <span className="flex gap-3 text-xs font-medium">
                  <Link to="/conges/nouveau" className="text-primary hover:underline">
                    Congé
                  </Link>
                </span>
              ) : !sansDemandesTerrain(roles) && (
                <span className="flex gap-3 text-xs font-medium">
                  <Link to="/missions/nouvelle" className="text-primary hover:underline">
                    Mission
                  </Link>
                  <Link to="/acquisitions/nouvelle" className="text-primary hover:underline">
                    Achat
                  </Link>
                </span>
              )}
            </div>
            {mesDemandes.data?.length ? (
              <ul className="divide-y divide-filet/70">
                {mesDemandes.data.map((m) => (
                  <li key={m.libelle}>
                    <Link to={m.lien} className="flex items-center justify-between px-4 py-3 text-sm hover:bg-gray-50">
                      <span className="text-gray-700">{m.libelle}</span>
                      <span className="font-semibold text-gray-900 tabular-nums">{m.nombre}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-6 text-sm text-gray-500">
                {mesDemandes.isLoading ? "Chargement…" : "Aucune demande en cours."}
              </p>
            )}
          </section>
  );

  return (
    <div className={`mx-auto space-y-6 ${tableauDeBord ? "max-w-6xl" : "max-w-5xl"}`}>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-encre">
          {titreAccueil(roles, { estSE, estRP, estRH, terrain })}
        </h1>
        <p className="mt-1 text-sm text-gray-500">{dateDuJour()}</p>
      </header>

      {voitChiffres && (
        <section className="grille-cartes grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(chiffres.data ?? [{}, {}, {}, {}]).map((c, i) => {
            const contenu = (
              <>
                  <p className="text-[13px] text-gray-600">{c.libelle ?? " "}</p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight text-encre tabular-nums">
                    {chiffres.isLoading ? "…" : c.valeur}
                  </p>
              </>
            );
            const classe = "block rounded-xl border border-filet bg-white p-4";
            return c.lien ? (
              <Link key={c.libelle} to={c.lien} className={`${classe} hover:bg-gray-50`}>
                {contenu}
              </Link>
            ) : (
              <div key={c.libelle ?? i} className={classe}>
                {contenu}
              </div>
            );
          })}
        </section>
      )}

      {estSE && <TableauDeBordSE />}
      {estRP && <TableauDeBordRP blocDemandes={mesDemandesBloc} />}
      {estRH && <TableauDeBordRH />}
      {terrain && <TableauDeBordTerrain />}

      {!tableauDeBord && (
        <section className="rounded-xl border border-filet bg-white">
          <h2 className="border-b border-filet px-4 py-3 text-[15px] font-semibold text-encre">À traiter</h2>
          {aTraiter.isLoading ? (
            <p className="px-4 py-6 text-sm text-gray-500">Chargement…</p>
          ) : aTraiter.data?.length ? (
            <ul className="divide-y divide-filet/70">
              {aTraiter.data.map((t) => (
                <li key={t.libelle}>
                  <Link to={t.lien} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-50">
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-2 text-xs font-semibold text-white tabular-nums">
                      {t.nombre}
                    </span>
                    <span className="flex-1 text-gray-800">{t.libelle}</span>
                    <ChevronRight size={16} className="text-gray-400" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-sm text-gray-500">Rien à traiter pour le moment.</p>
          )}
        </section>
      )}

      {voitChiffres && <BudgetsDuPortefeuille />}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {!estRP && mesDemandesBloc}

        {voitAlertes && (
          <section className="rounded-xl border border-filet bg-white">
            <h2 className="border-b border-filet px-4 py-3 text-[15px] font-semibold text-encre">Alertes</h2>
            {alertes.data?.length ? (
              <ul className="divide-y divide-filet/70">
                {alertes.data.map((a) => {
                  const contenu = (
                    <>
                      <TriangleAlert
                        size={16}
                        className={`mt-0.5 shrink-0 ${a.niveau === "CRITIQUE" ? "text-danger" : "text-warning"}`}
                      />
                      <span className="min-w-0">
                        <span className="block text-gray-800">{a.titre}</span>
                        {a.description && <span className="block text-xs text-gray-500">{a.description}</span>}
                      </span>
                    </>
                  );
                  return (
                    <li key={a.id}>
                      {a.lien ? (
                        <Link to={a.lien} className="flex gap-3 px-4 py-3 text-sm hover:bg-gray-50">
                          {contenu}
                        </Link>
                      ) : (
                        <div className="flex gap-3 px-4 py-3 text-sm">{contenu}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-6 text-sm text-gray-500">
                {alertes.isLoading ? "Chargement…" : "Aucune alerte."}
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
