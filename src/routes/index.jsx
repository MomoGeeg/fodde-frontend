import AppLayout from "@/components/layout/AppLayout";
import RequireRole from "@/components/shared/RequireRole";
import { ACCES, ACCUEIL_ADMIN, R, estAdminSeul, estRAFSeul } from "@/lib/navigation";
import AccueilPage from "@/pages/accueil/AccueilPage";
import AppelFondsFiche from "@/pages/comptabilite/AppelFondsFiche";
import AppelsFondsPage from "@/pages/comptabilite/AppelsFondsPage";
import BonFiche from "@/pages/comptabilite/BonFiche";
import BonsPage from "@/pages/comptabilite/BonsPage";
import DecaissementsPage from "@/pages/comptabilite/DecaissementsPage";
import ExportSagePage from "@/pages/comptabilite/ExportSagePage";
import MouvementsPage from "@/pages/comptabilite/MouvementsPage";
import ParametresComptaPage from "@/pages/comptabilite/ParametresComptaPage";
import ProformaFiche from "@/pages/comptabilite/ProformaFiche";
import ProformasPage from "@/pages/comptabilite/ProformasPage";
import RapprochementPage from "@/pages/comptabilite/RapprochementPage";
import { BailleurFichePage, BailleurFormPage, BailleursPage, FinancementFormPage } from "@/pages/bailleurs/BailleursPages";
import { IndicateurFichePage, IndicateurFormPage, IndicateursPage } from "@/pages/indicateurs/IndicateursPages";
import { GESTIONNAIRES_INDICATEURS } from "@/api/indicateurs";
import { AcquisitionFichePage, AcquisitionFormPage, AcquisitionsPage } from "@/pages/acquisitions/AcquisitionsPages";
import { EquipePage, RapportsTerrainPage, SuiviMensuelPage } from "@/pages/terrain/TerrainPages";
import { CongeFichePage, CongeFormPage, CongesPage } from "@/pages/conges/CongesPages";
import { MissionFichePage, MissionFormPage, MissionsPage, OrdreMissionPage } from "@/pages/missions/MissionsPages";
import ActivitesList from "@/pages/activites/ActivitesList";
import AValiderRP from "@/pages/validations/AValiderRP";
import ValidationsRAF from "@/pages/validations/ValidationsRAF";
import TresoreriePage from "@/pages/tresorerie/TresoreriePage";
import PlanTresoreriePage from "@/pages/tresorerie/PlanTresoreriePage";
import MesDemandes from "@/pages/demandes/MesDemandes";
import SousActiviteFiche from "@/pages/activites/SousActiviteFiche";
import AdminConnexionsPage from "@/pages/admin/AdminConnexionsPage";
import AdminEmployesSansCompte from "@/pages/admin/AdminEmployesSansCompte";
import AdminUserForm from "@/pages/admin/AdminUserForm";
import AdminUsersPage from "@/pages/admin/AdminUsersPage";
import LoginPage from "@/pages/auth/LoginPage";
import DocumentDetail from "@/pages/documents/DocumentDetail";
import DocumentsPage from "@/pages/documents/DocumentsPage";
import DocumentFormPage from "@/pages/documents/DocumentFormPage";
import RapportsBailleurs from "@/pages/rapports/RapportsBailleurs";
import DeposerRapport from "@/pages/rapports/DeposerRapport";
import DocumentValidationPage from "@/pages/documents/DocumentValidationPage";
import BudgetProjetPage from "@/pages/budgets/BudgetProjetPage";
import BudgetsPage from "@/pages/budgets/BudgetsPage";
import BudgetsProjetsRP from "@/pages/budgets/BudgetsProjetsRP";
import FicheBudgetRP from "@/pages/budgets/FicheBudgetRP";
import DepenseFichePage from "@/pages/depenses/DepenseFichePage";
import DepenseFormPage from "@/pages/depenses/DepenseFormPage";
import DepensesPage from "@/pages/depenses/DepensesPage";
import ProjetDetail from "@/pages/projets/ProjetDetail";
import ProjetForm from "@/pages/projets/ProjetForm";
import NouveauProjet from "@/pages/projets/NouveauProjet";
import ProjetsList from "@/pages/projets/ProjetsList";
import ProgrammeForm from "@/pages/projets/ProgrammeForm";
import ProgrammeDetail from "@/pages/projets/ProgrammeDetail";
import RAFBudgets from "@/pages/raf/RAFBudgets";
import RHAlertes from "@/pages/rh/RHAlertes";
import RHEquipeProjet from "@/pages/rh/RHEquipeProjet";
import RHEquipesProjets from "@/pages/rh/RHEquipesProjets";
import RHEmployeDetail from "@/pages/rh/RHEmployeDetail";
import RHEmployeForm from "@/pages/rh/RHEmployeForm";
import RHEmployesList from "@/pages/rh/RHEmployesList";
import RafEmployesPage from "@/pages/rh/raf/RafEmployesPage";
import RafEquipesPage from "@/pages/rh/raf/RafEquipesPage";
import RafCongesPage from "@/pages/rh/raf/RafCongesPage";
import RafEvaluationsPage from "@/pages/rh/raf/RafEvaluationsPage";
import ListePresencePage from "@/pages/rh/raf/presences/ListePresencePage";
import RecapPresencesPage from "@/pages/rh/raf/presences/RecapPresencesPage";
import FichePresencePage from "@/pages/rh/raf/presences/FichePresencePage";
import RafParametresPage from "@/pages/raf/RafParametresPage";
import MaPresencePage from "@/pages/presences/MaPresencePage";
import JustificatifPage from "@/pages/presences/JustificatifPage";
import RHEvaluations from "@/pages/rh/RHEvaluations";
import SecretariatRapports from "@/pages/secretariat/SecretariatRapports";
import SecretariatValidations from "@/pages/secretariat/SecretariatValidations";
import {
  LogistiquePage,
  MaterielFichePage,
  MaterielFormPage,
  VehiculeFichePage,
  VehiculeFormPage,
} from "@/pages/logistique/LogistiquePages";
import ModuleEnPreparation from "@/pages/shared/ModuleEnPreparation";
import useAuthStore from "@/stores/auth.store";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";

function PrivateRoute({ children }) {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  // L'administrateur seul ne voit que la gestion des comptes : toute autre page y renvoie.
  if (estAdminSeul(user?.roles) && !location.pathname.startsWith("/admin")) {
    return <Navigate to={ACCUEIL_ADMIN} replace />;
  }
  return children;
}

/** Garde de rôle pour un groupe de routes. */
const Acces = ({ roles }) => <RequireRole roles={roles} />;

// Suivi budgétaire : les espaces RP et RAF suivent les maquettes ; les autres rôles gardent les pages actuelles.
const estRPSeul = (roles = []) => roles.includes(R.RP) && ![R.RAF, R.SE, R.COMPTABLE].some((r) => roles.includes(r));
const estRAFSuivi = (roles = []) => roles.includes(R.RAF) && ![R.RP, R.SE].some((r) => roles.includes(r));
function SuiviBudgetaire({ rp, autre }) {
  const { user } = useAuthStore();
  return estRPSeul(user?.roles) || estRAFSuivi(user?.roles) ? rp : autre;
}

/** Pages RH de l'espace RAF (maquettes du 09/12/2026) ; les autres rôles gardent les pages actuelles. */
function SelonRAF({ raf, autre }) {
  const { user } = useAuthStore();
  return estRAFSeul(user?.roles) ? raf : autre;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <AppLayout />
            </PrivateRoute>
          }
        >
          <Route index element={<AccueilPage />} />

          {/* ── Direction (Secrétaire exécutif) ─────────────── */}
          <Route element={<Acces roles={ACCES.direction} />}>
            <Route path="secretariat/validations" element={<SecretariatValidations />} />
            <Route path="secretariat/rapports" element={<SecretariatRapports />} />
          </Route>

          {/* ── Projets ─────────────────────────────────────── */}
          <Route element={<Acces roles={ACCES.projets} />}>
            <Route path="projets" element={<ProjetsList />} />
            <Route path="projets/nouveau" element={<NouveauProjet />} />
            <Route path="projets/programmes/nouveau" element={<ProgrammeForm />} />
            <Route path="projets/programmes/:id" element={<ProgrammeDetail />} />
            <Route path="projets/programmes/:id/modifier" element={<ProgrammeForm />} />
            <Route path="projets/:id" element={<ProjetDetail />} />
            <Route path="projets/:id/edit" element={<ProjetForm />} />
            <Route path="activites" element={<ActivitesList />} />
          </Route>
          {/* Fiche lue aussi par le comptable : pièce d'un appel de fonds. */}
          <Route element={<Acces roles={[...ACCES.projets, R.COMPTABLE]} />}>
            <Route path="activites/:id" element={<SousActiviteFiche />} />
          </Route>

          {/* ── Comptabilité ────────────────────────────────── */}
          <Route element={<Acces roles={ACCES.comptabilite} />}>
            <Route path="comptabilite/appels" element={<AppelsFondsPage />} />
            <Route path="comptabilite/decaissements" element={<DecaissementsPage />} />
            <Route path="comptabilite/proformas" element={<ProformasPage />} />
            <Route path="comptabilite/proformas/:id" element={<ProformaFiche />} />
            <Route path="comptabilite/bons" element={<BonsPage />} />
            <Route path="comptabilite/mouvements" element={<MouvementsPage />} />
            <Route path="comptabilite/rapprochement" element={<RapprochementPage />} />
            <Route path="comptabilite/sage" element={<ExportSagePage />} />
            <Route path="comptabilite/parametres" element={<ParametresComptaPage />} />
          </Route>
          <Route element={<Acces roles={ACCES.fichesComptabilite} />}>
            <Route path="comptabilite/appels/:id" element={<AppelFondsFiche />} />
            <Route path="comptabilite/bons/:id" element={<BonFiche />} />
          </Route>

          {/* ── Finances ────────────────────────────────────── */}
          <Route element={<Acces roles={ACCES.depenses} />}>
            <Route path="finances/depenses" element={<DepensesPage />} />
            <Route path="finances/depenses/:id" element={<DepenseFichePage />} />
          </Route>
          <Route element={<Acces roles={ACCES.budgetsProjets} />}>
            <Route path="finances/budgets" element={<SuiviBudgetaire rp={<BudgetsProjetsRP />} autre={<BudgetsPage />} />} />
            <Route path="finances/budgets/:projet_id" element={<SuiviBudgetaire rp={<FicheBudgetRP />} autre={<BudgetProjetPage />} />} />
          </Route>
          <Route element={<Acces roles={ACCES.saisieDepenses} />}>
            <Route path="finances/depenses/nouvelle" element={<DepenseFormPage />} />
          </Route>
          <Route element={<Acces roles={ACCES.budgetsProjets} />}>
            <Route path="bailleurs" element={<BailleursPage />} />
            <Route path="bailleurs/:id" element={<BailleurFichePage />} />
          </Route>
          <Route element={<Acces roles={[R.RP, R.SE, R.ADMIN]} />}>
            <Route path="bailleurs/nouveau" element={<BailleurFormPage />} />
            <Route path="financements/nouveau" element={<FinancementFormPage />} />
          </Route>
          <Route element={<Acces roles={ACCES.budgetAnnuel} />}>
            <Route path="raf/budgets" element={<RAFBudgets />} />
            <Route path="finances/avances" element={<ModuleEnPreparation titre="Avances à justifier" />} />
            <Route path="raf/parametres" element={<RafParametresPage />} />
          </Route>
          <Route element={<Acces roles={[R.RAF, R.ADMIN]} />}>
            <Route path="raf/tresorerie" element={<TresoreriePage />} />
            <Route path="raf/tresorerie/plan" element={<PlanTresoreriePage />} />
          </Route>

          {/* ── Demandes ouvertes à tous : missions, achats, congés (chacun voit les siens) ── */}
          <Route path="mes-demandes" element={<MesDemandes />} />
          <Route path="ma-presence" element={<MaPresencePage />} />
          <Route path="presences/justificatifs/:id" element={<JustificatifPage />} />
          <Route path="missions" element={<MissionsPage />} />
          <Route path="missions/nouvelle" element={<MissionFormPage />} />
          <Route path="missions/:id" element={<MissionFichePage />} />
          <Route path="missions/:id/ordre" element={<OrdreMissionPage />} />
          <Route element={<Acces roles={ACCES.validations} />}>
            <Route path="validations" element={<ValidationsRAF />} />
          </Route>
          <Route element={<Acces roles={ACCES.aValiderRP} />}>
            <Route path="a-valider" element={<AValiderRP />} />
          </Route>
          <Route path="acquisitions" element={<AcquisitionsPage />} />
          <Route path="acquisitions/nouvelle" element={<AcquisitionFormPage />} />
          <Route path="acquisitions/:id" element={<AcquisitionFichePage />} />
          <Route path="conges" element={<SelonRAF raf={<RafCongesPage />} autre={<CongesPage />} />} />
          <Route path="conges/:id" element={<CongeFichePage />} />
          <Route path="conges/nouveau" element={<CongeFormPage />} />

          {/* ── Terrain : planning, rapports, équipe du superviseur ── */}
          <Route element={<Acces roles={ACCES.terrain} />}>
            <Route path="terrain/suivi" element={<SuiviMensuelPage />} />
          </Route>
          <Route element={<Acces roles={ACCES.superviseur} />}>
            <Route path="terrain/equipe" element={<EquipePage />} />
          </Route>
          <Route element={<Acces roles={ACCES.rapportsTerrain} />}>
            <Route path="terrain/rapports" element={<RapportsTerrainPage />} />
          </Route>

          {/* ── Ressources humaines ─────────────────────────── */}
          <Route element={<Acces roles={ACCES.employes} />}>
            <Route path="rh/employes" element={<SelonRAF raf={<RafEmployesPage />} autre={<RHEmployesList />} />} />
            <Route path="rh/employes/:id" element={<RHEmployeDetail />} />
          </Route>
          <Route element={<Acces roles={ACCES.rh} />}>
            <Route path="rh/employes/nouveau" element={<RHEmployeForm />} />
            <Route path="rh/employes/:id/edit" element={<RHEmployeForm />} />
            <Route path="rh/evaluations" element={<SelonRAF raf={<RafEvaluationsPage />} autre={<RHEvaluations />} />} />
            <Route path="rh/alertes" element={<RHAlertes />} />
            <Route path="rh/equipes" element={<SelonRAF raf={<RafEquipesPage />} autre={<RHEquipesProjets />} />} />
            <Route path="rh/equipes/:projetId" element={<RHEquipeProjet />} />
          </Route>
          <Route element={<Acces roles={[R.RAF, R.RH, R.ADMIN]} />}>
            <Route path="rh/presences" element={<ListePresencePage />} />
            <Route path="rh/presences/recapitulatif" element={<RecapPresencesPage />} />
            <Route path="rh/presences/employes/:id" element={<FichePresencePage />} />
          </Route>

          {/* ── Suivi-évaluation ────────────────────────────── */}
          <Route element={<Acces roles={ACCES.suiviEvaluation} />}>
            <Route path="se" element={<Navigate to="/se/indicateurs" replace />} />
            <Route path="se/indicateurs" element={<IndicateursPage />} />
            <Route path="se/indicateurs/:id" element={<IndicateurFichePage />} />
            <Route path="se/indicateurs/:id/edit" element={<AncienneModification />} />
          </Route>
          <Route element={<Acces roles={GESTIONNAIRES_INDICATEURS} />}>
            <Route path="se/indicateurs/nouveau" element={<IndicateurFormPage />} />
          </Route>

          {/* ── Documents (tous les utilisateurs) ───────────── */}
          <Route path="documents" element={<DocumentsPage />} />
          <Route path="documents/nouveau" element={<DocumentFormPage />} />
          <Route path="rapports-bailleurs" element={<RapportsBailleurs />} />
          <Route path="rapports-bailleurs/deposer" element={<DeposerRapport />} />
          <Route path="documents/:id" element={<DocumentDetail />} />
          <Route element={<Acces roles={ACCES.validationDocuments} />}>
            <Route path="documents/validation" element={<DocumentValidationPage />} />
          </Route>

          {/* ── Logistique ──────────────────────────────────── */}
          <Route element={<Acces roles={ACCES.logistique} />}>
            <Route path="logistique" element={<LogistiquePage />} />
            <Route path="logistique/materiels/:id" element={<MaterielFichePage />} />
            <Route path="logistique/vehicules/:id" element={<VehiculeFichePage />} />
          </Route>
          <Route element={<Acces roles={ACCES.saisieLogistique} />}>
            <Route path="logistique/materiels/nouveau" element={<MaterielFormPage />} />
            <Route path="logistique/materiels/:id/modifier" element={<MaterielFormPage />} />
            <Route path="logistique/vehicules/nouveau" element={<VehiculeFormPage />} />
            <Route path="logistique/vehicules/:id/modifier" element={<VehiculeFormPage />} />
          </Route>

          {/* ── Administration ──────────────────────────────── */}
          <Route element={<Acces roles={ACCES.administration} />}>
            <Route path="admin" element={<Navigate to="/admin/utilisateurs" replace />} />
            <Route path="admin/utilisateurs" element={<AdminUsersPage />} />
            <Route path="admin/utilisateurs/nouveau" element={<AdminUserForm />} />
            <Route path="admin/utilisateurs/:id/edit" element={<AdminUserForm />} />
            <Route path="admin/sans-compte" element={<AdminEmployesSansCompte />} />
            <Route path="admin/connexions" element={<AdminConnexionsPage />} />
          </Route>

          {/* Anciennes adresses (favoris, liens d'alertes) */}
          <Route path="mes-documents" element={<Navigate to="/documents" replace />} />
          <Route path="finances/documents" element={<Navigate to="/documents" replace />} />
          <Route path="secretariat/documents/:id" element={<AncienDocument />} />
          <Route path="raf/validation-depenses" element={<Navigate to="/finances/depenses" replace />} />
          <Route path="raf/missions" element={<Navigate to="/missions" replace />} />
          <Route path="raf/rapports" element={<Navigate to="/finances/budgets" replace />} />
          {/* La collecte de terrain se fait désormais avec KoboCollect */}
          {["se/formulaires/*", "se/collecte/*", "se/donnees", "se/validation", "terrain/*"].map((p) => (
            <Route key={p} path={p} element={<Navigate to="/se/indicateurs" replace />} />
          ))}
          <Route path="raf/acquisitions" element={<Navigate to="/acquisitions" replace />} />
          <Route path="rh/conges" element={<Navigate to="/conges" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

/** Le backend ne permet pas de modifier un indicateur : retour à sa fiche. */
function AncienneModification() {
  const { id } = useParams();
  return <Navigate to={`/se/indicateurs/${id}`} replace />;
}

/** /secretariat/documents/:id → /documents/:id */
function AncienDocument() {
  const { id } = useParams();
  return <Navigate to={`/documents/${id}`} replace />;
}
