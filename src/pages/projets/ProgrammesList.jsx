import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useProgrammes, useCreerProgramme, STATUTS_PROGRAMME } from "@/api/programmes";
import { messageErreur } from "@/lib/erreurs";
import { montant } from "@/lib/format";

const VIDE = { code: "", titre: "", domaine: "", statut: "EN_PREPARATION", dateDebut: "", dateFin: "" };

function FormulaireProgramme({ onFermer }) {
  const [valeurs, setValeurs] = useState(VIDE);
  const creer = useCreerProgramme();
  const maj = (champ) => (e) => setValeurs({ ...valeurs, [champ]: e.target.value });

  const soumettre = async (e) => {
    e.preventDefault();
    try {
      await creer.mutateAsync({
        code: valeurs.code.trim(),
        titre: valeurs.titre.trim(),
        domaine: valeurs.domaine.trim() || null,
        statut: valeurs.statut,
        dateDebut: valeurs.dateDebut || null,
        dateFin: valeurs.dateFin || null,
      });
      toast.success("Programme enregistré");
      onFermer();
    } catch (err) {
      toast.error(messageErreur(err, "Enregistrement impossible"));
    }
  };

  return (
    <form onSubmit={soumettre} className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-2">
      <label className="text-sm">
        Code
        <input required maxLength={30} value={valeurs.code} onChange={maj("code")} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
      </label>
      <label className="text-sm">
        Titre
        <input required maxLength={300} value={valeurs.titre} onChange={maj("titre")} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
      </label>
      <label className="text-sm">
        Domaine
        <input maxLength={120} value={valeurs.domaine} onChange={maj("domaine")} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
      </label>
      <label className="text-sm">
        Statut
        <select value={valeurs.statut} onChange={maj("statut")} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2">
          {Object.entries(STATUTS_PROGRAMME).map(([cle, s]) => (
            <option key={cle} value={cle}>{s.libelle}</option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Début
        <input type="date" value={valeurs.dateDebut} onChange={maj("dateDebut")} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
      </label>
      <label className="text-sm">
        Fin
        <input type="date" value={valeurs.dateFin} onChange={maj("dateFin")} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
      </label>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" onClick={onFermer} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">Annuler</button>
        <button type="submit" disabled={creer.isPending} className="rounded-lg bg-[#4a7c2f] px-3 py-2 text-sm font-medium text-white disabled:opacity-60">
          Enregistrer
        </button>
      </div>
    </form>
  );
}

/** Onglet Programmes : liste des programmes, budget et projets, et création (responsable des programmes). */
export default function ProgrammesList({ peutCreer }) {
  const { data: programmes = [], isLoading, error } = useProgrammes();
  const [creation, setCreation] = useState(false);

  return (
    <div className="space-y-4">
      {peutCreer && !creation && (
        <div className="flex justify-end">
          <button onClick={() => setCreation(true)} className="flex items-center gap-1.5 rounded-lg bg-[#4a7c2f] px-3.5 py-2 text-sm font-medium text-white">
            <Plus size={15} /> Nouveau programme
          </button>
        </div>
      )}
      {creation && <FormulaireProgramme onFermer={() => setCreation(false)} />}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isLoading ? (
          <p className="p-4 text-sm text-gray-500">Chargement…</p>
        ) : error ? (
          <p className="p-4 text-sm text-red-600">Impossible de charger les programmes.</p>
        ) : programmes.length === 0 ? (
          <p className="p-4 text-sm text-gray-500">Aucun programme.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500">
                  <th className="px-4 py-2.5">Programme</th>
                  <th className="px-4 py-2.5">Domaine</th>
                  <th className="px-4 py-2.5">Durée</th>
                  <th className="px-4 py-2.5 text-center">Projets</th>
                  <th className="px-4 py-2.5 text-right">Budget</th>
                  <th className="px-4 py-2.5">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {programmes.map((p) => {
                  const statut = STATUTS_PROGRAMME[p.statut];
                  return (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{p.titre}</p>
                        <p className="text-xs text-gray-500">{p.code}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{p.domaine ?? "Non renseigné"}</td>
                      <td className="px-4 py-3 tabular-nums text-gray-700">{p.dureeMois != null ? `${p.dureeMois} mois` : "Non renseignée"}</td>
                      <td className="px-4 py-3 text-center tabular-nums">{p.nombreDeProjets}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{montant(p.budgetTotal)}</td>
                      <td className="px-4 py-3">
                        {statut && <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statut.classe}`}>{statut.libelle}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
