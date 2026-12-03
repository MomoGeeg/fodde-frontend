import { Link } from "react-router-dom";
import { montant, dateCourte } from "@/lib/format";

// ─────────────────────────────────────────────────────────────────────────────
// Portefeuille de projets (maquette RP) : avancement réel contre attendu, budget
// consommé, fin prévue et statut calculé de chaque projet en cours.
// ─────────────────────────────────────────────────────────────────────────────

const STATUT = {
  bonne: { libelle: "En bonne voie", classe: "bg-[#e8f2e1] text-[#3d6726]" },
  surveiller: { libelle: "À surveiller", classe: "bg-[#fdf0e1] text-[#8a4b0f]" },
  retard: { libelle: "En retard", classe: "bg-[#fbe9e7] text-[#c0392b]" },
};

const pct = (n) => (n == null ? "Sans donnée" : `${Math.round(n)} %`);

export default function PortefeuilleRP({ lignesProjets, chargement }) {
  return (
    <section className="rounded-xl border border-[#e5e7eb] bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 pb-3">
        <h2 className="text-base font-semibold text-[#1a1a1a]">Portefeuille de projets</h2>
        <span className="flex gap-3 text-xs text-[#5b6678]">
          <span className="flex items-center gap-1.5">
            <span className="h-[3px] w-3.5 bg-[#4a7c2f]" />
            Avancement réel
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-0.5 bg-[#c9932a]" />
            Attendu (calendrier)
          </span>
        </span>
      </div>
      {chargement ? (
        <p className="px-4 pb-5 text-sm text-[#5b6678]">Chargement…</p>
      ) : lignesProjets.length === 0 ? (
        <p className="px-4 pb-5 text-sm text-[#5b6678]">Aucun projet en cours.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-y border-[#e8ecf2] text-left text-xs font-medium text-[#5b6678]">
                <th className="px-4 py-2">Projet</th>
                <th className="w-56 px-4 py-2">Avancement réel et attendu</th>
                <th className="w-44 px-4 py-2">Budget consommé</th>
                <th className="px-4 py-2">Fin prévue</th>
                <th className="px-4 py-2">Statut</th>
              </tr>
            </thead>
            <tbody>
              {lignesProjets.map((l) => {
                const statut = STATUT[l.statut];
                return (
                  <tr key={l.projet.id} className="border-b border-[#f0f2f6] align-middle last:border-0">
                    <td className="px-4 py-3">
                      <Link to={`/projets/${l.projet.id}`} className="font-medium text-[#1a1a1a] hover:text-[#4a7c2f]">
                        {l.projet.titre}
                      </Link>
                      <p className="text-xs text-[#5b6678]">{l.projet.code}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative h-2 rounded-full bg-[#eef0f4]">
                        <span
                          className="absolute inset-y-0 left-0 rounded-full bg-[#4a7c2f]"
                          style={{ width: `${l.reel ?? 0}%` }}
                        />
                        {l.attendu != null && (
                          <span
                            className="absolute -top-1 h-4 w-0.5 bg-[#c9932a]"
                            style={{ left: `${l.attendu}%` }}
                          />
                        )}
                      </div>
                      <p className="mt-1.5 text-xs tabular-nums text-[#5b6678]">
                        {pct(l.reel)} réel · {pct(l.attendu)} attendu
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/finances/budgets/${l.projet.id}`} className="block">
                        <span className="block tabular-nums text-[#1a1a1a]">{pct(l.taux * 100)}</span>
                        <span className="text-xs tabular-nums text-[#5b6678]">
                          {montant(l.depense ?? 0)} sur {montant(l.budget)}
                        </span>
                      </Link>
                      {l.alerteBudgetaire && (
                        <p className="mt-1 text-xs font-medium text-[#c0392b]">Alerte budgétaire</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#1a1a1a]">
                      {dateCourte(l.projet.dateFin)}
                    </td>
                    <td className="px-4 py-3">
                      {statut && (
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statut.classe}`}>
                          {statut.libelle}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
