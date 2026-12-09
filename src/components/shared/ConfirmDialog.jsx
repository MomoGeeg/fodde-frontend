import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

/**
 * Boîte de dialogue de confirmation, pour les actions irréversibles.
 *
 * Props :
 *   titre             - question posée (ex. « Supprimer ce document ? »)
 *   message           - précision sur les conséquences
 *   libelleConfirmer  - texte du bouton de confirmation (défaut « Confirmer »)
 *   enCours           - désactive les boutons pendant l'action
 *   onConfirmer       - appelée sur confirmation
 *   onAnnuler         - appelée sur Annuler, Échap ou clic sur le fond
 */
export default function ConfirmDialog({
  titre,
  message,
  libelleConfirmer = "Confirmer",
  enCours = false,
  onConfirmer,
  onAnnuler,
}) {
  useEffect(() => {
    const surToucheEchap = (e) => {
      if (e.key === "Escape" && !enCours) onAnnuler();
    };
    window.addEventListener("keydown", surToucheEchap);
    return () => window.removeEventListener("keydown", surToucheEchap);
  }, [enCours, onAnnuler]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={() => !enCours && onAnnuler()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmation-titre"
        className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle size={18} />
          </div>
          <div>
            <h3 id="confirmation-titre" className="text-sm font-semibold text-gray-900">
              {titre}
            </h3>
            {message && <p className="mt-1 text-xs text-gray-600">{message}</p>}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onAnnuler}
            disabled={enCours}
            className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirmer}
            disabled={enCours}
            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-60"
          >
            {libelleConfirmer}
          </button>
        </div>
      </div>
    </div>
  );
}
