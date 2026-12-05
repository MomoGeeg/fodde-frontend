import api from "@/api/axios";
import { FORMATS_ACCEPTES, deposerFichier, messageErreur, useCreerDocument, useDocuments, verifierFichier } from "@/api/documents.api";
import { useQuery } from "@tanstack/react-query";
import { Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

// Espaces de la section Accès : chacun correspond à un rôle qui peut lire le document.
const ESPACES = [
  { role: "ROLE_RESPONSABLE_PROGRAMMES", libelle: "RP" },
  { role: "ROLE_SE", libelle: "Direction exécutive" },
  { role: "ROLE_RAF", libelle: "RAF" },
  { role: "ROLE_COMPTABLE", libelle: "Comptabilité" },
  { role: "ROLE_RESPONSABLE_SE", libelle: "Suivi-évaluation" },
  { role: "ROLE_RESPONSABLE_LOGISTIQUE", libelle: "Logistique" },
];

const CHAMP = "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none";
const ETIQUETTE = "block text-sm text-gray-700";

const tailleFichier = (octets) =>
  octets >= 1024 * 1024 ? `${(octets / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo` : `${Math.round(octets / 1024)} Ko`;

export default function DocumentFormPage() {
  const navigate = useNavigate();
  const creer = useCreerDocument();
  const { data: documents = [] } = useDocuments();
  const { data: projets = [] } = useQuery({
    queryKey: ["projets"],
    queryFn: () => api.get("/api/projets").then((r) => r.data),
  });
  const { data: bailleurs = [] } = useQuery({
    queryKey: ["bailleurs"],
    queryFn: () => api.get("/api/bailleurs").then((r) => r.data),
  });
  const entree = useRef(null);
  const [fichier, setFichier] = useState(null);
  const [form, setForm] = useState({ titre: "", categorie: "", projetId: "", bailleurId: "", description: "", dateExpiration: "" });
  const [acces, setAcces] = useState(() => new Set());
  const [envoi, setEnvoi] = useState(false);

  const categoriesUtilisees = [...new Set(documents.map((d) => d.categorie).filter(Boolean))].sort();
  const maj = (cle) => (e) => setForm((f) => ({ ...f, [cle]: e.target.value }));

  const choisirFichier = (f) => {
    if (!f) return;
    const erreur = verifierFichier(f);
    if (erreur) return toast.error(erreur);
    setFichier(f);
    if (!form.titre.trim()) setForm((x) => ({ ...x, titre: f.name.replace(/\.[^.]+$/, "") }));
  };

  const basculerAcces = (role) =>
    setAcces((s) => {
      const n = new Set(s);
      if (n.has(role)) n.delete(role);
      else n.add(role);
      return n;
    });

  const enregistrer = async () => {
    if (!fichier) return toast.error("Ajoutez le fichier du document.");
    if (!form.titre.trim()) return toast.error("Indiquez le nom du document.");
    if (!form.categorie.trim()) return toast.error("Indiquez la catégorie du document.");
    setEnvoi(true);
    try {
      const doc = await creer.mutateAsync({
        titre: form.titre.trim(),
        description: form.description.trim() || null,
        typeDocument: "AUTRE",
        categorie: form.categorie.trim(),
        projetId: form.projetId || null,
        bailleurId: form.bailleurId || null,
        dateExpiration: form.dateExpiration || null,
        rolesLecture: acces.size ? [...acces] : null,
      });
      await deposerFichier(doc.id, fichier);
      toast.success("Document ajouté");
      navigate("/documents");
    } catch (err) {
      toast.error(await messageErreur(err, "Le document n'a pas pu être ajouté."));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">
            <Link to="/documents" className="text-primary hover:underline">Documents</Link> › Ajouter un document
          </p>
          <h1 className="text-2xl font-bold text-gray-900">Ajouter un document</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => navigate("/documents")} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
            Annuler
          </button>
          <button type="button" disabled={envoi} onClick={enregistrer} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            Enregistrer
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <button
            type="button"
            onClick={() => entree.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              choisirFichier(e.dataTransfer.files?.[0]);
            }}
            className="flex w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center hover:bg-gray-100"
          >
            <Upload className="mb-2 text-gray-500" size={28} />
            <span className="text-sm font-semibold text-gray-800">
              Glisser le fichier ici ou <span className="text-primary">parcourir</span>
            </span>
            <span className="mt-1 text-xs text-gray-500">PDF, Word, Excel, images, ZIP · 25 Mo maximum</span>
          </button>
          <input ref={entree} type="file" accept={FORMATS_ACCEPTES} className="hidden" onChange={(e) => choisirFichier(e.target.files?.[0])} />

          {fichier && (
            <div className="flex items-center gap-3 rounded-lg border border-gray-200 px-4 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#b03a2e] text-[10px] font-bold text-white">
                {fichier.name.split(".").pop().toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900">
                  {fichier.name} <span className="font-normal text-gray-500">· {tailleFichier(fichier.size)}</span>
                </p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-gray-200">
                  <div className="h-1.5 w-full rounded-full bg-primary" />
                </div>
              </div>
              <button type="button" onClick={() => setFichier(null)} aria-label="Retirer le fichier" className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-red-600 hover:bg-red-50">
                <X size={16} />
              </button>
            </div>
          )}

          <label className={ETIQUETTE}>
            Nom du document *
            <input value={form.titre} onChange={maj("titre")} className={CHAMP} />
          </label>

          <div>
            <label className={ETIQUETTE}>
              Catégorie * (libre)
              <input value={form.categorie} onChange={maj("categorie")} className={CHAMP} />
            </label>
            {categoriesUtilisees.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-600">
                <span>Déjà utilisées :</span>
                {categoriesUtilisees.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, categorie: c }))}
                    className={`rounded-full border px-2.5 py-1 ${form.categorie === c ? "border-primary bg-green-50 text-primary" : "border-gray-200 bg-white hover:bg-gray-50"}`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={ETIQUETTE}>
              Projet (optionnel)
              <select value={form.projetId} onChange={maj("projetId")} className={CHAMP}>
                <option value="">Aucun</option>
                {projets.map((p) => (
                  <option key={p.id} value={p.id}>{p.titre}</option>
                ))}
              </select>
            </label>
            <label className={ETIQUETTE}>
              Bailleur (optionnel)
              <select value={form.bailleurId} onChange={maj("bailleurId")} className={CHAMP}>
                <option value="">Aucun</option>
                {bailleurs.map((b) => (
                  <option key={b.id} value={b.id}>{b.nom}</option>
                ))}
              </select>
            </label>
          </div>

          <label className={ETIQUETTE}>
            Description
            <textarea value={form.description} onChange={maj("description")} rows={3} placeholder="Contenu, version, remarques…" className={CHAMP} />
          </label>
        </div>

        <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Accès</h2>
            <p className="mt-1 text-sm text-gray-500">Espaces qui peuvent voir ce document :</p>
            <ul className="mt-3 space-y-3">
              {ESPACES.map((e) => (
                <li key={e.role}>
                  <label className="flex items-center gap-3 text-sm text-gray-800">
                    <input type="checkbox" checked={acces.has(e.role)} onChange={() => basculerAcces(e.role)} className="h-4 w-4 accent-[#4a7c2f]" />
                    {e.libelle}
                  </label>
                </li>
              ))}
            </ul>
          </div>
          <label className={ETIQUETTE}>
            Date d'expiration (optionnel)
            <input type="date" value={form.dateExpiration} onChange={maj("dateExpiration")} className={CHAMP} />
          </label>
        </div>
      </div>
    </div>
  );
}
