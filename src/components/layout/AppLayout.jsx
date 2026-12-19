import { LIBELLES_ROLES, estComptableSeul, estRAFSeul, menuPour, titrePage } from "@/lib/navigation";
import useAuthStore from "@/stores/auth.store";
import { LogOut, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import CompteurMenu from "./CompteurMenu";

/** Menu commun à tous les rôles (inchangé). */
const STYLE_COMMUN = {
  aside: "w-64 bg-black-fodde text-gray-300",
  entete: "h-14 border-b border-white/10 px-4",
  marque: "gap-2",
  logo: "h-7 w-7 rounded",
  nomOng: "text-sm font-semibold text-white",
  nav: "px-3 py-3",
  section: "mb-3",
  titreSection: "mb-1 px-3 text-[11px] font-medium uppercase tracking-wide text-gray-500",
  entree: "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
  actif: "bg-primary text-white",
  inactif: "hover:bg-white/5 hover:text-white",
  icone: 16,
  trait: 2,
  pied: "border-t border-white/10 p-3",
  piedInterieur: "px-2",
  avatar: "h-8 w-8 bg-primary text-xs font-semibold",
  nom: "text-sm text-white",
  fonction: "text-xs text-gray-500",
  deconnexion: "rounded p-1.5 text-gray-400 hover:bg-white/5 hover:text-white",
};

/** Menu de la RAF selon sa maquette (07/12/2026), resserré pour tenir sans défiler sur un portable. */
const STYLE_MAQUETTE = {
  aside: "w-[248px] bg-[#1a1a1a] font-inter text-[#e5e7eb]",
  entete: "border-b border-[#2b2b2b] px-5 py-3 [@media(max-height:820px)]:py-2.5",
  marque: "gap-2.5",
  logo: "h-7 w-7 rounded-[6px] bg-white object-contain [@media(max-height:820px)]:h-6 [@media(max-height:820px)]:w-6",
  nomOng: "text-[15px] font-bold text-white",
  nav: "flex flex-col px-3 py-2 [@media(max-height:820px)]:py-1",
  section: "flex flex-col gap-px",
  titreSection: "px-3 pb-0.5 pt-2.5 text-[10px] font-medium uppercase tracking-[.08em] text-[#8b9099] [@media(max-height:820px)]:pt-1.5 [@media(max-height:640px)]:!pt-1",
  entree: "flex min-h-8 items-center gap-2.5 rounded-lg px-3 text-[13px] transition-colors [@media(max-height:820px)]:min-h-7 [@media(max-height:820px)]:text-[12.5px] [@media(max-height:640px)]:!min-h-[26px] [@media(max-height:640px)]:!text-xs",
  actif: "bg-[#4a7c2f] font-semibold text-white",
  inactif: "font-medium text-[#e5e7eb] hover:bg-white/5",
  icone: 15,
  trait: 1.8,
  pied: "border-t border-[#2b2b2b] px-4 py-2.5 [@media(max-height:820px)]:py-2",
  piedInterieur: "",
  avatar: "h-8 w-8 bg-[#4a7c2f] text-xs font-semibold",
  nom: "text-[12.5px] font-semibold text-white",
  fonction: "text-[10.5px] text-[#9ca3af]",
  deconnexion: "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-white/5 hover:text-white",
};

/**
 * Mise en page unique de l'application : un menu par sujet, filtré selon les
 * rôles de l'utilisateur, un en-tête avec le titre de la page (caché sur grand écran pour la RAF,
 * dont les pages portent leur propre titre), et la page.
 * Sur mobile, le menu s'ouvre par-dessus le contenu.
 */
export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOuvert, setMenuOuvert] = useState(false);

  const roles = user?.roles ?? [];
  const sections = menuPour(roles);
  // Menus de la RAF et du comptable dessinés selon leur maquette ; les autres rôles gardent le menu commun.
  const comptable = estComptableSeul(roles);
  const maquette = estRAFSeul(roles) || comptable;
  const m = maquette ? STYLE_MAQUETTE : STYLE_COMMUN;
  const titre = titrePage(location.pathname);

  // Fermer le menu mobile après chaque navigation
  useEffect(() => {
    setMenuOuvert(false); // eslint-disable-line react-hooks/set-state-in-effect
  }, [location.pathname]);

  const seDeconnecter = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // Entrée qui ouvre un onglet (« /projets?onglet=projets ») : active seulement sur cet onglet.
  const actif = (path, isActive) => {
    if (!path.includes("?") || !isActive) return isActive;
    const attendu = new URLSearchParams(path.split("?")[1]).get("onglet");
    const courant = new URLSearchParams(location.search).get("onglet") ?? "programmes";
    return attendu === courant;
  };

  const libelleRole = roles.map((r) => LIBELLES_ROLES[r]).filter(Boolean).join(", ");

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 print:block print:h-auto print:overflow-visible print:bg-white">
      {/* Fond sombre derrière le menu mobile */}
      {menuOuvert && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMenuOuvert(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Menu latéral ───────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col transition-transform print:hidden lg:static lg:translate-x-0 ${m.aside} ${
          menuOuvert ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className={`flex shrink-0 items-center justify-between ${m.entete}`}>
          <div className={`flex items-center ${m.marque}`}>
            <img src="/fodde-logo.png" alt="" className={m.logo} />
            <span className={m.nomOng}>ONG FODDE</span>
          </div>
          <button
            className="rounded p-1 text-gray-400 hover:text-white lg:hidden"
            onClick={() => setMenuOuvert(false)}
            aria-label="Fermer le menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className={`flex-1 overflow-y-auto ${m.nav}`}>
          {sections.map((section, i) => (
            <div key={section.titre ?? i} className={section.separe ? "mb-3 border-t border-white/10 pt-3" : m.section}>
              {section.titre && <p className={m.titreSection}>{section.titre}</p>}
              {section.espace && <div className="mx-3 my-2 border-t border-[#2b2b2b] [@media(max-height:820px)]:my-1" role="separator" />}
              {section.blanc && <div className="h-4 [@media(max-height:820px)]:h-2" />}
              {section.items.map(({ label, path, icon: Icon, exact, compteur }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={exact}
                  className={({ isActive }) => `${m.entree} ${actif(path, isActive) ? m.actif : m.inactif}`}
                >
                  <Icon size={m.icone} strokeWidth={m.trait} className="shrink-0" />
                  <span className="truncate">{label}</span>
                  {compteur && <CompteurMenu cle={compteur} />}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className={`shrink-0 ${m.pied}`}>
          <div className={`flex items-center gap-3 ${m.piedInterieur}`}>
            <div className={`flex shrink-0 items-center justify-center rounded-full text-white ${m.avatar}`}>
              {comptable ? "CO" : (user?.prenom?.[0] ?? "") + (user?.nom?.[0] ?? "")}
            </div>
            <div className="min-w-0 flex-1">
              <p className={`truncate ${m.nom}`}>
                {user?.prenom} {user?.nom}
              </p>
              <p className={`truncate ${m.fonction}`} title={libelleRole}>
                {libelleRole}
              </p>
            </div>
            <button onClick={seDeconnecter} className={m.deconnexion} title="Se déconnecter" aria-label="Se déconnecter">
              <LogOut size={m.icone === 17 ? 17 : 16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Contenu ───────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col print:block">
        <header className={`flex h-14 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4 print:hidden lg:px-6 ${maquette ? "lg:hidden" : ""}`}>
          <button
            className="rounded p-1.5 text-gray-600 hover:bg-gray-100 lg:hidden"
            onClick={() => setMenuOuvert(true)}
            aria-label="Ouvrir le menu"
          >
            <Menu size={20} />
          </button>
          <h1 className="truncate text-base font-semibold text-gray-900">{titre}</h1>
        </header>

        <main className={`flex-1 overflow-y-auto p-4 print:overflow-visible print:p-0 ${comptable ? "bg-[#f5f6f8] lg:px-8 lg:py-7" : "lg:p-6"}`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
