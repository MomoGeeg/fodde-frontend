import {
  alerteProjet,
  consommationProjet,
  debloqueEnAlerte,
  enMillions,
  moisAnnee,
  parProgramme,
  useBudgetsProjets,
} from "@/api/suiviBudgetaire";
import { telechargerCsv } from "@/lib/export";
import useAuthStore from "@/stores/auth.store";
import { Fragment, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

const VERT = "#4a7c2f";
const ROUGE = "#c0392b";

/** Barre : remplissage = consommation, trait noir = avancement réel. */
function BarreConsommation({ conso, avancement, alerte }) {
  const largeur = conso === null ? 0 : Math.min(conso, 100);
  return (
    <div className="flex items-center gap-2">
      <div className="relative h-2.5 w-32 rounded-full bg-[#e5e7eb]">
        <div className="h-full rounded-full" style={{ width: `${largeur}%`, backgroundColor: alerte ? ROUGE : VERT }} />
        {avancement !== null && avancement !== undefined && (
          <span className="absolute -top-1 h-[18px] w-0.5 bg-gray-900" style={{ left: `calc(${Math.min(Number(avancement), 100)}% - 1px)` }} />
        )}
      </div>
      <span className="whitespace-nowrap text-xs text-gray-500">
        {conso === null ? "-" : Math.round(conso)} / {avancement === null || avancement === undefined ? "-" : Math.round(Number(avancement))} %
      </span>
    </div>
  );
}

export default function BudgetsProjetsRP() {
  const { user } = useAuthStore();
  const estRAF = (user?.roles ?? []).includes("ROLE_RAF");
  const annee = String(new Date().getFullYear());
  const [exercice, setExercice] = useState(annee);
  const [bailleur, setBailleur] = useState("");
  const [filtre, setFiltre] = useState("TOUS");
  const { data: projets = [], isLoading } = useBudgetsProjets(exercice);

  const lignes = projets
    .map((p) => ({ ...p, conso: consommationProjet(p), alerte: alerteProjet(p) }))
    .filter((p) => !bailleur || p.bailleurs.includes(bailleur))
    .filter((p) => filtre === "TOUS" || p.alerte);
  const bailleurs = [...new Set(projets.flatMap((p) => p.bailleurs))].sort();
  const groupes = parProgramme(lignes);
  const [ouverts, setOuverts] = useState(() => new Set());
  const basculer = (cle) =>
    setOuverts((v) => {
      const n = new Set(v);
      if (n.has(cle)) n.delete(cle);
      else n.add(cle);
      return n;
    });

  const exporter = () =>
    telechargerCsv(`Budgets_des_projets_${exercice || "toute_la_duree"}`, [
      ["Programme", "Projet", "Bailleur", "Fin", "Budget", "Reçu du bailleur", "Dépensé", "Débloqué non justifié", "Consommation %", "Avancement %", "Alerte"],
      ...lignes.map((p) => [
        p.programmeTitre ?? "",
        p.titre,
        p.bailleurs.join(", "),
        moisAnnee(p.dateFin),
        p.budget ?? "",
        p.recu ?? "",
        p.depense ?? "",
        p.debloqueNonJustifie ?? "",
        p.conso === null ? "" : Math.round(p.conso),
        p.avancement ?? "",
        p.alerte ?? "",
      ]),
    ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">{estRAF ? "Espace RAF › Budgets et projets" : "Espace RP › Budget"}</p>
          <h1 className="text-[28px] font-bold leading-tight text-gray-900">Budgets des projets</h1>
        </div>
        <button
          type="button"
          onClick={exporter}
          disabled={isLoading}
          className="rounded-xl border border-[#e5e7eb] bg-white px-4 py-2.5 text-sm font-semibold text-gray-900 shadow-sm hover:bg-gray-50 disabled:opacity-50"
        >
          Exporter (Excel)
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#e5e7eb] bg-white px-3 py-3">
        <label className="block text-sm text-gray-600">
          Bailleur
          <select value={bailleur} onChange={(e) => setBailleur(e.target.value)} className="mt-1 block w-28 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900">
            <option value="">Tous</option>
            {bailleurs.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-gray-600">
          Exercice
          <select value={exercice} onChange={(e) => setExercice(e.target.value)} className="mt-1 block w-36 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900">
            <option value={annee}>{annee}</option>
            <option value="">Toute la durée</option>
          </select>
        </label>
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          {[["TOUS", "Tous"], ["ALERTE", "Avec alerte"]].map(([cle, libelle]) => (
            <button
              key={cle}
              type="button"
              onClick={() => setFiltre(cle)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${filtre === cle ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
            >
              {libelle}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#e5e7eb] bg-white p-6">
        <div className="overflow-x-auto">
          {isLoading ? (
            <p className="py-10 text-center text-sm text-gray-500">Chargement…</p>
          ) : groupes.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">Aucun projet</p>
          ) : (
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-[#e5e7eb] text-gray-600">
                  <th className="px-2 py-3 text-left font-medium">Projet</th>
                  <th className="px-2 py-3 text-right font-medium">Budget</th>
                  <th className="px-2 py-3 text-right font-medium">Reçu du<br />bailleur</th>
                  <th className="px-2 py-3 text-right font-medium">Dépensé</th>
                  <th className="px-2 py-3 text-right font-medium">Débloqué non<br />justifié</th>
                  <th className="px-2 py-3 text-left font-medium">Consommation / avancement</th>
                  <th className="px-2 py-3 text-left font-medium">Alerte</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7eb]">
                {groupes.map((g) => {
                  const ouvert = ouverts.has(g.cle);
                  return (
                    <Fragment key={g.cle}>
                      <tr className="cursor-pointer bg-[#f6f8fb] align-middle" onClick={() => basculer(g.cle)}>
                        <td className="max-w-[200px] px-2 py-4">
                          <span className="flex items-start gap-1.5 font-bold text-gray-900">
                            <ChevronRight size={16} className={`mt-0.5 shrink-0 transition-transform ${ouvert ? "rotate-90" : ""}`} />
                            {g.titre}
                          </span>
                          <p className="pl-[22px] text-xs text-gray-500">
                            {g.code ? `${g.code} · ` : ""}
                            {g.projets.length} projet{g.projets.length > 1 ? "s" : ""}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-2 py-4 text-right font-bold tabular-nums text-gray-900">{enMillions(g.budget)}</td>
                        <td className="whitespace-nowrap px-2 py-4 text-right font-bold tabular-nums text-gray-900">{enMillions(g.recu)}</td>
                        <td className="whitespace-nowrap px-2 py-4 text-right font-bold tabular-nums text-gray-900">{enMillions(g.depense)}</td>
                        <td className="whitespace-nowrap px-2 py-4 text-right font-bold tabular-nums text-gray-900">{enMillions(g.debloqueNonJustifie)}</td>
                        <td className="px-2 py-4">
                          <BarreConsommation conso={g.conso} avancement={g.avancement} alerte={g.enAlerte > 0} />
                        </td>
                        <td className="px-2 py-4">
                          {g.enAlerte > 0 ? (
                            <span className="text-[13px] font-semibold text-[#c0392b]">
                              {g.enAlerte} projet{g.enAlerte > 1 ? "s" : ""} en alerte
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                      </tr>
                      {ouvert &&
                        g.projets.map((p) => (
                          <tr key={p.projetId} className="align-middle">
                            <td className="max-w-[200px] py-4 pl-8 pr-2">
                              <Link to={`/finances/budgets/${p.projetId}`} className="font-semibold text-primary hover:underline">
                                {p.titre}
                              </Link>
                              <p className="text-xs text-gray-500">
                                {p.bailleurs.length ? p.bailleurs.join(", ") : "-"} · fin {moisAnnee(p.dateFin)}
                              </p>
                            </td>
                            <td className="whitespace-nowrap px-2 py-4 text-right tabular-nums text-gray-900">{enMillions(p.budget)}</td>
                            <td className="whitespace-nowrap px-2 py-4 text-right tabular-nums text-gray-900">{enMillions(p.recu)}</td>
                            <td className="whitespace-nowrap px-2 py-4 text-right font-semibold tabular-nums text-gray-900">{enMillions(p.depense)}</td>
                            <td
                              className={`whitespace-nowrap px-2 py-4 text-right tabular-nums ${debloqueEnAlerte(p) ? "font-semibold text-[#c0392b]" : "text-gray-600"}`}
                            >
                              {enMillions(p.debloqueNonJustifie)}
                            </td>
                            <td className="px-2 py-4">
                              <BarreConsommation conso={p.conso} avancement={p.avancement} alerte={!!p.alerte} />
                            </td>
                            <td className="px-2 py-4">
                              {p.alerte ? (
                                <span className="text-[13px] font-semibold text-[#c0392b]">{p.alerte}</span>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </td>
                          </tr>
                        ))}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
