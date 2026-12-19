// Décision d'un valideur sur une fiche (RAF, RP, Directeur exécutif).
import api from "@/api/axios";
import { useAValider } from "@/api/circuits";
import { messageErreur } from "@/lib/erreurs";
import { FenetreRenvoi } from "@/pages/accueil/TableauDeBordRAF";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Bouton } from "./commun";

/** « Renvoyer » et « Valider », seulement si la demande attend la personne connectée. */
export default function Decision({ type, id, reference }) {
  const { data = [] } = useAValider();
  const queryClient = useQueryClient();
  const [renvoi, setRenvoi] = useState(false);
  const rafraichir = () =>
    ["circuits", "validations-raf", "comptabilite", "accueil"].forEach((cle) => queryClient.invalidateQueries({ queryKey: [cle] }));
  const validation = useMutation({
    mutationFn: () => api.post(`/api/circuits/${type}/${id}/valider`),
    onSuccess: () => {
      toast.success("Étape validée");
      rafraichir();
    },
    onError: (e) => toast.error(messageErreur(e, "Validation impossible")),
  });
  if (!data.some((d) => d.type === type && d.demandeId === id)) return null;
  return (
    <>
      <Bouton ton="secondaire" onClick={() => setRenvoi(true)}>Renvoyer</Bouton>
      <Bouton disabled={validation.isPending} onClick={() => validation.mutate()}>Valider</Bouton>
      {renvoi && (
        <FenetreRenvoi
          demande={{ type, demandeId: id, detail: { ref: reference } }}
          onFermer={() => {
            setRenvoi(false);
            rafraichir();
          }}
        />
      )}
    </>
  );
}
