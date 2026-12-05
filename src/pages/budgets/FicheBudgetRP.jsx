import {
  SEUIL_ACCORD_BAILLEUR,
  consommationLigne,
  enMillions,
  moisAnnee,
  useFicheBudget,
  useProposerReamenagement,
} from "@/api/suiviBudgetaire";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

const COULEURS = { vert: "#4a7c2f", moutarde: "#c9932a", rouge: "#c0392b" };
const n = (v) => Number(v) || 0;
const pourcent1 = (v) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v);

const niveau = (conso) => (conso === null ? "vert" : conso > 100 ? "rouge" : conso >= 85 ? "moutarde" : "vert");

/** « Frais de gestion (7 %) » quand la convention précise le taux. */
const libelleLigne = (l, taux) =>
  taux !== null && taux !== undefined && /^frais de gestion/i.test(l.intitule) && !/%/.test(l.intitule)
    ? `${l.intitule} (${new Intl.NumberFormat("fr-FR").format(Number(taux))} %)`
    : l.intitule;

const reamenagementTexte = (v) => {
  if (!n(v)) return "-";
  return `${n(v) > 0 ? "+" : ""}${enMillions(v, { fixe: false })}`;
};

function Consommation({ conso }) {
  if (conso === null) return <span className="text-gray-400">-</span>;
  const couleur = COULEURS[niveau(conso)];
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-28 rounded-full bg-[#e5e7eb]">
        <div className="h-full rounded-full" style={{ width: `${Math.min(conso, 100)}%`, backgroundColor: couleur }} />
      </div>
      <span className="w-10 whitespace-nowrap text-right text-xs text-gray-500">{Math.round(conso)} %</span>
    </div>
  );
}

const montantSaisi = (texte) => Number(String(texte).replace(/[^\d]/g, "")) || 0;
const espaces = (v) => (v ? new Intl.NumberFormat("fr-FR").format(v) : "");

function PropositionReamenagement({ projetId, lignes, taux, fermer }) {
  const [origine, setOrigine] = useState("");
  const [destination, setDestination] = useState("");
  const [montant, setMontant] = useState(0);
  const [justification, setJustification] = useState("");
  const proposer = useProposerReamenagement(projetId);

  const ligneDest = lignes.find((l) => l.id === destination);
  const part = ligneDest && montant > 0 && n(ligneDest.revise) > 0 ? montant / n(ligneDest.revise) : null;
  const disponible = (l) => n(l.reste) - n(l.enCoursDeReamenagement);

  const soumettre = async () => {
    if (!origine || !destination) return toast.error("Choisissez les deux lignes.");
    if (origine === destination) return toast.error("Les deux lignes doivent être différentes.");
    if (montant <= 0) return toast.error("Indiquez le montant.");
    if (!justification.trim()) return toast.error("La justification est obligatoire.");
    try {
      await proposer.mutateAsync({ ligneOrigineId: origine, ligneDestinationId: destination, montant, justification: justification.trim() });
      toast.success("Réaménagement soumis.");
      fermer();
    } catch (err) {
      toast.error(err?.response?.data?.erreur ?? "Le réaménagement n'a pas pu être soumis.");
    }
  };

  const champ = "mt-1.5 block w-full rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-3 text-[15px] text-gray-900";
  return (
    <section className="rounded-xl border border-[#e5e7eb] border-t-2 border-t-[#c9932a] bg-white px-6 py-6">
      <h2 className="text-base font-semibold text-gray-900">Proposition de réaménagement budgétaire</h2>
      <div className="mt-4 grid gap-3.5 md:grid-cols-3">
        <label className="block text-sm text-gray-900">
          Prendre sur la ligne *
          <select value={origine} onChange={(e) => setOrigine(e.target.value)} className={champ}>
            <option value="" />
            {lignes.map((l) => (
              <option key={l.id} value={l.id}>
                {libelleLigne(l, taux)} (reste {enMillions(disponible(l))})
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-gray-900">
          Vers la ligne *
          <select value={destination} onChange={(e) => setDestination(e.target.value)} className={champ}>
            <option value="" />
            {lignes
              .filter((l) => l.id !== origine)
              .map((l) => (
                <option key={l.id} value={l.id}>{libelleLigne(l, taux)}</option>
              ))}
          </select>
        </label>
        <label className="block text-sm text-gray-900">
          Montant (F) *
          <input
            inputMode="numeric"
            value={espaces(montant)}
            onChange={(e) => setMontant(montantSaisi(e.target.value))}
            className={`${champ} text-right tabular-nums`}
          />
        </label>
      </div>

      {part !== null &&
        (part <= SEUIL_ACCORD_BAILLEUR ? (
          <p className="mt-3.5 rounded-lg bg-[#e8f0e1] px-3.5 py-2.5 text-sm text-[#4a7c2f]">Réaménagement de {pourcent1(part * 100)} %</p>
        ) : (
          <p className="mt-3.5 rounded-lg bg-[#fbefd9] px-3.5 py-2.5 text-sm text-[#9a6b12]">
            Plus de 10 % de la ligne : accord écrit du bailleur requis.
          </p>
        ))}

      <label className="mt-4 block text-sm text-gray-900">
        Justification *
        <textarea value={justification} onChange={(e) => setJustification(e.target.value)} rows={2} className={champ} />
      </label>

      <div className="mt-3.5 flex justify-end gap-2">
        <button type="button" onClick={fermer} className="rounded-xl border border-[#e5e7eb] bg-white px-4 py-3 text-[15px] font-semibold text-gray-900 hover:bg-gray-50">
          Annuler
        </button>
        <button
          type="button"
          onClick={soumettre}
          disabled={proposer.isPending}
          className="rounded-xl bg-primary px-4 py-3 text-[15px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          Soumettre à la RAF et au Directeur exécutif
        </button>
      </div>
    </section>
  );
}

export default function FicheBudgetRP() {
  const { projet_id: id } = useParams();
  const { data: fiche, isLoading } = useFicheBudget(id);
  const [ouvert, setOuvert] = useState(false);

  if (isLoading) return <p className="text-sm text-gray-500">Chargement…</p>;
  if (!fiche) return <p className="text-sm text-gray-600">Projet introuvable.</p>;

  const c = fiche.convention;
  const taux = c?.tauxFraisGestion ?? null;
  const debut = c?.dateDebut ?? fiche.dateDebut;
  const fin = c?.dateFin ?? fiche.dateFin;
  const lignes = fiche.lignes;
  const total = lignes.reduce(
    (s, l) => ({ initial: s.initial + n(l.initial), ream: s.ream + n(l.reamenagements), revise: s.revise + n(l.revise), engage: s.engage + n(l.engage), reste: s.reste + n(l.reste) }),
    { initial: 0, ream: 0, revise: 0, engage: 0, reste: 0 },
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">
            <Link to="/finances/budgets" className="text-primary underline">Budgets</Link> › {fiche.code}
          </p>
          <h1 className="text-[28px] font-bold leading-tight text-gray-900">{fiche.titre} · budget</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {c?.bailleurNom ?? "-"} · convention {c?.reference ?? "-"} · {moisAnnee(debut)} → {moisAnnee(fin)} · frais de gestion autorisés :{" "}
            {taux === null ? "-" : `${new Intl.NumberFormat("fr-FR").format(Number(taux))} %`}
          </p>
        </div>
        {lignes.length >= 2 && (
          <button
            type="button"
            onClick={() => setOuvert((v) => !v)}
            className="rounded-xl bg-primary px-4 py-3 text-[15px] font-semibold text-white hover:opacity-90"
          >
            Proposer un réaménagement
          </button>
        )}
      </div>

      <section className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-6">
        <h2 className="text-base font-semibold text-gray-900">Lignes budgétaires</h2>
        {lignes.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">Aucune ligne budgétaire</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-[#e5e7eb] text-gray-600">
                  <th className="px-1.5 py-2.5 text-left font-medium">Ligne</th>
                  <th className="px-1.5 py-2.5 text-right font-medium">Budget initial</th>
                  <th className="px-1.5 py-2.5 text-right font-medium">Réaménagements</th>
                  <th className="px-1.5 py-2.5 text-right font-medium">Budget révisé</th>
                  <th className="px-1.5 py-2.5 text-right font-medium">Engagé</th>
                  <th className="px-1.5 py-2.5 text-right font-medium">Reste</th>
                  <th className="px-1.5 py-2.5 text-left font-medium">Consommation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7eb]">
                {lignes.map((l) => {
                  const conso = consommationLigne(l);
                  const reste = n(l.reste);
                  const classeReste =
                    reste < 0 ? "font-semibold text-[#c0392b]" : conso !== null && conso >= 85 ? "font-semibold text-[#9a6b12]" : "text-gray-700";
                  return (
                    <tr key={l.id}>
                      <td className="px-1.5 py-3 text-gray-900">{libelleLigne(l, taux)}</td>
                      <td className="px-1.5 py-3 text-right tabular-nums text-gray-500">{enMillions(l.initial, { fixe: false })}</td>
                      <td className="px-1.5 py-3 text-right tabular-nums text-gray-500">{reamenagementTexte(l.reamenagements)}</td>
                      <td className="px-1.5 py-3 text-right tabular-nums text-gray-700">{enMillions(l.revise, { fixe: false })}</td>
                      <td className="px-1.5 py-3 text-right font-semibold tabular-nums text-gray-900">{enMillions(l.engage)}</td>
                      <td className={`px-1.5 py-3 text-right tabular-nums ${classeReste}`}>{enMillions(l.reste)}</td>
                      <td className="px-1.5 py-3">
                        <Consommation conso={conso} />
                      </td>
                    </tr>
                  );
                })}
                <tr className="font-semibold text-gray-900">
                  <td className="px-1.5 py-3">Total</td>
                  <td className="px-1.5 py-3 text-right tabular-nums">{enMillions(total.initial)}</td>
                  <td className="px-1.5 py-3 text-right tabular-nums">{total.ream ? enMillions(total.ream) : "0"}</td>
                  <td className="px-1.5 py-3 text-right tabular-nums">{enMillions(total.revise)}</td>
                  <td className="px-1.5 py-3 text-right tabular-nums">{enMillions(total.engage)}</td>
                  <td className="px-1.5 py-3 text-right tabular-nums">{enMillions(total.reste)}</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {ouvert && <PropositionReamenagement projetId={fiche.projetId} lignes={lignes} taux={taux} fermer={() => setOuvert(false)} />}
    </div>
  );
}
