import { TYPES_VALIDATION, useValidationsRAF } from "@/api/validationsRAF";
import { ilYA, joursDepuis, montantSA } from "@/lib/sousActivite";
import api from "@/api/axios";
import { FenetreRenvoi } from "@/pages/accueil/TableauDeBordRAF";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const ONGLETS = [{ cle: "TOUTES", label: "Toutes" }, ...TYPES_VALIDATION];

/**
 * Tout ce que le RAF doit valider, au même endroit : dépenses, missions, acquisitions et bons
 * de commande, congés, programmes. Même disposition que la page « À valider » du RP.
 */
const RETOUR = { retour: { to: "/validations", label: "À valider" } };

export default function ValidationsRAF() {
  const navigate = useNavigate();
  const [onglet, setOnglet] = useState("TOUTES");
  const [recherche, setRecherche] = useState("");
  const [projet, setProjet] = useState("");
  const { data: toutes = [], isLoading } = useValidationsRAF();
  const [aRenvoyer, setARenvoyer] = useState(null);
  const queryClient = useQueryClient();
  const validation = useMutation({
    mutationFn: (l) => api.post(`/api/circuits/${l.type}/${l.demandeId}/valider`),
    onSuccess: () => {
      toast.success("Étape validée");
      queryClient.invalidateQueries({ queryKey: ["circuits"] });
      queryClient.invalidateQueries({ queryKey: ["validations-raf"] });
    },
    onError: (e) => toast.error(e.response?.data?.erreur ?? e.response?.data?.message ?? "Validation impossible"),
  });

  const projets = [...new Set(toutes.map((l) => l.projetCode).filter(Boolean))].sort();
  const lignes = toutes
    .filter((l) => onglet === "TOUTES" || l.type === onglet)
    .filter((l) => !projet || l.projetCode === projet)
    .filter((l) => {
      const q = recherche.trim().toLowerCase();
      return !q || [l.ref, l.intitule, l.demandeur, l.projetCode].some((v) => v?.toLowerCase().includes(q));
    });
  const nombre = (cle) => (cle === "TOUTES" ? toutes.length : toutes.filter((l) => l.type === cle).length);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Espace RAF › Demandes</p>
        <h1 className="text-2xl font-bold text-gray-900">Validations</h1>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex gap-6 overflow-x-auto border-b border-gray-200 px-6">
          {ONGLETS.map((o) => {
            const actif = onglet === o.cle;
            return (
              <button
                key={o.cle}
                type="button"
                onClick={() => setOnglet(o.cle)}
                className={`-mb-px flex items-center gap-2 border-b-2 py-3 text-sm font-medium whitespace-nowrap ${
                  actif ? "border-primary text-primary" : "border-transparent text-gray-600 hover:text-gray-900"
                }`}
              >
                {o.label}
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{nombre(o.cle)}</span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-4 px-6 py-4 md:grid-cols-3">
          <label className="block text-sm text-gray-600 md:col-span-2">
            Recherche
            <input
              type="search"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Réf., intitulé, demandeur…"
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block text-sm text-gray-600">
            Projet
            <select
              value={projet}
              onChange={(e) => setProjet(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none"
            >
              <option value="">Tous les projets</option>
              {projets.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <p className="px-6 py-10 text-center text-sm text-gray-500">Chargement…</p>
          ) : lignes.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-gray-500">Aucune demande à valider</p>
          ) : (
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Réf.</th>
                  <th className="px-4 py-3 font-medium">Intitulé</th>
                  <th className="px-4 py-3 font-medium">Projet</th>
                  <th className="px-4 py-3 font-medium">Demandeur</th>
                  <th className="px-4 py-3 text-right font-medium">Montant</th>
                  <th className="px-4 py-3 font-medium">Reçue</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {lignes.map((l) => {
                  const enRetard = l.date && joursDepuis(l.date) > 3;
                  return (
                    <tr key={l.cle} className="align-top">
                      <td className="px-4 py-4">
                        <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">{l.typeLibelle}</span>
                      </td>
                      <td className="px-4 py-4 text-gray-500">{l.ref ?? "·"}</td>
                      <td className="px-4 py-4">
                        {l.lien ? (
                          <button type="button" onClick={() => navigate(l.lien, { state: RETOUR })} className="text-left font-semibold text-primary hover:underline">
                            {l.intitule}
                          </button>
                        ) : (
                          <span className="font-semibold text-primary">{l.intitule}</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-gray-900">{l.projetCode ?? "·"}</p>
                        <p className="text-xs text-gray-500">{l.projetDetail ?? "·"}</p>
                      </td>
                      <td className="px-4 py-4 text-gray-900">{l.demandeur ?? "·"}</td>
                      <td className="px-4 py-4 text-right font-semibold text-gray-900">{l.montant === null || l.montant === undefined ? "·" : montantSA(l.montant)}</td>
                      <td className={`px-4 py-4 ${enRetard ? "font-semibold text-red-600" : "text-gray-500"}`}>{l.date ? ilYA(l.date) : "·"}</td>
                      <td className="px-4 py-4">
                        {l.branche ? (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={validation.isPending}
                              onClick={() => validation.mutate(l)}
                              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                            >
                              Valider
                            </button>
                            <button
                              type="button"
                              onClick={() => setARenvoyer({ type: l.type, demandeId: l.demandeId, detail: l.detail })}
                              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-gray-50"
                            >
                              Renvoyer
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate(l.lien, { state: RETOUR })}
                            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                          >
                            Examiner
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {aRenvoyer && <FenetreRenvoi demande={aRenvoyer} onFermer={() => setARenvoyer(null)} />}
    </div>
  );
}
