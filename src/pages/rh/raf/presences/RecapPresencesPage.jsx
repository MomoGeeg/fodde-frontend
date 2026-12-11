// Récapitulatif mensuel des présences (maquette Présences RAF, page 2).
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FileSpreadsheet, FileText, Lock } from "lucide-react";
import { toast } from "sonner";
import { TIRET } from "@/lib/tresorerieFormats";
import useAuthStore from "@/stores/auth.store";
import { messageErreur } from "@/api/rhRaf";
import { useCloturerMois, useRecapMois } from "@/api/presences";
import { Chargement, Pastille } from "../commun";
import {
  FilAriane,
  Navigation,
  SUIVIS,
  Segments,
  boutonContour,
  moisCourant,
  moisLong,
  moisVoisin,
  nomDuMois,
  nomEmploye,
  selectFiltre,
} from "./commun";
import { entete, exporterExcel, exporterPdf } from "./exports";

const TRIS = [
  { cle: "RETARDS", libelle: "Retards" },
  { cle: "ABSENCES", libelle: "Absences" },
  { cle: "PONCTUALITE", libelle: "Ponctualité" },
  { cle: "NOM", libelle: "Nom" },
];

const parNom = (a, b) => nomEmploye(a.employe).localeCompare(nomEmploye(b.employe), "fr");
const COMPARER = {
  RETARDS: (a, b) => b.enRetard - a.enRetard || parNom(a, b),
  ABSENCES: (a, b) => b.absent - a.absent || parNom(a, b),
  PONCTUALITE: (a, b) => (a.ponctualite ?? 101) - (b.ponctualite ?? 101) || parNom(a, b),
  NOM: parNom,
};

export const couleurPonctualite = (p) => (p >= 90 ? "#4a7c2f" : p >= 75 ? "#c9932a" : "#c0392b");

export function Ponctualite({ valeur }) {
  if (valeur == null) return <span className="text-[#5b6678]">{TIRET}</span>;
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-20 overflow-hidden rounded-full bg-[#eef1f5]">
        <div className="h-full rounded-full" style={{ width: `${valeur}%`, background: couleurPonctualite(valeur) }} />
      </div>
      <span className="text-[13px] font-semibold tabular-nums">{valeur} %</span>
    </div>
  );
}

function ConfirmationCloture({ mois, fermer }) {
  const cloturer = useCloturerMois();
  useEffect(() => {
    const echap = (e) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [fermer]);
  const confirmer = () =>
    cloturer.mutate(mois, {
      onSuccess: () => {
        toast.success(`${moisLong(mois)} clôturé`);
        fermer();
      },
      onError: (err) => toast.error(messageErreur(err, "Impossible de clôturer ce mois")),
    });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,26,26,0.25)] p-4" onMouseDown={(e) => e.target === e.currentTarget && fermer()}>
      <div role="dialog" aria-modal="true" className="w-full max-w-[420px] rounded-xl bg-white p-5 font-inter text-[#1c2433]">
        <p className="text-base font-bold">Clôturer {nomDuMois(mois)} ?</p>
        <p className="mt-1 text-[13px] text-[#5b6678]">Les pointages, congés et ordres de mission de ce mois ne pourront plus être modifiés.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={fermer} className="h-10 rounded-[10px] border border-[#d6dce5] bg-white px-4 text-sm font-semibold hover:bg-[#f5f6f8]">
            Annuler
          </button>
          <button type="button" disabled={cloturer.isPending} onClick={confirmer} className="h-10 rounded-[10px] bg-[#4a7c2f] px-4 text-sm font-bold text-white hover:bg-[#3f6a28] disabled:opacity-60">
            Clôturer
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RecapPresencesPage() {
  const [params, setParams] = useSearchParams();
  const courant = moisCourant();
  const mois = /^\d{4}-\d{2}$/.test(params.get("mois") ?? "") && params.get("mois") <= courant ? params.get("mois") : courant;
  const { data, isLoading, isError } = useRecapMois(mois);
  const [service, setService] = useState("");
  const [tri, setTri] = useState("RETARDS");
  const [aSuivre, setASuivre] = useState(false);
  const [confirmer, setConfirmer] = useState(false);

  const lignes = useMemo(() => data?.lignes ?? [], [data]);
  const services = useMemo(() => [...new Set(lignes.map((l) => l.employe.service).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")), [lignes]);
  const affichees = useMemo(
    () => lignes.filter((l) => (!service || l.employe.service === service) && (!aSuivre || l.suivi === "A_SUIVRE")).sort(COMPARER[tri]),
    [lignes, service, aSuivre, tri],
  );
  const seuils = data?.seuils ?? { retards: 4, absences: 2 };

  // Seule la RAF clôture (l'API le refuse aux autres rôles).
  const estRaf = useAuthStore((s) => s.user?.roles?.includes("ROLE_RAF"));
  const etatCloture = data?.cloture
    ? `Clôturé${data.cloture.le ? ` le ${new Date(data.cloture.le).toLocaleDateString("fr-FR")}` : ""}${data.cloture.par ? ` par ${data.cloture.par}` : ""}`
    : null;
  const entetes = () => {
    const filtres = [service || "Tous les services", aSuivre ? "Employés à suivre seulement" : null, `Tri : ${TRIS.find((t) => t.cle === tri).libelle}`]
      .filter(Boolean)
      .join(" · ");
    const etat = etatCloture ?? "Ouvert";
    return entete({ moisLibelle: moisLong(mois), filtres, etat });
  };
  const excel = () => exporterExcel({ lignes: affichees, entetes: entetes(), fichier: `presences-${mois}.xlsx` }).catch(() => toast.error("Export Excel impossible"));
  const pdf = () => exporterPdf({ lignes: affichees, entetes: entetes() }) || toast.error("Autorisez l'ouverture de fenêtres pour exporter en PDF");

  return (
    <div className="space-y-4 font-inter text-[#1c2433]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <FilAriane etapes={[{ libelle: "Espace RAF" }, { libelle: "Présences", to: "/rh/presences" }, { libelle: "Récapitulatif" }]} />
          <h1 className="text-[28px] font-bold leading-tight text-[#1a1a1a]">Récapitulatif des présences</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/rh/presences" className={boutonContour}>Liste du jour</Link>
          <button type="button" onClick={excel} disabled={!data} className={boutonContour}>
            <FileSpreadsheet className="h-4 w-4" />
            Excel
          </button>
          <button type="button" onClick={pdf} disabled={!data} className={boutonContour}>
            <FileText className="h-4 w-4" />
            PDF
          </button>
          {estRaf && data?.cloturable && (
            <button type="button" onClick={() => setConfirmer(true)} className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#4a7c2f] px-4 text-sm font-bold text-white hover:bg-[#3f6a28]">
              <Lock className="h-4 w-4" />
              Clôturer {nomDuMois(mois)}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5e7eb] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Navigation
            libelle={moisLong(mois)}
            precedent={() => setParams({ mois: moisVoisin(mois, -1) })}
            suivant={() => setParams({ mois: moisVoisin(mois, 1) })}
            suivantPossible={mois < courant}
          />
          {etatCloture && (
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5b6678]">
              <Lock className="h-3.5 w-3.5" />
              {etatCloture}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Service" value={service} onChange={(e) => setService(e.target.value)} className={selectFiltre}>
            <option value="">Tous les services</option>
            {services.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-[#5b6678]">Trier par:</span>
            <Segments options={TRIS} valeur={tri} changer={setTri} />
          </div>
          <button
            type="button"
            aria-pressed={aSuivre}
            onClick={() => setASuivre((v) => !v)}
            className={`h-10 rounded-[10px] border px-3 text-[13px] font-semibold ${
              aSuivre ? "border-[#a33a2b] bg-[#fbe7e4] text-[#a33a2b]" : "border-[#d6dce5] bg-white text-[#5b6678] hover:text-[#1a1a1a]"
            }`}
          >
            Employés à suivre seulement
          </button>
        </div>
      </div>

      {isLoading || isError ? (
        <Chargement erreur={isError} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-[#e5e7eb] text-left text-xs font-semibold text-[#5b6678]">
                  <th className="px-4 py-3">Employé</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3 text-right">À l'heure</th>
                  <th className="px-4 py-3 text-right">En retard</th>
                  <th className="px-4 py-3 text-right">Absent</th>
                  <th className="px-4 py-3 text-right">Justifié</th>
                  <th className="px-4 py-3">Ponctualité</th>
                  <th className="px-4 py-3">Suivi</th>
                </tr>
              </thead>
              <tbody>
                {affichees.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[#5b6678]">Aucun employé</td>
                  </tr>
                ) : (
                  affichees.map((l) => {
                    const suivi = SUIVIS[l.suivi];
                    return (
                      <tr key={l.employe.id} className="border-b border-[#eef1f5] last:border-0 hover:bg-[#f7f8fa]">
                        <td className="px-4 py-2.5">
                          <Link to={`/rh/presences/employes/${l.employe.id}?mois=${mois}`} className="font-bold text-[#1a1a1a] hover:underline">
                            {nomEmploye(l.employe)}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5">{l.employe.service ?? TIRET}</td>
                        <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[#3d6726]">{l.aLHeure}</td>
                        <td className={`px-4 py-2.5 text-right tabular-nums ${l.enRetard >= seuils.retards ? "font-bold text-[#8a4b0f]" : ""}`}>{l.enRetard}</td>
                        <td className={`px-4 py-2.5 text-right tabular-nums text-[#a33a2b] ${l.absent >= seuils.absences ? "font-bold" : ""}`}>{l.absent}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-[#2b5866]">{l.justifie}</td>
                        <td className="px-4 py-2.5"><Ponctualite valeur={l.ponctualite} /></td>
                        <td className="px-4 py-2.5">{suivi && <Pastille fond={suivi.fond} texte={suivi.texte}>{suivi.label}</Pastille>}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {confirmer && <ConfirmationCloture mois={mois} fermer={() => setConfirmer(false)} />}
    </div>
  );
}
