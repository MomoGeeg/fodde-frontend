import api from "@/api/axios";
import { rapportsBailleursApi, TYPES_RAPPORT } from "@/api/rapportsBailleurs";
import { useFinancements, nomCourt } from "@/api/bailleurs";
import { messageErreur } from "@/lib/erreurs";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

const CHAMP = "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary focus:outline-none";
const ETIQUETTE = "block text-sm text-gray-700";
const FORMATS = ".doc,.docx,.pdf,.xls,.xlsx";

const tailleFichier = (o) => (o >= 1024 * 1024 ? `${(o / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo` : `${Math.round(o / 1024)} Ko`);

/** Sélection de plusieurs projets : le champ affiche les noms choisis, la liste s'ouvre dessous. */
function ProjetsMultiples({ projets, valeur, onChange }) {
  const [ouvert, setOuvert] = useState(false);
  const titres = projets.filter((p) => valeur.includes(p.id)).map((p) => p.titre);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOuvert((o) => !o)} className={`${CHAMP} flex items-center justify-between text-left`}>
        <span className="truncate">{titres.length ? titres.join(", ") : "Choisir"}</span>
        <span className="text-gray-500">▾</span>
      </button>
      {ouvert && (
        <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white p-2 shadow-lg">
          {projets.map((p) => (
            <li key={p.id}>
              <label className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-gray-50">
                <input
                  type="checkbox"
                  checked={valeur.includes(p.id)}
                  onChange={() => onChange(valeur.includes(p.id) ? valeur.filter((x) => x !== p.id) : [...valeur, p.id])}
                />
                {p.titre}
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function DeposerRapport() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const entreeFichier = useRef(null);
  const entreeAnnexes = useRef(null);

  const { data: rapports = [] } = useQuery({
    queryKey: ["rapports-bailleurs", "a-produire"],
    queryFn: () => rapportsBailleursApi.liste({}),
  });
  const aProduire = rapports.filter((r) => r.statut === "A_PRODUIRE");
  const { data: projets = [] } = useQuery({
    queryKey: ["projets"],
    queryFn: () => api.get("/api/projets").then((r) => r.data),
  });
  const conventions = useFinancements();

  const [form, setForm] = useState({
    rapportId: params.get("rapport") ?? "",
    type: "NARRATIF_FINANCIER",
    conventionId: "",
    projetIds: [],
    periodeDebut: "",
    periodeFin: "",
    statut: "DEPOSE",
    dateEnvoi: "",
    commentaire: "",
  });
  const [fichier, setFichier] = useState(null);
  const [annexes, setAnnexes] = useState([]);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (!form.rapportId && aProduire.length) setForm((f) => ({ ...f, rapportId: aProduire[0].id }));
  }, [aProduire, form.rapportId]);

  const maj = (cle) => (e) => setForm((f) => ({ ...f, [cle]: e.target.value }));
  const choisirFichier = (f) => {
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) return toast.error("Fichier trop volumineux (20 Mo maximum)");
    setFichier(f);
  };

  const enregistrer = async () => {
    if (!form.rapportId) return toast.error("Choisissez le rapport attendu.");
    if (!fichier && !rapports.find((r) => r.id === form.rapportId)?.fichierNom) return toast.error("Ajoutez le fichier du rapport.");
    const data = new FormData();
    data.append("statut", form.statut);
    data.append("typeRapport", form.type);
    if (form.conventionId) data.append("conventionId", form.conventionId);
    form.projetIds.forEach((id) => data.append("projetIds", id));
    if (form.periodeDebut) data.append("periodeDebut", form.periodeDebut);
    if (form.periodeFin) data.append("periodeFin", form.periodeFin);
    if (form.dateEnvoi) data.append("dateEnvoi", form.dateEnvoi);
    if (form.commentaire.trim()) data.append("commentaire", form.commentaire.trim());
    if (fichier) data.append("fichier", fichier);
    annexes.forEach((a) => data.append("annexes", a));
    setEnvoi(true);
    try {
      await rapportsBailleursApi.deposer(form.rapportId, data);
      await queryClient.invalidateQueries({ queryKey: ["rapports-bailleurs"] });
      toast.success("Rapport déposé");
      navigate("/rapports-bailleurs");
    } catch (err) {
      toast.error(await messageErreur(err, "Le dépôt n'a pas pu être enregistré."));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">
          <Link to="/rapports-bailleurs" className="text-primary hover:underline">Rapports aux bailleurs</Link> › Déposer un rapport
        </p>
        <h1 className="text-2xl font-bold text-gray-900">Déposer un rapport</h1>
      </div>

      <div className="max-w-[900px] space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 md:grid-cols-3">
          <label className={ETIQUETTE}>
            Rapport attendu
            <select value={form.rapportId} onChange={maj("rapportId")} className={CHAMP}>
              {aProduire.map((r) => (
                <option key={r.id} value={r.id}>
                  {`${r.libelle} · ${r.bailleurNom ?? "·"} · éch. ${r.echeance.slice(8, 10)}/${r.echeance.slice(5, 7)}/${r.echeance.slice(0, 4)}`}
                </option>
              ))}
            </select>
          </label>
          <label className={ETIQUETTE}>
            Type
            <select value={form.type} onChange={maj("type")} className={CHAMP}>
              {TYPES_RAPPORT.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </label>
          <label className={ETIQUETTE}>
            Convention
            <select value={form.conventionId} onChange={maj("conventionId")} className={CHAMP}>
              <option value="">Aucune</option>
              {conventions.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {`${c.referenceConvention} · ${nomCourt(c)} · ${c.dateDebut?.slice(0, 4) ?? ""}-${c.dateFin?.slice(0, 4) ?? ""}`}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className={ETIQUETTE}>
            Projet(s)
            <ProjetsMultiples projets={projets} valeur={form.projetIds} onChange={(v) => setForm((f) => ({ ...f, projetIds: v }))} />
          </div>
          <label className={ETIQUETTE}>
            Période couverte · début
            <input type="date" value={form.periodeDebut} onChange={maj("periodeDebut")} className={CHAMP} />
          </label>
          <label className={ETIQUETTE}>
            Période couverte · fin
            <input type="date" value={form.periodeFin} onChange={maj("periodeFin")} className={CHAMP} />
          </label>
        </div>

        <div>
          <p className={ETIQUETTE}>Fichier du rapport</p>
          <button
            type="button"
            onClick={() => entreeFichier.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              choisirFichier(e.dataTransfer.files?.[0]);
            }}
            className="mt-1 flex w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center hover:bg-gray-100"
          >
            <span className="text-sm font-semibold text-gray-800">
              Déposer le fichier ou <span className="text-primary">parcourir</span>
            </span>
            <span className="mt-1 text-xs text-gray-500">Word, PDF ou Excel · 20 Mo max.</span>
          </button>
          <input ref={entreeFichier} type="file" accept={FORMATS} className="hidden" onChange={(e) => choisirFichier(e.target.files?.[0])} />
          {fichier && (
            <div className="mt-3 flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3 text-sm">
              <span className="font-semibold text-gray-900">
                {fichier.name} <span className="font-normal text-gray-500">{tailleFichier(fichier.size)}</span>
              </span>
              <button type="button" onClick={() => setFichier(null)} className="font-semibold text-red-600 hover:underline">
                Retirer
              </button>
            </div>
          )}
        </div>

        <div>
          <p className={ETIQUETTE}>Annexes</p>
          <input
            ref={entreeAnnexes}
            type="file"
            multiple
            accept={FORMATS}
            onChange={(e) => setAnnexes(Array.from(e.target.files ?? []))}
            className="mt-1 text-sm text-gray-700"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className={ETIQUETTE}>
            Statut
            <select value={form.statut} onChange={maj("statut")} className={CHAMP}>
              <option value="DEPOSE">Déposé</option>
              <option value="TRANSMIS">Transmis</option>
            </select>
          </label>
          <label className={ETIQUETTE}>
            Date d'envoi au bailleur
            <input type="date" value={form.dateEnvoi} onChange={maj("dateEnvoi")} className={CHAMP} />
          </label>
        </div>

        <label className={ETIQUETTE}>
          Commentaire
          <textarea value={form.commentaire} onChange={maj("commentaire")} rows={4} className={CHAMP} />
        </label>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <button type="button" onClick={() => navigate("/rapports-bailleurs")} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
            Annuler
          </button>
          <button type="button" disabled={envoi} onClick={enregistrer} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            Enregistrer le dépôt
          </button>
        </div>
      </div>
    </div>
  );
}
