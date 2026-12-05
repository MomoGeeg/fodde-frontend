import { STATUTS_RAPPORT, rapportsBailleursApi, telechargerRapport } from "@/api/rapportsBailleurs";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

const ONGLETS = [
  { cle: "A_PRODUIRE", label: "À produire" },
  { cle: "DEPOSE", label: "Déposé" },
  { cle: "TRANSMIS", label: "Transmis" },
  { cle: "TOUS", label: "Tous" },
];

const jourMois = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : "·");
const dateLongue = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "·");

/** Échéance : « dans 12 j » en rouge quand elle est dans les 15 jours, « en retard » si dépassée. */
function echeanceTexte(iso, statut) {
  if (!iso) return { texte: "·", rouge: false };
  if (statut !== "A_PRODUIRE") return { texte: dateLongue(iso), rouge: false };
  const jours = Math.ceil((new Date(iso) - new Date(new Date().toDateString())) / 86400000);
  if (jours < 0) return { texte: `${dateLongue(iso)} · en retard`, rouge: true };
  if (jours <= 15) return { texte: `${dateLongue(iso)} · dans ${jours} j`, rouge: true };
  return { texte: dateLongue(iso), rouge: false };
}

export default function RapportsBailleurs() {
  const navigate = useNavigate();
  const annee = String(new Date().getFullYear());
  const [bailleur, setBailleur] = useState("");
  const [anneeChoisie, setAnneeChoisie] = useState(annee);
  const [onglet, setOnglet] = useState("A_PRODUIRE");
  const [ouverture, setOuverture] = useState(null);

  const ouvrir = async (rapport, forcer) => {
    // L'onglet s'ouvre pendant le clic, sinon le navigateur le bloque.
    const fenetre = forcer ? null : window.open("", "_blank");
    setOuverture(rapport.id);
    try {
      await telechargerRapport(rapport, fenetre, { forcerTelechargement: forcer });
    } catch {
      fenetre?.close();
      toast.error("Le rapport n'a pas pu être ouvert.");
    } finally {
      setOuverture(null);
    }
  };

  const { data: tous = [], isLoading } = useQuery({
    queryKey: ["rapports-bailleurs", "liste", anneeChoisie],
    queryFn: () => rapportsBailleursApi.liste({ annee: anneeChoisie }),
  });

  const bailleurs = [...new Map(tous.filter((r) => r.bailleurId).map((r) => [r.bailleurId, r.bailleurNom])).entries()];
  const compte = (cle) => (cle === "TOUS" ? tous.length : tous.filter((r) => r.statut === cle).length);
  const lignes = tous
    .filter((r) => onglet === "TOUS" || r.statut === onglet)
    .filter((r) => !bailleur || r.bailleurId === bailleur);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Espace RP › Rapports aux bailleurs</p>
          <h1 className="text-2xl font-bold text-gray-900">Rapports aux bailleurs</h1>
        </div>
        <Link to="/rapports-bailleurs/deposer" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
          + Déposer un rapport
        </Link>
      </div>

      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <label className="block w-44 text-sm text-gray-600">
          Bailleur
          <select value={bailleur} onChange={(e) => setBailleur(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900">
            <option value="">Tous</option>
            {bailleurs.map(([id, nom]) => (
              <option key={id} value={id}>{nom}</option>
            ))}
          </select>
        </label>
        <label className="block w-28 text-sm text-gray-600">
          Année
          <select value={anneeChoisie} onChange={(e) => setAnneeChoisie(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900">
            {[Number(annee) - 1, Number(annee), Number(annee) + 1].map((a) => (
              <option key={a} value={String(a)}>{a}</option>
            ))}
          </select>
        </label>
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          {ONGLETS.map((o) => (
            <button
              key={o.cle}
              type="button"
              onClick={() => setOnglet(o.cle)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${onglet === o.cle ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
            >
              {o.label}
              {` (${compte(o.cle)})`}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        {isLoading ? (
          <p className="px-6 py-10 text-center text-sm text-gray-500">Chargement…</p>
        ) : lignes.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-gray-500">Aucun rapport</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-500">
                <th className="px-4 py-3 font-medium">Rapport</th>
                <th className="px-4 py-3 font-medium">Bailleur</th>
                <th className="px-4 py-3 font-medium">Projet(s)</th>
                <th className="px-4 py-3 font-medium">Période couverte</th>
                <th className="px-4 py-3 font-medium">Échéance</th>
                <th className="px-4 py-3 font-medium">Fichier</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {lignes.map((r) => {
                const statut = STATUTS_RAPPORT[r.statut] ?? { label: r.statut, classe: "bg-gray-100 text-gray-600" };
                const ech = echeanceTexte(r.echeance, r.statut);
                return (
                  <tr key={r.id} className="align-top">
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => navigate(`/rapports-bailleurs/deposer?rapport=${r.id}`)}
                        className="text-left font-semibold text-primary hover:underline"
                      >
                        {r.libelle}
                      </button>
                      <p className="text-xs text-gray-500">{r.typeRapport ? (r.typeRapport === "NARRATIF" ? "Narratif" : r.typeRapport === "FINANCIER" ? "Financier" : "Narratif + financier") : "·"}</p>
                    </td>
                    <td className="px-4 py-4 text-gray-900">{r.bailleurNom ?? "·"}</td>
                    <td className="px-4 py-4 text-gray-600">{r.projets?.map((p) => p.titre).join(", ") || "·"}</td>
                    <td className="px-4 py-4 text-gray-900">
                      {r.periodeDebut && r.periodeFin ? `${jourMois(r.periodeDebut)} → ${dateLongue(r.periodeFin)}` : "·"}
                    </td>
                    <td className={`px-4 py-4 ${ech.rouge ? "font-semibold text-red-600" : "text-gray-600"}`}>{ech.texte}</td>
                    <td className="px-4 py-4 text-gray-600">{r.fichierNom ?? "·"}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statut.classe}`}>{statut.label}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right">
                      {r.fichierDisponible ? (
                        <>
                          <button
                            type="button"
                            disabled={ouverture !== null}
                            onClick={() => ouvrir(r, false)}
                            className="font-semibold text-primary hover:underline disabled:opacity-40"
                          >
                            Ouvrir
                          </button>
                          <button
                            type="button"
                            disabled={ouverture !== null}
                            onClick={() => ouvrir(r, true)}
                            className="ml-4 font-semibold text-primary hover:underline disabled:opacity-40"
                          >
                            Télécharger
                          </button>
                        </>
                      ) : (
                        <span className="text-gray-400">·</span>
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
  );
}
