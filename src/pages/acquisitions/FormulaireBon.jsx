import { etablirBon } from "@/api/acquisitions";
import { CHAMP, Ligne } from "@/components/demande/Formulaire";
import { messageErreur } from "@/lib/erreurs";
import { R, aAcces } from "@/lib/navigation";
import useAuthStore from "@/stores/auth.store";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

/** Bon de commande établi par le comptable sur une acquisition approuvée. */
export default function FormulaireBon({ acquisition }) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [f, setF] = useState({
    numero: "",
    fournisseur: "",
    montant: String(acquisition.valeur ?? ""),
    date: new Date().toISOString().slice(0, 10),
  });
  const [envoi, setEnvoi] = useState(false);

  if (!aAcces(user?.roles ?? [], [R.COMPTABLE])) return null;

  const maj = (cle) => (e) => setF((p) => ({ ...p, [cle]: e.target.value }));

  const soumettre = async (e) => {
    e.preventDefault();
    if (!f.numero.trim() || !f.fournisseur.trim() || !(Number(f.montant) > 0) || !f.date) {
      toast.error("Complétez le numéro, le fournisseur, le montant et la date.");
      return;
    }
    setEnvoi(true);
    try {
      await etablirBon(acquisition.id, {
        numero: f.numero.trim(),
        fournisseur: f.fournisseur.trim(),
        montant: Number(f.montant),
        date: f.date,
      });
      await queryClient.invalidateQueries({ queryKey: ["acquisitions"] });
      toast.success("Bon de commande établi");
    } catch (err) {
      toast.error(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <form onSubmit={soumettre} className="space-y-4 rounded-lg border border-gray-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-gray-900">Bon de commande</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Ligne libelle="Numéro du bon">
          <input value={f.numero} onChange={maj("numero")} className={CHAMP} />
        </Ligne>
        <Ligne libelle="Fournisseur">
          <input value={f.fournisseur} onChange={maj("fournisseur")} className={CHAMP} />
        </Ligne>
        <Ligne libelle="Montant décaissé (F CFA)">
          <input type="number" min="0" inputMode="numeric" value={f.montant} onChange={maj("montant")} className={CHAMP} />
        </Ligne>
        <Ligne libelle="Date du bon">
          <input type="date" value={f.date} onChange={maj("date")} className={CHAMP} />
        </Ligne>
      </div>
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={envoi}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-60"
        >
          {envoi ? "Envoi…" : "Établir le bon"}
        </button>
      </div>
    </form>
  );
}
