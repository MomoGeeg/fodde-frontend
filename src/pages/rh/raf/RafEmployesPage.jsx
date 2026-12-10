import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useEmployesRaf } from "@/api/rhRaf";
import { Segments } from "@/pages/tresorerie/commun";
import { C, TIRET } from "@/lib/tresorerieFormats";
import { Avatar, BoutonPrincipal, Chargement, EnTetePage, GrilleKpi, Kpi, Pastille } from "./commun";
import { CONTRATS, STATUTS_EMPLOYE, classeFinContrat, dateFr, nomComplet } from "./formats";

// ─────────────────────────────────────────────────────────────────────────────
// Employés de l'espace RAF (maquette du 09/12/2026). Données : GET /api/rh/employes/tableau.
// ─────────────────────────────────────────────────────────────────────────────

const PAR_PAGE = 20;
const SEGMENTS = [
  { cle: "TOUS", label: "Tous" },
  { cle: "EN_POSTE", label: "En poste" },
  { cle: "EN_CONGE", label: "En congé" },
  { cle: "SORTI", label: "Sortis" },
];

const jourMoisFr = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : TIRET);

function texteProjets(projets) {
  if (!projets?.length) return TIRET;
  if (projets.length > 2) return `${projets.length} projets`;
  return projets.join(", ");
}

// ── Filtre déroulant (Service, Projet, Type de contrat) ─────────────────────

function Filtre({ libelle, options, valeur, changer }) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef(null);
  useEffect(() => {
    if (!ouvert) return undefined;
    const fermer = (e) => zone.current && !zone.current.contains(e.target) && setOuvert(false);
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [ouvert]);
  const choisir = (v) => {
    changer(v);
    setOuvert(false);
  };
  return (
    <div ref={zone} className="relative">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-expanded={ouvert}
        className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm ${
          valeur ? "border-[#4a7c2f] text-[#3d6726]" : "border-[#d6dce5] text-[#1c2433]"
        } bg-white hover:bg-[#f5f6f8]`}
      >
        {valeur ?? libelle}
        <span className="text-[9px]">▾</span>
      </button>
      {ouvert && (
        <ul className="absolute left-0 top-10 z-20 max-h-72 min-w-[220px] overflow-auto rounded-lg border border-[#e5e7eb] bg-white py-1 text-sm shadow-lg">
          <li>
            <button type="button" onClick={() => choisir(null)} className="w-full px-3 py-1.5 text-left hover:bg-[#f5f6f8]">
              Tous
            </button>
          </li>
          {options.map((o) => (
            <li key={o}>
              <button
                type="button"
                onClick={() => choisir(o)}
                className={`w-full px-3 py-1.5 text-left hover:bg-[#f5f6f8] ${o === valeur ? "font-semibold text-[#3d6726]" : ""}`}
              >
                {o}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Pagination ───────────────────────────────────────────────────────────────

function Pagination({ page, pages, changer }) {
  if (pages <= 1) return null;
  const bouton = "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-sm";
  return (
    <nav aria-label="Pagination" className="flex items-center gap-1.5">
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => changer(n)}
          aria-current={n === page ? "page" : undefined}
          className={`${bouton} ${n === page ? "border-[#4a7c2f] bg-[#4a7c2f] font-bold text-white" : "border-[#d6dce5] bg-white text-[#1c2433] hover:bg-[#f5f6f8]"}`}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        onClick={() => changer(page + 1)}
        disabled={page >= pages}
        aria-label="Page suivante"
        className={`${bouton} border-[#d6dce5] bg-white text-[#1c2433] hover:bg-[#f5f6f8] disabled:opacity-40`}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function RafEmployesPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError } = useEmployesRaf();
  const [recherche, setRecherche] = useState("");
  const [service, setService] = useState(null);
  const [projet, setProjet] = useState(null);
  const [contrat, setContrat] = useState(null);
  const [statut, setStatut] = useState("TOUS");
  const [page, setPage] = useState(1);
  /** Tout changement de filtre ramène à la première page. */
  const filtrer = (changer) => (v) => {
    changer(v);
    setPage(1);
  };

  const employes = useMemo(() => data?.employes ?? [], [data]);
  const options = useMemo(() => {
    const unique = (valeurs) => [...new Set(valeurs.filter(Boolean))];
    return {
      services: unique(employes.map((e) => e.service)),
      projets: unique(employes.flatMap((e) => e.projets ?? [])).sort((a, b) => a.localeCompare(b, "fr")),
      contrats: unique(employes.map((e) => CONTRATS[e.typeContrat] ?? e.typeContrat)),
    };
  }, [employes]);

  const filtres = useMemo(() => {
    const cherche = recherche.trim().toLowerCase();
    return employes.filter(
      (e) =>
        (!cherche || nomComplet(e).toLowerCase().includes(cherche)) &&
        (!service || e.service === service) &&
        (!projet || (e.projets ?? []).includes(projet)) &&
        (!contrat || (CONTRATS[e.typeContrat] ?? e.typeContrat) === contrat) &&
        (statut === "TOUS" || e.statut === statut),
    );
  }, [employes, recherche, service, projet, contrat, statut]);

  const pages = Math.max(1, Math.ceil(filtres.length / PAR_PAGE));
  const debut = (page - 1) * PAR_PAGE;
  const visibles = filtres.slice(debut, debut + PAR_PAGE);
  const kpi = data?.kpi;

  return (
    <div className="font-inter -m-4 min-h-full space-y-4 bg-[#f5f6f8] p-4 text-[#1c2433] lg:-m-6 lg:px-8 lg:py-7">
      <EnTetePage page="Employés" titre="Gestion du personnel de FODDE">
        <BoutonPrincipal to="/rh/employes/nouveau">+ Nouvel employé</BoutonPrincipal>
      </EnTetePage>

      {isLoading || isError ? (
        <Chargement erreur={isError} />
      ) : (
        <>
          <GrilleKpi>
            <Kpi libelle="En poste" valeur={kpi?.enPoste} note={`${kpi?.dossiers ?? TIRET} dossiers au total`} bande={C.vert} />
            <Kpi
              libelle="En congé aujourd'hui"
              valeur={kpi?.enConge}
              note={kpi?.retourAvant ? `Retours avant le ${jourMoisFr(kpi.retourAvant)}` : TIRET}
              bande={C.moutarde}
            />
            <Kpi libelle="Fins de contrat" valeur={kpi?.finsContrat} note="Dans les 30 jours" couleurNote="#a86f0c" bande={C.moutarde} />
            <Kpi
              libelle="Dossiers incomplets"
              valeur={kpi?.incomplets}
              note="Sans contrat actif ou salaire à 0"
              couleurNote={C.rouge}
              bande={C.rouge}
            />
          </GrilleKpi>

          <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={recherche}
                onChange={(e) => filtrer(setRecherche)(e.target.value)}
                placeholder="Rechercher un nom"
                aria-label="Rechercher un nom"
                className="h-9 w-full max-w-[300px] rounded-lg border border-[#d6dce5] px-3 text-sm outline-none placeholder:text-[#8a94a6] focus:border-[#4a7c2f]"
              />
              <Filtre libelle="Service" options={options.services} valeur={service} changer={filtrer(setService)} />
              <Filtre libelle="Projet" options={options.projets} valeur={projet} changer={filtrer(setProjet)} />
              <Filtre libelle="Type de contrat" options={options.contrats} valeur={contrat} changer={filtrer(setContrat)} />
              <div className="ml-auto">
                <Segments options={SEGMENTS} valeur={statut} changer={filtrer(setStatut)} libelle="Statut" />
              </div>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[960px] text-[13px]">
                <thead>
                  <tr className="border-b border-[#f0f2f6] text-left font-medium text-[#5b6678]">
                    <th className="px-1.5 py-2 font-medium">Nom</th>
                    <th className="px-1.5 py-2 font-medium">Poste</th>
                    <th className="px-1.5 py-2 font-medium">Service</th>
                    <th className="px-1.5 py-2 font-medium">Projet(s)</th>
                    <th className="px-1.5 py-2 font-medium">Contrat</th>
                    <th className="w-[92px] px-1.5 py-2 font-medium">Fin de contrat</th>
                    <th className="px-1.5 py-2 font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((e) => {
                    const s = STATUTS_EMPLOYE[e.statut] ?? STATUTS_EMPLOYE.EN_POSTE;
                    return (
                      <tr
                        key={e.id}
                        onClick={() => navigate(`/rh/employes/${e.id}`)}
                        className="cursor-pointer border-b border-[#f0f2f6] hover:bg-[#fafbfc]"
                      >
                        <td className="px-1.5 py-2">
                          <span className="flex items-center gap-2.5">
                            <Avatar personne={e} />
                            <span className="font-bold text-[#1c2433]">{nomComplet(e)}</span>
                          </span>
                        </td>
                        <td className="px-1.5 py-2">{e.poste ?? TIRET}</td>
                        <td className="px-1.5 py-2 text-[#5b6678]">{e.service ?? TIRET}</td>
                        <td className="px-1.5 py-2 text-[#5b6678]">{texteProjets(e.projets)}</td>
                        <td className="px-1.5 py-2">{CONTRATS[e.typeContrat] ?? e.typeContrat ?? TIRET}</td>
                        <td className={`px-1.5 py-2 tabular-nums ${e.statut === "SORTI" ? "text-[#5b6678]" : classeFinContrat(e.finContrat, data.aujourdhui)}`}>
                          {e.typeContrat === "CDI" ? TIRET : dateFr(e.finContrat)}
                        </td>
                        <td className="px-1.5 py-2">
                          <Pastille fond={s.fond} texte={s.texte}>{s.label}</Pastille>
                        </td>
                      </tr>
                    );
                  })}
                  {!visibles.length && (
                    <tr>
                      <td colSpan={7} className="px-1.5 py-6 text-center text-[#5b6678]">Aucun employé</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <p className="text-[13px] text-[#5b6678]">
                {filtres.length ? `${debut + 1} - ${debut + visibles.length} sur ${filtres.length}` : `0 sur 0`}
              </p>
              <Pagination page={page} pages={pages} changer={setPage} />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
