import api from "@/api/axios";
import { STATUTS_ACQUISITION } from "@/api/acquisitions";
import { useMissions } from "@/api/missions";
import { dateCourte, montant } from "@/lib/format";
import { espaceDe } from "@/lib/navigation";
import useAuthStore from "@/stores/auth.store";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

// Chips de la maquette. « Rapport attendu » n'a pas encore de source dans le système : compteur à 0.
const CHIPS = [
  { cle: "TOUS", label: "Tous" },
  { cle: "A_VALIDER", label: "À valider" },
  { cle: "VALIDE", label: "Validé" },
  { cle: "EN_COURS", label: "En cours" },
  { cle: "RAPPORT_ATTENDU", label: "Rapport attendu" },
];

const EN_VALIDATION = ["SOUMISE", "APPROUVEE_N1", "ORGANISEE", "EN_VALIDATION_SE"];
const VALIDEE = ["VALIDEE", "PRETE", "VALIDEE_RAF"];

/** Statut affiché : « En cours » quand la mission validée est en train de se dérouler. */
function etatMission(m) {
  if (EN_VALIDATION.includes(m.statut)) return "A_VALIDER";
  if (VALIDEE.includes(m.statut)) {
    const aujourdhui = new Date().toISOString().slice(0, 10);
    return m.dateDebut <= aujourdhui && aujourdhui <= m.dateFin ? "EN_COURS" : "VALIDE";
  }
  return null; // rejetée ou annulée : hors des chips
}

const LIBELLE_ETAT = {
  A_VALIDER: { label: "À valider", classe: "bg-orange-50 text-orange-700" },
  VALIDE: { label: "Validé", classe: "bg-gray-100 text-gray-700" },
  EN_COURS: { label: "En cours", classe: "bg-green-50 text-green-700" },
  RAPPORT_ATTENDU: { label: "Rapport attendu", classe: "bg-red-50 text-red-700" },
};

const Pastille = ({ etat }) => {
  const s = LIBELLE_ETAT[etat] ?? { label: "·", classe: "bg-gray-100 text-gray-600" };
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${s.classe}`}>{s.label}</span>;
};

const jourMois = (iso) => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "·");

export default function MesDemandes() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  // Chaque onglet a son adresse (?onglet=acquisitions), comme sur la page Programmes et projets.
  const [params, setParams] = useSearchParams();
  const onglet = params.get("onglet") === "acquisitions" ? "ACQUISITIONS" : "MISSIONS";
  const setOnglet = (o) => setParams(o === "ACQUISITIONS" ? { onglet: "acquisitions" } : {});
  const [chip, setChip] = useState("TOUS");
  const [recherche, setRecherche] = useState("");
  const [projet, setProjet] = useState("");

  const missionsRq = useMissions();
  const acquisitionsRq = useQuery({
    queryKey: ["acquisitions", "mes-demandes"],
    queryFn: async () => (await api.get("/api/acquisitions/mes-acquisitions")).data ?? [],
    enabled: !!user,
  });

  const missions = useMemo(
    () => (missionsRq.data ?? []).filter((m) => m.demandeurId === user?.id).map((m) => ({ ...m, etat: etatMission(m) })),
    [missionsRq.data, user?.id],
  );
  const acquisitions = acquisitionsRq.data ?? [];

  const compte = (cle) => (cle === "TOUS" ? missions.length : missions.filter((m) => m.etat === cle).length);
  const projets = [...new Set([...missions, ...acquisitions].map((x) => x.projetCode).filter(Boolean))].sort();

  const q = recherche.trim().toLowerCase();
  const contient = (...v) => v.some((x) => x?.toLowerCase().includes(q));

  const lignesMissions = missions
    .filter((m) => (chip === "TOUS" ? m.etat !== null : m.etat === chip))
    .filter((m) => !projet || m.projetCode === projet)
    .filter((m) => !q || contient(m.motif, m.destination, m.projetCode, ...(m.participants ?? []).map((p) => p.nom)));

  const lignesAcquisitions = acquisitions
    .filter((a) => !projet || a.projetCode === projet)
    .filter((a) => !q || contient(a.designation, a.projetCode));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">{espaceDe(user?.roles)} › Mes demandes</p>
          <h1 className="text-2xl font-bold text-gray-900">Mes demandes</h1>
        </div>
        {onglet === "MISSIONS" ? (
          <Link
            to="/missions/nouvelle"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          + Nouvel ordre de mission
        </Link>
        ) : (
          <Link
            to="/acquisitions/nouvelle"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            {"Demande d'achat"}
          </Link>
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex gap-6 border-b border-gray-200 px-6">
          {[
            { cle: "MISSIONS", label: "Missions" },
            { cle: "ACQUISITIONS", label: "Acquisitions" },
          ].map((o) => (
            <button
              key={o.cle}
              type="button"
              onClick={() => setOnglet(o.cle)}
              className={`-mb-px border-b-2 py-3 text-sm font-medium ${
                onglet === o.cle ? "border-primary text-primary" : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-4 px-6 py-4">
          {onglet === "MISSIONS" && (
            <div className="flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1">
              {CHIPS.map((c) => (
                <button
                  key={c.cle}
                  type="button"
                  onClick={() => setChip(c.cle)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                    chip === c.cle ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {c.label}
                  {c.cle !== "TOUS" && ` (${compte(c.cle)})`}
                </button>
              ))}
            </div>
          )}
          <label className="block flex-1 text-sm text-gray-600">
            Rechercher
            <input
              type="search"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Objet, missionnaire, destination…"
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block w-56 text-sm text-gray-600">
            Projet
            <select
              value={projet}
              onChange={(e) => setProjet(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none"
            >
              <option value="">Tous</option>
              {projets.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto px-2 pb-4">
          {onglet === "MISSIONS" ? (
            missionsRq.isLoading ? (
              <p className="px-4 py-8 text-center text-sm text-gray-500">Chargement…</p>
            ) : lignesMissions.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-gray-500">Aucune demande</p>
            ) : (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-left text-gray-500">
                    <th className="px-4 py-3 font-medium">N°</th>
                    <th className="px-4 py-3 font-medium">Objet</th>
                    <th className="px-4 py-3 font-medium">Missionnaire(s)</th>
                    <th className="px-4 py-3 font-medium">Destination</th>
                    <th className="px-4 py-3 font-medium">Dates</th>
                    <th className="px-4 py-3 font-medium">Transport</th>
                    <th className="px-4 py-3 text-right font-medium">Coût</th>
                    <th className="px-4 py-3 font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {lignesMissions.map((m) => (
                    <tr key={m.id} className="align-top">
                      <td className="px-4 py-4 text-gray-500">·</td>
                      <td className="px-4 py-4">
                        <button type="button" onClick={() => navigate(`/missions/${m.id}`)} className="text-left font-semibold text-primary hover:underline">
                          {m.motif}
                        </button>
                        <p className="text-xs text-gray-500">{m.projetCode ?? "·"}</p>
                      </td>
                      <td className="px-4 py-4 text-gray-900">
                        {(m.participants ?? []).map((p) => p.nom).join(", ") || "·"}
                      </td>
                      <td className="px-4 py-4 text-gray-900">{m.destination}</td>
                      <td className="px-4 py-4 text-gray-600">
                        {jourMois(m.dateDebut)} → {jourMois(m.dateFin)}
                      </td>
                      <td className="px-4 py-4 text-gray-600">{m.vehiculeLibelle ?? "·"}</td>
                      <td className="px-4 py-4 text-right font-semibold text-gray-900">
                        {Number(m.budgetEstime) > 0 ? montant(m.budgetEstime) : "·"}
                      </td>
                      <td className="px-4 py-4">
                        <Pastille etat={m.etat} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : acquisitionsRq.isLoading ? (
            <p className="px-4 py-8 text-center text-sm text-gray-500">Chargement…</p>
          ) : lignesAcquisitions.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-gray-500">Aucune demande</p>
          ) : (
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="px-4 py-3 font-medium">Objet</th>
                  <th className="px-4 py-3 font-medium">Projet</th>
                  <th className="px-4 py-3 text-right font-medium">Montant</th>
                  <th className="px-4 py-3 font-medium">Demandée le</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {lignesAcquisitions.map((a) => {
                  const s = STATUTS_ACQUISITION[a.statut] ?? { label: a.statut };
                  return (
                    <tr key={a.id}>
                      <td className="px-4 py-4">
                        <button type="button" onClick={() => navigate(`/acquisitions/${a.id}`)} className="text-left font-semibold text-primary hover:underline">
                          {a.designation}
                        </button>
                      </td>
                      <td className="px-4 py-4 text-gray-900">{a.projetCode ?? "·"}</td>
                      <td className="px-4 py-4 text-right font-semibold text-gray-900">{montant(a.valeur)}</td>
                      <td className="px-4 py-4 text-gray-600">{dateCourte(a.createdAt)}</td>
                      <td className="px-4 py-4 text-gray-700">{s.label}</td>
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
