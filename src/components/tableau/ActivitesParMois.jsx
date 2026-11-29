import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bloc, Vide } from "@/components/tableau/Blocs";

// Activités des projets sur six mois (trois passés, le mois en cours, deux à venir),
// classées par mois de fin prévue : réalisées, en retard, prévues.

const SERIES = [
  { cle: "realisees", libelle: "Réalisées", couleur: "var(--color-primary)" },
  { cle: "enRetard", libelle: "En retard", couleur: "var(--color-laterite)" },
  { cle: "prevues", libelle: "Prévues", couleur: "var(--color-vert-pale)" },
];

const cleMois = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

function parMois(activites) {
  const auj = new Date();
  const debutMois = new Date(auj.getFullYear(), auj.getMonth(), 1);
  const mois = [-3, -2, -1, 0, 1, 2].map((e) => new Date(auj.getFullYear(), auj.getMonth() + e, 1));
  const donnees = mois.map((d) => ({
    cle: cleMois(d),
    mois: d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""),
    realisees: 0,
    enRetard: 0,
    prevues: 0,
  }));
  const index = Object.fromEntries(donnees.map((d, i) => [d.cle, i]));
  for (const a of activites) {
    if (!a.datePrevuFin || a.statut === "ANNULEE") continue;
    const fin = new Date(a.datePrevuFin);
    const i = index[cleMois(fin)];
    if (i === undefined) continue;
    if (a.statut === "REALISEE") donnees[i].realisees += 1;
    else if (fin < debutMois || fin < auj) donnees[i].enRetard += 1;
    else donnees[i].prevues += 1;
  }
  return donnees;
}

function Infobulle({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-filet bg-white px-3 py-2 text-xs shadow-sm">
      <p className="mb-1 font-medium capitalize text-encre">{label}</p>
      {payload
        .filter((p) => p.value > 0)
        .map((p) => (
          <p key={p.dataKey} className="flex items-center gap-1.5 text-gray-600">
            <span className="h-2 w-2 rounded-sm" style={{ background: p.color }} />
            {p.name} : <span className="tabular-nums text-encre">{p.value}</span>
          </p>
        ))}
    </div>
  );
}

/** Bloc « Activités par mois » (diagramme en barres empilées). */
export default function ActivitesParMois({ activites, chargement }) {
  const donnees = parMois(activites);
  const vide = donnees.every((d) => d.realisees + d.enRetard + d.prevues === 0);
  return (
    <Bloc titre="Activités par mois" className="h-full">
      {chargement ? (
        <Vide>Chargement…</Vide>
      ) : vide ? (
        <Vide>Aucune activité sur cette période.</Vide>
      ) : (
        <>
          <div className="h-52 px-2 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={donnees} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="var(--color-filet)" />
                <XAxis
                  dataKey="mois"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12, fill: "#4b5563" }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={28}
                  tick={{ fontSize: 12, fill: "#4b5563" }}
                />
                <Tooltip content={<Infobulle />} cursor={{ fill: "var(--color-fond)" }} />
                {SERIES.map((s, i) => (
                  <Bar
                    key={s.cle}
                    dataKey={s.cle}
                    name={s.libelle}
                    stackId="a"
                    maxBarSize={44}
                    fill={s.couleur}
                    radius={i === SERIES.length - 1 ? [3, 3, 0, 0] : 0}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 px-4 pb-4 pt-2 text-xs text-gray-600">
            {SERIES.map((s) => (
              <li key={s.cle} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.couleur }} />
                {s.libelle}
              </li>
            ))}
          </ul>
        </>
      )}
    </Bloc>
  );
}
