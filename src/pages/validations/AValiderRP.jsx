import { useAcquisitions } from "@/api/acquisitions";
import api from "@/api/axios";
import { sousActivitesApi } from "@/api/sousActivites";
import { ilYA, joursDepuis, montantSA } from "@/lib/sousActivite";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

// Source pas encore branchée : rapports d'activité à valider par le RP (onglet vide en attendant son circuit).
const RAPPORTS_ACTIVITE = [];

const ONGLETS = [
  { cle: "TOUTES", label: "Toutes" },
  { cle: "SOUS_ACTIVITES", label: "Sous-activités" },
  { cle: "APPELS_DE_FONDS", label: "Appels de fonds" },
  { cle: "RAPPORTS_ACTIVITE", label: "Rapports d'activité" },
];

/**
 * Tout ce que le RP doit valider, au même endroit : sous-activités soumises et
 * acquisitions en attente de sa validation.
 */
export default function AValiderRP() {
  const navigate = useNavigate();
  const [onglet, setOnglet] = useState("TOUTES");
  const [recherche, setRecherche] = useState("");
  const [projet, setProjet] = useState("");

  const sousActivites = useQuery({
    queryKey: ["sous-activites", { onglet: "A_VALIDER" }],
    queryFn: () => sousActivitesApi.liste({ onglet: "A_VALIDER" }),
  });
  const acquisitions = useAcquisitions();
  const moteur = useQuery({
    queryKey: ["circuits", "a-valider", "detail"],
    queryFn: () => api.get("/api/circuits/a-valider/detail").then((r) => (Array.isArray(r.data) ? r.data : [])),
  });
  const lignesAF = (moteur.data ?? [])
    .filter((d) => d.type === "APPEL_DE_FONDS" && d.branche)
    .map((d) => ({
      cle: `af-${d.demandeId}`,
      type: "Appel de fonds",
      ref: d.detail?.ref ?? "·",
      intitule: d.detail?.objet ?? "Appel de fonds",
      projetCode: d.detail?.projet,
      projetDetail: null,
      demandeur: d.detail?.demandeur,
      demandeurRole: null,
      montant: d.detail?.montant,
      date: d.detail?.recue,
      lien: `/comptabilite/appels/${d.demandeId}`,
    }));

  const lignesSA = (sousActivites.data?.lignes ?? []).map((l) => ({
    cle: `sa-${l.id}`,
    type: "Sous-activité",
    ref: l.code ?? "·",
    intitule: l.titre,
    projetCode: l.projetCode,
    projetDetail: l.bailleur,
    demandeur: l.responsableNom,
    demandeurRole: l.responsableRole,
    montant: l.montant,
    date: l.soumiseLe,
    lien: `/activites/${l.id}`,
  }));

  const lignesAcq = (acquisitions.data ?? [])
    .filter((a) => a.statut === "EN_ATTENTE" && !a.valideRp)
    .map((a) => ({
      cle: `acq-${a.id}`,
      type: "Acquisition",
      ref: a.codeActif ?? "·",
      intitule: a.designation,
      projetCode: a.projetCode,
      projetDetail: a.perimetreNom,
      demandeur: a.soumisPar,
      demandeurRole: null,
      montant: a.valeur,
      date: a.createdAt,
      lien: `/acquisitions/${a.id}`,
    }));

  const toutes = [...lignesSA, ...lignesAcq, ...lignesAF].sort((x, y) => (x.date ?? "").localeCompare(y.date ?? ""));
  const projets = [...new Set(toutes.map((l) => l.projetCode).filter(Boolean))].sort();

  const lignes = toutes
    .filter((l) => onglet === "TOUTES" || l.type === { SOUS_ACTIVITES: "Sous-activité", APPELS_DE_FONDS: "Appel de fonds" }[onglet])
    .filter((l) => !projet || l.projetCode === projet)
    .filter((l) => {
      const q = recherche.trim().toLowerCase();
      return !q || [l.ref, l.intitule, l.demandeur, l.projetCode].some((v) => v?.toLowerCase().includes(q));
    });

  const chargement = sousActivites.isLoading || acquisitions.isLoading || moteur.isLoading;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Espace RP › Demandes</p>
        <h1 className="text-2xl font-bold text-gray-900">À valider</h1>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex gap-6 overflow-x-auto border-b border-gray-200 px-6">
          {ONGLETS.map((o) => {
            const actif = onglet === o.cle;
            const nombre = { TOUTES: toutes.length, SOUS_ACTIVITES: lignesSA.length, APPELS_DE_FONDS: lignesAF.length, RAPPORTS_ACTIVITE: RAPPORTS_ACTIVITE.length }[o.cle];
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
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{nombre}</span>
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
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto">
          {chargement ? (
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
                        <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                          {l.type}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-gray-500">{l.ref}</td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => navigate(l.lien)}
                          className="text-left font-semibold text-primary hover:underline"
                        >
                          {l.intitule}
                        </button>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-gray-900">{l.projetCode ?? "·"}</p>
                        <p className="text-xs text-gray-500">{l.projetDetail ?? "·"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-gray-900">{l.demandeur ?? "·"}</p>
                        <p className="text-xs text-gray-500">{l.demandeurRole ?? ""}</p>
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-gray-900">{montantSA(l.montant)}</td>
                      <td className={`px-4 py-4 ${enRetard ? "font-semibold text-red-600" : "text-gray-500"}`}>
                        {l.date ? ilYA(l.date) : "·"}
                      </td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => navigate(l.lien)}
                          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                        >
                          Examiner
                        </button>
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
