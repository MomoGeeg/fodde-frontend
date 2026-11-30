import api from "@/api/axios";
import { messageErreur } from "@/lib/erreurs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAuthStore from "@/stores/auth.store";
import { useState } from "react";
import { toast } from "sonner";
import { RUBRIQUES, nombre, plafondRubriques, totalRubriques, versApi } from "@/lib/rubriques";

const fmt = (n, devise = "XOF") => `${new Intl.NumberFormat("fr-SN").format(Math.round(n))} ${devise}`;

const CHAMP =
  "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:border-green-500 focus:outline-none";

/** Saisie des quatre rubriques, avec le total, le plafond (90 %) et la réserve pour imprévus. */
export function ChampsRubriques({ valeurs, onChange, budget, devise = "XOF" }) {
  const total = totalRubriques(valeurs);
  const plafond = plafondRubriques(budget);
  const depasse = total > plafond + 0.005;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {RUBRIQUES.map(([cle, libelle]) => (
          <label key={cle} className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">{libelle}</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={valeurs[cle]}
              onChange={(e) => onChange({ ...valeurs, [cle]: e.target.value })}
              placeholder="0"
              className={CHAMP}
            />
          </label>
        ))}
      </div>
      <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
        <div className="rounded-lg bg-gray-50 px-3 py-2">
          <dt className="text-xs text-gray-500">Réparti</dt>
          <dd className={`font-semibold tabular-nums ${depasse ? "text-red-600" : "text-gray-900"}`}>
            {fmt(total, devise)} sur {fmt(plafond, devise)}
          </dd>
        </div>
        <div className="rounded-lg bg-gray-50 px-3 py-2">
          <dt className="text-xs text-gray-500">Non alloué</dt>
          <dd className="font-semibold tabular-nums text-gray-900">{fmt(Math.max(0, plafond - total), devise)}</dd>
        </div>
        <div className="rounded-lg bg-gray-50 px-3 py-2">
          <dt className="text-xs text-gray-500">Réserve imprévus (10 %)</dt>
          <dd className="font-semibold tabular-nums text-gray-900">{fmt(nombre(budget) - plafond, devise)}</dd>
        </div>
      </dl>
      {depasse && <p className="text-xs text-red-600">Les rubriques dépassent 90 % du budget.</p>}
    </div>
  );
}

const depuisProjet = (p) => ({
  salaires: p.budgetSalaires ?? "",
  activites: p.budgetActivites ?? "",
  achats: p.budgetAchats ?? "",
  carburant: p.budgetCarburant ?? "",
});

const VALIDE = ["ACTIF", "SUSPENDU", "EN_CLOTURE"];
const STATUT_DEMANDE = {
  EN_ATTENTE_RAF: "En attente du RAF",
  EN_ATTENTE_SE: "En attente du Directeur exécutif",
  VALIDEE: "Validée",
  REJETEE: "Rejetée",
};

/** Carte de la fiche projet : rubriques du budget, modifiables par le RP. */
export function BlocRepartition({ projet, peutModifier }) {
  const queryClient = useQueryClient();
  const [edition, setEdition] = useState(false);
  const [valeurs, setValeurs] = useState(() => depuisProjet(projet));
  const devise = projet.devise ?? "XOF";
  const budget = nombre(projet.budgetTotal);

  // Projet validé : la répartition change par une demande, validée par le RAF puis le SE.
  const valide = VALIDE.includes(projet.statut);
  const cleDemandes = ["projet", projet.id, "demandes-budget"];
  const { user } = useAuthStore();
  const isRAF = user?.roles?.includes("ROLE_RAF") || user?.roles?.includes("ROLE_ADMIN");
  const isSE = user?.roles?.includes("ROLE_SE") || user?.roles?.includes("ROLE_ADMIN");
  const { data: demandes = [] } = useQuery({
    queryKey: cleDemandes,
    queryFn: () => api.get(`/api/projets/${projet.id}/demandes-budget`).then((r) => r.data),
    enabled: valide,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      valide
        ? api.post(`/api/projets/${projet.id}/demandes-budget`, versApi(valeurs)).then((r) => r.data)
        : api.put(`/api/projets/${projet.id}/repartition`, versApi(valeurs)).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projet", projet.id] });
      queryClient.invalidateQueries({ queryKey: ["projets"] });
      queryClient.invalidateQueries({ queryKey: cleDemandes });
      toast.success(valide ? "Demande envoyée au RAF" : "Répartition du budget enregistrée");
      setEdition(false);
    },
    onError: (err) => toast.error(messageErreur(err)),
  });

  const { mutate: decider, isPending: decisionEnCours } = useMutation({
    mutationFn: ({ id, action, motif }) =>
      api.patch(`/api/demandes-budget/${id}/${action}`, motif ? { motif } : {}).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cleDemandes });
      queryClient.invalidateQueries({ queryKey: ["projet", projet.id] });
      toast.success("Demande mise à jour");
    },
    onError: (err) => toast.error(messageErreur(err)),
  });

  const rejeter = (id) => {
    const motif = window.prompt("Motif du rejet");
    if (motif && motif.trim()) decider({ id, action: "rejeter", motif: motif.trim() });
  };

  const enregistrer = () => {
    if (totalRubriques(valeurs) > plafondRubriques(budget) + 0.005) {
      toast.error("Les rubriques dépassent 90 % du budget");
      return;
    }
    mutate();
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-gray-700">Répartition du budget</h3>
        {peutModifier && !edition && (
          <button
            type="button"
            onClick={() => {
              setValeurs(depuisProjet(projet));
              setEdition(true);
            }}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            {valide ? "Demander une modification" : "Modifier la répartition"}
          </button>
        )}
      </div>
      {edition ? (
        <div className="space-y-4">
          <ChampsRubriques valeurs={valeurs} onChange={setValeurs} budget={budget} devise={devise} />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEdition(false)}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={enregistrer}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-60"
            >
              {isPending ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </div>
      ) : (
        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-100">
            {RUBRIQUES.map(([cle, libelle]) => {
              const m = nombre(depuisProjet(projet)[cle]);
              return (
                <tr key={cle}>
                  <td className="py-2 text-gray-700">{libelle}</td>
                  <td className="py-2 text-right tabular-nums text-gray-900">{fmt(m, devise)}</td>
                  <td className="w-16 py-2 text-right tabular-nums text-gray-500">
                    {budget > 0 ? `${Math.round((m / budget) * 100)} %` : ""}
                  </td>
                </tr>
              );
            })}
            <tr>
              <td className="py-2 text-gray-700">Non alloué</td>
              <td className="py-2 text-right tabular-nums text-gray-900">
                {fmt(Math.max(0, plafondRubriques(budget) - totalRubriques(depuisProjet(projet))), devise)}
              </td>
              <td />
            </tr>
            <tr>
              <td className="py-2 text-gray-700">Réserve imprévus</td>
              <td className="py-2 text-right tabular-nums text-gray-900">{fmt(budget - plafondRubriques(budget), devise)}</td>
              <td className="w-16 py-2 text-right tabular-nums text-gray-500">10 %</td>
            </tr>
          </tbody>
        </table>
      )}

      {valide && demandes.length > 0 && (
        <div className="mt-6 border-t border-gray-100 pt-4">
          <h4 className="mb-2 text-sm font-semibold text-gray-700">Demandes de modification</h4>
          <ul className="divide-y divide-gray-100">
            {demandes.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-gray-900">{STATUT_DEMANDE[d.statut] ?? d.statut}</p>
                  <p className="text-xs text-gray-500">
                    {RUBRIQUES.map(([cle, libelle]) => `${libelle} ${fmt(d.repartition?.[cle] ?? 0, devise)}`).join(" · ")}
                  </p>
                  {d.motifRejet && <p className="text-xs text-red-600">Motif : {d.motifRejet}</p>}
                </div>
                <div className="flex gap-2">
                  {d.statut === "EN_ATTENTE_RAF" && isRAF && (
                    <>
                      <button
                        type="button"
                        disabled={decisionEnCours}
                        onClick={() => decider({ id: d.id, action: "valider-raf" })}
                        className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-dark disabled:opacity-60"
                      >
                        Valider
                      </button>
                      <button
                        type="button"
                        disabled={decisionEnCours}
                        onClick={() => rejeter(d.id)}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                      >
                        Rejeter
                      </button>
                    </>
                  )}
                  {d.statut === "EN_ATTENTE_SE" && isSE && (
                    <>
                      <button
                        type="button"
                        disabled={decisionEnCours}
                        onClick={() => decider({ id: d.id, action: "valider-se" })}
                        className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-dark disabled:opacity-60"
                      >
                        Valider
                      </button>
                      <button
                        type="button"
                        disabled={decisionEnCours}
                        onClick={() => rejeter(d.id)}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                      >
                        Rejeter
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
