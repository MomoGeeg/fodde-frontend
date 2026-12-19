import { telechargerFichier, useDocuments } from "@/api/documents.api";
import api from "@/api/axios";
import { espaceDe } from "@/lib/navigation";
import { dateCourte } from "@/lib/format";
import useAuthStore from "@/stores/auth.store";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

/** Format affiché dans le badge (PDF, DOCX…), d'après le type du fichier. */
function formatFichier(type) {
  if (!type) return "·";
  if (type.includes("pdf")) return "PDF";
  if (type.includes("word") || type.includes("docx") || type.includes("msword")) return "DOCX";
  if (type.includes("sheet") || type.includes("excel") || type.includes("xlsx")) return "XLSX";
  if (type.includes("zip")) return "ZIP";
  if (type.includes("image")) return "IMG";
  return type.split("/").pop().toUpperCase();
}

const tailleFichier = (octets) => {
  if (octets == null) return "·";
  if (octets >= 1024 * 1024) return `${(octets / (1024 * 1024)).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
  return `${Math.round(octets / 1024)} Ko`;
};

const BADGE = "flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white";

// Couleur du badge selon le format, comme sur la maquette.
const couleurFormat = (f) =>
  ({ PDF: "bg-[#b03a2e]", DOCX: "bg-[#2c5aa0]", XLSX: "bg-[#4a7c2f]", ZIP: "bg-[#5b6678]" })[f] ?? "bg-[#5b6678]";

export default function DocumentsPage() {
  const roles = useAuthStore((s) => s.user?.roles);
  const { data: documents = [], isLoading, isError } = useDocuments();
  const { data: projets = [] } = useQuery({
    queryKey: ["projets"],
    queryFn: () => api.get("/api/projets").then((r) => r.data),
  });
  const [recherche, setRecherche] = useState("");
  const [projet, setProjet] = useState("");
  const [bailleur, setBailleur] = useState("");
  const [categorie, setCategorie] = useState("");
  const [ouverture, setOuverture] = useState(null);

  const categories = useMemo(
    () => [...new Set(documents.map((d) => d.categorie).filter(Boolean))].sort(),
    [documents],
  );
  const bailleurs = useMemo(
    () => [...new Set(documents.map((d) => d.bailleurNom).filter(Boolean))].sort(),
    [documents],
  );
  const nomProjet = (id) => projets.find((p) => p.id === id)?.titre ?? "·";

  const lignes = documents
    .filter((d) => !categorie || d.categorie === categorie)
    .filter((d) => !bailleur || d.bailleurNom === bailleur)
    .filter((d) => !projet || d.projetId === projet)
    .filter((d) => !recherche.trim() || d.titre?.toLowerCase().includes(recherche.trim().toLowerCase()));

  const ouvrir = async (doc, forcer) => {
    // L'onglet s'ouvre pendant le clic, sinon le navigateur le bloque.
    const fenetre = forcer ? null : window.open("", "_blank");
    setOuverture(`${doc.id}-${forcer ? "dl" : "ouv"}`);
    try {
      await telechargerFichier(
        doc.id,
        { id: doc.versionActuelleId, version: doc.versionActuelle },
        doc.titre,
        fenetre,
        { forcerTelechargement: forcer },
      );
    } catch {
      fenetre?.close();
      toast.error("Le document n'a pas pu être ouvert.");
    } finally {
      setOuverture(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">{espaceDe(roles)} › Documents</p>
          <h1 className="text-2xl font-bold text-gray-900">Documents</h1>
        </div>
        <Link to="/documents/nouveau" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
          + Ajouter un document
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <label className="block text-sm text-gray-600 md:col-span-2">
          Rechercher
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Nom du document…"
            className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none"
          />
        </label>
        <label className="block text-sm text-gray-600">
          Projet
          <select value={projet} onChange={(e) => setProjet(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none">
            <option value="">Tous</option>
            {projets.map((p) => (
              <option key={p.id} value={p.id}>{p.titre}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-gray-600">
          Bailleur
          <select value={bailleur} onChange={(e) => setBailleur(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none">
            <option value="">Tous</option>
            {bailleurs.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {["", ...categories].map((c) => (
          <button
            key={c || "toutes"}
            type="button"
            onClick={() => setCategorie(c)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
              categorie === c ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {c || "Toutes"}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        {isLoading ? (
          <p className="px-6 py-10 text-center text-sm text-gray-500">Chargement…</p>
        ) : isError ? (
          <p className="px-6 py-10 text-center text-sm text-red-600">Erreur lors du chargement.</p>
        ) : lignes.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-gray-500">Aucun document</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-500">
                <th className="px-4 py-3 font-medium">Document</th>
                <th className="px-4 py-3 font-medium">Catégorie</th>
                <th className="px-4 py-3 font-medium">Projet</th>
                <th className="px-4 py-3 font-medium">Bailleur</th>
                <th className="px-4 py-3 font-medium">Ajouté par</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {lignes.map((d) => (
                <tr key={d.id} className="align-middle">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className={`${BADGE} ${couleurFormat(formatFichier(d.typeFichier))}`}>{formatFichier(d.typeFichier)}</span>
                      <div>
                        <p className="font-semibold text-gray-900">{d.titre}</p>
                        <p className="text-xs text-gray-500">{tailleFichier(d.taille)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {d.categorie ? (
                      <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">{d.categorie}</span>
                    ) : (
                      "·"
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{nomProjet(d.projetId)}</td>
                  <td className="px-4 py-3 text-gray-700">{d.bailleurNom ?? "·"}</td>
                  <td className="px-4 py-3 text-gray-700">{d.createdByNom ?? "·"}</td>
                  <td className="px-4 py-3 text-gray-700">{dateCourte(d.createdAt)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={!d.fichierDisponible || ouverture !== null}
                      onClick={() => ouvrir(d, false)}
                      className="font-semibold text-primary hover:underline disabled:opacity-40"
                    >
                      Ouvrir
                    </button>
                    <button
                      type="button"
                      disabled={!d.fichierDisponible || ouverture !== null}
                      onClick={() => ouvrir(d, true)}
                      className="ml-4 font-semibold text-primary hover:underline disabled:opacity-40"
                    >
                      Télécharger
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {!isLoading && !isError && lignes.length > 0 && (
        <p className="text-sm text-gray-500">{lignes.length} document(s)</p>
      )}
    </div>
  );
}
