import { projetsApi } from "@/api/projets.api";
import { sousActivitesApi } from "@/api/sousActivites";
import { messageErreur } from "@/lib/erreurs";
import {
  ONGLETS_SA,
  STATUTS_SA,
  ilYA,
  jourMois,
  libelleMois,
  montantSA,
  moisCourant,
  moisDisponibles,
  joursDepuis,
} from "@/lib/sousActivite";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export default function ActivitesList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [onglet, setOnglet] = useState("A_VALIDER");
  const [recherche, setRecherche] = useState("");
  const [projetId, setProjetId] = useState("");
  const [mois, setMois] = useState(moisCourant());

  const { data: projets = [] } = useQuery({
    queryKey: ["projets"],
    queryFn: projetsApi.getAll,
  });

  const params = {
    onglet,
    q: recherche.trim() || undefined,
    projetId: projetId || undefined,
    mois: mois || undefined,
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["sous-activites", params],
    queryFn: () => sousActivitesApi.liste(params),
  });
  const compteurs = data?.compteurs ?? {};
  const lignes = data?.lignes ?? [];

  const { mutate: valider, isPending } = useMutation({
    mutationFn: (id) => sousActivitesApi.validerRp(id),
    onSuccess: () => {
      toast.success("Sous-activité transmise à la RAF");
      queryClient.invalidateQueries({ queryKey: ["sous-activites"] });
    },
    onError: (err) => toast.error(messageErreur(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Espace RP › Activités</p>
        <h1 className="text-2xl font-bold text-gray-900">Sous-activités</h1>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        {/* Onglets */}
        <div className="flex gap-6 overflow-x-auto border-b border-gray-200 px-6">
          {ONGLETS_SA.map((o) => {
            const actif = onglet === o.cle;
            return (
              <button
                key={o.cle}
                type="button"
                onClick={() => setOnglet(o.cle)}
                className={`-mb-px flex items-center gap-2 border-b-2 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                  actif ? "border-primary text-primary" : "border-transparent text-gray-600 hover:text-gray-900"
                }`}
              >
                {o.label}
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                  {compteurs[o.compteur] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filtres */}
        <div className="grid gap-4 px-6 py-4 md:grid-cols-3">
          <label className="block text-sm text-gray-600">
            Recherche
            <input
              type="search"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Réf., sous-activité, agent…"
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block text-sm text-gray-600">
            Projet
            <select
              value={projetId}
              onChange={(e) => setProjetId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none"
            >
              <option value="">Tous les projets</option>
              {projets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.titre}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-gray-600">
            Mois
            <select
              value={mois}
              onChange={(e) => setMois(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none"
            >
              <option value="">Tous les mois</option>
              {moisDisponibles().map((m) => (
                <option key={m} value={m}>
                  {libelleMois(m)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Tableau */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <p className="px-6 py-10 text-center text-sm text-gray-500">Chargement…</p>
          ) : isError ? (
            <p className="px-6 py-10 text-center text-sm text-red-600">Erreur lors du chargement.</p>
          ) : lignes.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-gray-500">Aucune sous-activité</p>
          ) : (
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="px-4 py-3 font-medium">Réf.</th>
                  <th className="px-4 py-3 font-medium">Sous-activité</th>
                  <th className="px-4 py-3 font-medium">Programmée par</th>
                  <th className="px-4 py-3 font-medium">Projet · imputation</th>
                  <th className="px-4 py-3 font-medium">Localité · dates</th>
                  <th className="px-4 py-3 text-right font-medium">Montant</th>
                  <th className="px-4 py-3 font-medium">Soumise</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {lignes.map((l) => {
                  const statut = STATUTS_SA[l.statutValidation] ?? { label: l.statutValidation, classe: "bg-gray-100 text-gray-600" };
                  const enRetard = l.statutValidation === "SOUMISE" && joursDepuis(l.soumiseLe) > 3;
                  return (
                    <tr key={l.id} className="align-top">
                      <td className="px-4 py-4 text-gray-500">{l.code ?? "·"}</td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => navigate(`/activites/${l.id}`)}
                          className="text-left font-semibold text-primary hover:underline"
                        >
                          {l.titre}
                        </button>
                        <p className="mt-1 text-xs text-gray-500">Activité : {l.activiteTitre ?? "·"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-gray-900">{l.responsableNom ?? "·"}</p>
                        <p className="text-xs text-gray-500">{l.responsableRole ?? "·"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-gray-900">{l.projetTitre ?? "·"}</p>
                        <p className="text-xs text-gray-500">{l.bailleur ?? "·"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-gray-900">{l.lieu ?? "·"}</p>
                        <p className="text-xs text-gray-500">
                          {jourMois(l.datePrevuDebut)} → {jourMois(l.datePrevuFin)}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-gray-900">{montantSA(l.montant)}</td>
                      <td className={`px-4 py-4 ${enRetard ? "font-semibold text-red-600" : "text-gray-500"}`}>
                        {ilYA(l.soumiseLe)}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statut.classe}`}>
                          {statut.label}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {l.statutValidation === "SOUMISE" && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => valider(l.id)}
                              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                            >
                              Valider
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/activites/${l.id}`)}
                              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                            >
                              Renvoyer
                            </button>
                          </div>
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
    </div>
  );
}
