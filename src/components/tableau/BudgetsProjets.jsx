import { Link } from "react-router-dom";
import { Bloc, Vide } from "@/components/tableau/Blocs";
import { montant } from "@/lib/format";
import { PART_RUBRIQUES, RUBRIQUES } from "@/lib/rubriques";

// Budget de chaque projet sous forme de règle : les quatre rubriques de gauche à droite,
// la part non allouée, puis la réserve pour imprévus (10 %) en fin de règle. Un trait
// vertical marque le montant déjà dépensé.

const CHAMP = {
  salaires: "budgetSalaires",
  activites: "budgetActivites",
  achats: "budgetAchats",
  carburant: "budgetCarburant",
};
const COULEUR = {
  salaires: "bg-rub-salaires",
  activites: "bg-rub-activites",
  achats: "bg-rub-achats",
  carburant: "bg-rub-carburant",
};
const HACHURES = {
  backgroundImage:
    "repeating-linear-gradient(135deg, var(--color-mil) 0 3px, var(--color-mil-pale) 3px 6px)",
};

const nombre = (v) => Number(v) || 0;

function Regle({ projet }) {
  const budget = nombre(projet.budgetTotal);
  const depense = nombre(projet.montantDepense);
  const part = (m) => (budget > 0 ? (nombre(m) / budget) * 100 : 0);
  const reparti = RUBRIQUES.reduce((s, [cle]) => s + part(projet[CHAMP[cle]]), 0);
  const reserve = (1 - PART_RUBRIQUES) * 100;
  const repere = budget > 0 ? Math.min(100, (depense / budget) * 100) : 0;

  return (
    <div className="relative">
      <div className="flex h-3.5 overflow-hidden rounded-sm bg-fond">
        {RUBRIQUES.map(([cle, libelle]) => {
          const largeur = part(projet[CHAMP[cle]]);
          return largeur > 0 ? (
            <div
              key={cle}
              className={COULEUR[cle]}
              style={{ width: `${largeur}%` }}
              title={`${libelle} : ${montant(projet[CHAMP[cle]])}`}
            />
          ) : null;
        })}
        <div style={{ width: `${Math.max(0, 100 - reserve - reparti)}%` }} title="Non alloué" />
        <div style={{ width: `${reserve}%`, ...HACHURES }} title="Réserve imprévus" />
      </div>
      {depense > 0 && (
        <div
          className="absolute -top-1 h-[1.375rem] w-0.5 rounded-full bg-encre"
          style={{ left: `calc(${repere}% - 1px)` }}
          title={`Dépensé : ${montant(depense)}`}
        />
      )}
    </div>
  );
}

function Legende() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-filet px-4 py-3 text-xs text-gray-600">
      {RUBRIQUES.map(([cle, libelle]) => (
        <li key={cle} className="flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-sm ${COULEUR[cle]}`} />
          {libelle}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm" style={HACHURES} />
        Réserve imprévus
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-3 w-0.5 rounded-full bg-encre" />
        Dépensé
      </li>
    </ul>
  );
}

/** Bloc « Budget des projets » : une règle par projet en cours. */
export default function BudgetsProjets({ projets, chargement }) {
  return (
    <Bloc titre="Budget des projets">
      {chargement ? (
        <Vide>Chargement…</Vide>
      ) : projets.length === 0 ? (
        <Vide>Aucun projet en cours.</Vide>
      ) : (
        <>
          <ul className="divide-y divide-filet">
            {projets.map((p) => {
              const budget = nombre(p.budgetTotal);
              const depense = nombre(p.montantDepense);
              const taux = budget > 0 ? Math.round((depense / budget) * 100) : 0;
              return (
                <li key={p.id}>
                  <Link
                    to={`/projets/${p.id}`}
                    className="grid gap-x-6 gap-y-3 px-4 py-4 transition-colors hover:bg-fond/60 md:grid-cols-[minmax(0,16rem)_1fr_6.5rem] md:items-center"
                  >
                    <div className="min-w-0">
                      <p className="line-clamp-2 font-medium text-encre">{p.titre}</p>
                      <p className="text-xs text-gray-500">{p.code}</p>
                    </div>
                    <div>
                      <Regle projet={p} />
                      <p className="mt-2 text-xs tabular-nums text-gray-600">
                        {montant(depense)} dépensés sur {montant(budget)}
                      </p>
                    </div>
                    <p className="text-right">
                      <span className="text-xl font-semibold tabular-nums text-encre">{taux} %</span>
                      <span className="block text-xs text-gray-500">consommé</span>
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Legende />
        </>
      )}
    </Bloc>
  );
}
