// Paramètres de l'espace RAF : import des pointages (présences).
import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { TIRET } from "@/lib/tresorerieFormats";
import { messageErreur } from "@/api/rhRaf";
import { useApercuImport, useImporterPointages } from "@/api/presences";
import { EnTetePage } from "@/pages/rh/raf/commun";
import { dateFr } from "@/pages/rh/raf/formats";
import { boutonContour, heure } from "@/pages/rh/raf/presences/commun";

const ENTETES = ["Matricule", "Date (JJ/MM/AAAA)", "Heure d'arrivée (HH:MM)", "Heure de départ (HH:MM)"];

async function telechargerModele() {
  const XLSX = await import("xlsx");
  const feuille = XLSX.utils.aoa_to_sheet([ENTETES]);
  feuille["!cols"] = [16, 20, 24, 24].map((wch) => ({ wch }));
  const classeur = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(classeur, feuille, "Pointages");
  XLSX.writeFile(classeur, "modele-pointages.xlsx");
}

const deux = (n) => String(n).padStart(2, "0");

/** Cellule de date : objet Date (Excel), nombre de série, ou texte gardé tel quel. */
function lireDate(v) {
  if (v instanceof Date) return `${v.getFullYear()}-${deux(v.getMonth() + 1)}-${deux(v.getDate())}`;
  if (typeof v === "number") {
    const d = new Date(Math.round((v - 25569) * 86_400_000));
    return `${d.getUTCFullYear()}-${deux(d.getUTCMonth() + 1)}-${deux(d.getUTCDate())}`;
  }
  return v == null ? "" : String(v).trim();
}

/** Cellule d'heure : objet Date (Excel), fraction de jour, ou texte gardé tel quel. */
function lireHeure(v) {
  if (v instanceof Date) return `${deux(v.getHours())}:${deux(v.getMinutes())}`;
  if (typeof v === "number") {
    const minutes = Math.round((v % 1) * 1440);
    return `${deux(Math.floor(minutes / 60) % 24)}:${deux(minutes % 60)}`;
  }
  return v == null ? "" : String(v).trim();
}

async function lireFichier(fichier) {
  const XLSX = await import("xlsx");
  const classeur = XLSX.read(await fichier.arrayBuffer(), { cellDates: true });
  const feuille = classeur.Sheets[classeur.SheetNames[0]];
  const lignes = XLSX.utils.sheet_to_json(feuille, { header: 1, raw: true, blankrows: false });
  const premiere = String(lignes[0]?.[0] ?? "").toLowerCase();
  const debut = premiere.includes("matricule") ? 1 : 0;
  return lignes
    .slice(debut)
    .map((l, i) => ({
      ligne: i + debut + 1,
      matricule: l[0] == null ? "" : String(l[0]).trim(),
      date: lireDate(l[1]),
      arrivee: lireHeure(l[2]),
      depart: lireHeure(l[3]),
    }))
    .filter((l) => l.matricule || l.date || l.arrivee || l.depart);
}

function ImportPointages() {
  const champ = useRef(null);
  const apercu = useApercuImport();
  const importer = useImporterPointages();
  const [lignes, setLignes] = useState(null);
  const [nomFichier, setNomFichier] = useState("");
  const resultat = apercu.data;

  const choisir = async (e) => {
    const fichier = e.target.files?.[0];
    e.target.value = "";
    if (!fichier) return;
    try {
      const lues = await lireFichier(fichier);
      if (!lues.length) return toast.error("Le fichier ne contient aucune ligne");
      setNomFichier(fichier.name);
      setLignes(lues);
      apercu.mutate(lues, { onError: (err) => toast.error(messageErreur(err, "Impossible de contrôler le fichier")) });
    } catch {
      toast.error("Fichier illisible");
    }
  };

  const enregistrer = () =>
    importer.mutate(lignes, {
      onSuccess: (r) => {
        toast.success(`${r.crees} pointages ajoutés, ${r.misAJour} mis à jour`);
        setLignes(null);
        setNomFichier("");
        apercu.reset();
      },
      onError: (err) => toast.error(messageErreur(err, "Impossible d'enregistrer les pointages")),
    });

  const annuler = () => {
    setLignes(null);
    setNomFichier("");
    apercu.reset();
  };

  return (
    <section className="rounded-xl border border-[#e5e7eb] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold text-[#1a1a1a]">Import des pointages</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => telechargerModele().catch(() => toast.error("Téléchargement impossible"))} className={boutonContour}>
            <Download className="h-4 w-4" />
            Modèle Excel
          </button>
          <button
            type="button"
            onClick={() => champ.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#4a7c2f] px-4 text-sm font-bold text-white hover:bg-[#3f6a28]"
          >
            <Upload className="h-4 w-4" />
            Importer un fichier
          </button>
          <input ref={champ} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={choisir} />
        </div>
      </div>

      {apercu.isPending && <p className="mt-4 text-sm text-[#5b6678]">Contrôle du fichier…</p>}

      {resultat && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef1f5] pt-4">
            <p className="text-sm">
              <span className="font-bold">{nomFichier}</span>
              <span className="text-[#5b6678]"> · </span>
              <span className="font-bold text-[#3d6726]">{resultat.valides.length} valides</span>
              <span className="text-[#5b6678]"> · </span>
              <span className={`font-bold ${resultat.erreurs.length ? "text-[#a33a2b]" : "text-[#5b6678]"}`}>{resultat.erreurs.length} en erreur</span>
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={annuler} className={boutonContour}>Annuler</button>
              <button
                type="button"
                disabled={!resultat.valides.length || importer.isPending}
                onClick={enregistrer}
                className="inline-flex h-10 items-center rounded-[10px] bg-[#4a7c2f] px-4 text-sm font-bold text-white hover:bg-[#3f6a28] disabled:opacity-50"
              >
                Enregistrer {resultat.valides.length} lignes
              </button>
            </div>
          </div>

          {resultat.erreurs.length > 0 && (
            <Tableau
              titre="Lignes en erreur"
              colonnes={["Ligne", "Matricule", "Date", "Erreur"]}
              lignes={resultat.erreurs.map((e) => [e.ligne, e.matricule || TIRET, e.date || TIRET, <span key="m" className="font-semibold text-[#a33a2b]">{e.message}</span>])}
            />
          )}
          {resultat.valides.length > 0 && (
            <Tableau
              titre="Lignes valides"
              colonnes={["Ligne", "Matricule", "Employé", "Date", "Arrivée", "Départ", ""]}
              lignes={resultat.valides.map((v) => [
                v.ligne,
                v.matricule,
                v.nom,
                dateFr(v.date),
                heure(v.arrivee),
                heure(v.depart),
                v.existe ? <span key="r" className="text-xs font-semibold text-[#8a4b0f]">Remplace le pointage existant</span> : "",
              ])}
            />
          )}
        </div>
      )}
    </section>
  );
}

function Tableau({ titre, colonnes, lignes }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-bold text-[#1a1a1a]">{titre}</h3>
      <div className="max-h-[22rem] overflow-auto rounded-lg border border-[#e5e7eb]">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white">
            <tr className="border-b border-[#e5e7eb] text-left text-xs font-semibold text-[#5b6678]">
              {colonnes.map((c) => (
                <th key={c} className="px-3 py-2">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i} className="border-b border-[#eef1f5] last:border-0">
                {l.map((v, j) => (
                  <td key={j} className="px-3 py-2 tabular-nums">{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function RafParametresPage() {
  return (
    <div className="space-y-4 font-inter text-[#1c2433]">
      <EnTetePage page="Paramètres" titre="Paramètres" />
      <ImportPointages />
    </div>
  );
}
