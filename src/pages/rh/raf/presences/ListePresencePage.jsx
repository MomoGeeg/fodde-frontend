// Liste de présence du jour (maquette Présences RAF, page 1).
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { TIRET } from "@/lib/tresorerieFormats";
import { useListeJour } from "@/api/presences";
import { Avatar, Chargement } from "../commun";
import {
  FilAriane,
  Navigation,
  Pagination,
  PastilleStatut,
  Segments,
  aujourdhui,
  boutonContour,
  heure,
  jourLong,
  jourVoisin,
  nomEmploye,
  normaliser,
  selectFiltre,
} from "./commun";

const PAR_PAGE = 14;
const FILTRES = [
  { cle: "TOUS", libelle: "Tous" },
  { cle: "A_L_HEURE", libelle: "À l'heure" },
  { cle: "EN_RETARD", libelle: "En retard" },
  { cle: "ABSENT", libelle: "Absents" },
];

const uniques = (lignes, cle) => [...new Set(lignes.map((l) => l.employe[cle]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));

export default function ListePresencePage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const today = aujourdhui();
  const date = params.get("date") && params.get("date") <= today ? params.get("date") : today;
  const { data, isLoading, isError } = useListeJour(date);

  const [filtre, setFiltre] = useState("TOUS");
  const [service, setService] = useState("");
  const [site, setSite] = useState("");
  const [recherche, setRecherche] = useState("");
  const [page, setPage] = useState(1);

  const lignes = useMemo(() => data?.lignes ?? [], [data]);
  const filtrees = useMemo(() => {
    const q = normaliser(recherche.trim());
    return lignes.filter(
      (l) =>
        (!service || l.employe.service === service) &&
        (!site || l.employe.site === site) &&
        (!q || normaliser(`${nomEmploye(l.employe)} ${l.employe.matricule ?? ""}`).includes(q)),
    );
  }, [lignes, service, site, recherche]);
  const compte = (cle) => (cle === "TOUS" ? filtrees.length : filtrees.filter((l) => l.statut === cle).length);
  const affichees = filtre === "TOUS" ? filtrees : filtrees.filter((l) => l.statut === filtre);
  const pages = Math.max(1, Math.ceil(affichees.length / PAR_PAGE));
  const pageCourante = Math.min(page, pages);
  const visibles = affichees.slice((pageCourante - 1) * PAR_PAGE, pageCourante * PAR_PAGE);

  const changerJour = (pas) => {
    setPage(1);
    setParams({ date: jourVoisin(date, pas) });
  };
  const reinitialiserPage = (fn) => (v) => {
    fn(v);
    setPage(1);
  };
  const h = data?.horaires;

  return (
    <div className="space-y-4 font-inter text-[#1c2433]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <FilAriane etapes={[{ libelle: "Espace RAF" }, { libelle: "Présences" }]} />
          <h1 className="text-[28px] font-bold leading-tight text-[#1a1a1a]">Liste de présence</h1>
        </div>
        <Link to={`/rh/presences/recapitulatif?mois=${date.slice(0, 7)}`} className={boutonContour}>
          Récapitulatif mensuel
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5e7eb] bg-white px-4 py-3">
        <Navigation
          libelle={jourLong(date)}
          precedent={() => changerJour(-1)}
          suivant={() => changerJour(1)}
          suivantPossible={date < today}
        />
        {h && (
          <p className="text-[13px] text-[#5b6678]">
            Entrée à {heure(h.entree)}, tolérance {h.toleranceMin} min · Départ à {heure(h.depart)}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segments
          options={FILTRES.map((f) => ({ cle: f.cle, libelle: `${f.libelle} (${compte(f.cle)})` }))}
          valeur={filtre}
          changer={reinitialiserPage(setFiltre)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Service" value={service} onChange={(e) => reinitialiserPage(setService)(e.target.value)} className={selectFiltre}>
            <option value="">Tous les services</option>
            {uniques(lignes, "service").map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select aria-label="Site" value={site} onChange={(e) => reinitialiserPage(setSite)(e.target.value)} className={selectFiltre}>
            <option value="">Tous les sites</option>
            {uniques(lignes, "site").map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9ca3af]" />
            <input
              type="search"
              aria-label="Recherche"
              placeholder="Nom ou matricule"
              value={recherche}
              onChange={(e) => reinitialiserPage(setRecherche)(e.target.value)}
              className={`${selectFiltre} w-56 pl-9`}
            />
          </label>
        </div>
      </div>

      {isLoading || isError ? (
        <Chargement erreur={isError} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-[#e5e7eb] text-left text-xs font-semibold text-[#5b6678]">
                  <th className="px-4 py-3">Employé</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Site</th>
                  <th className="px-4 py-3">Arrivée</th>
                  <th className="px-4 py-3">Départ</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody>
                {!data.ouvre ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#5b6678]">{data.nonOuvre}</td>
                  </tr>
                ) : visibles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#5b6678]">Aucun employé</td>
                  </tr>
                ) : (
                  visibles.map((l) => (
                    <tr
                      key={l.employe.id}
                      onClick={() => navigate(`/rh/presences/employes/${l.employe.id}?mois=${date.slice(0, 7)}`)}
                      className="cursor-pointer border-b border-[#eef1f5] last:border-0 hover:bg-[#f7f8fa]"
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar personne={l.employe} />
                          <div className="min-w-0">
                            <p className="font-bold leading-tight text-[#1a1a1a]">{nomEmploye(l.employe)}</p>
                            <p className="text-xs text-[#5b6678]">{l.employe.poste ?? TIRET}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">{l.employe.service ?? TIRET}</td>
                      <td className="px-4 py-2.5">{l.employe.site ?? TIRET}</td>
                      <td className="px-4 py-2.5 tabular-nums">
                        {l.statut === "EN_RETARD" ? (
                          <>
                            <span className="font-bold text-[#8a4b0f]">{heure(l.arrivee)}</span>
                            <span className="block text-xs text-[#8a4b0f]">+{l.ecartMin} min</span>
                          </>
                        ) : (
                          heure(l.arrivee)
                        )}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">{heure(l.depart)}</td>
                      <td className="px-4 py-2.5">
                        <PastilleStatut statut={l.statut} />
                        {l.statut && l.motif && <span className="mt-0.5 block text-xs text-[#5b6678]">{l.motif}</span>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <Pagination page={pageCourante} pages={data?.ouvre ? pages : 1} changer={setPage} />
    </div>
  );
}
