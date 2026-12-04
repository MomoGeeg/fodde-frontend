import { telechargerPieceActivite } from "@/api/animateurs";
import { sousActivitesApi } from "@/api/sousActivites";
import { messageErreur } from "@/lib/erreurs";
import {
  STATUTS_SA,
  dateHeure,
  dateLongue,
  montantSA,
  nombreSA,
  tailleKo,
  typeFichier,
} from "@/lib/sousActivite";
import useAuthStore from "@/stores/auth.store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

function Carte({ titre, droite, children, className = "" }) {
  return (
    <section className={`rounded-xl border border-gray-200 bg-white p-6 shadow-sm ${className}`}>
      {(titre || droite) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          {titre && <h2 className="text-base font-semibold text-gray-900">{titre}</h2>}
          {droite}
        </div>
      )}
      {children}
    </section>
  );
}

function Champ({ libelle, children }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{libelle}</p>
      <div className="mt-0.5 text-sm font-semibold text-gray-900">{children}</div>
    </div>
  );
}

function Pastille({ statut }) {
  const s = STATUTS_SA[statut] ?? { label: statut, classe: "bg-gray-100 text-gray-600" };
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${s.classe}`}>{s.label}</span>;
}

export default function SousActiviteFiche() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const estRP = user?.roles?.includes("ROLE_RESPONSABLE_PROGRAMMES");
  const [commentaire, setCommentaire] = useState("");
  const [motifManquant, setMotifManquant] = useState(false);

  const { data: f, isLoading, isError } = useQuery({
    queryKey: ["sous-activites", id],
    queryFn: () => sousActivitesApi.fiche(id),
  });

  const rafraichir = () => queryClient.invalidateQueries({ queryKey: ["sous-activites"] });

  const { mutate: valider, isPending: validation } = useMutation({
    mutationFn: () => sousActivitesApi.validerRp(id),
    onSuccess: () => {
      toast.success("Sous-activité transmise à la RAF");
      setCommentaire("");
      rafraichir();
    },
    onError: (err) => toast.error(messageErreur(err)),
  });

  const { mutate: renvoyer, isPending: renvoi } = useMutation({
    mutationFn: () => sousActivitesApi.renvoyer(id, commentaire.trim()),
    onSuccess: () => {
      toast.success("Sous-activité renvoyée à l'agent");
      setCommentaire("");
      rafraichir();
    },
    onError: (err) => toast.error(messageErreur(err)),
  });

  const onRenvoyer = () => {
    if (!commentaire.trim()) {
      setMotifManquant(true);
      return;
    }
    setMotifManquant(false);
    renvoyer();
  };

  if (isLoading) return <p className="text-sm text-gray-500">Chargement…</p>;
  if (isError || !f)
    return (
      <div className="space-y-3">
        <Link to="/activites" className="text-sm text-gray-600 hover:text-gray-900">
          Sous-activités
        </Link>
        <p className="text-sm text-red-600">Sous-activité introuvable.</p>
      </div>
    );

  const ap = f.activiteParente;
  const cibleOk = ap.cibleValeur != null && ap.cibleValeur > 0;
  const pct = (n) => (cibleOk ? Math.min(100, (n / ap.cibleValeur) * 100) : 0);
  const decisionVisible = estRP && f.statutValidation === "SOUMISE";
  const totalDemande = f.totalDemande;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">
          <Link to="/activites" className="text-primary hover:underline">
            Sous-activités
          </Link>{" "}
          › {f.code ?? "·"}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">{f.titre}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-600">
          <span className="font-semibold text-gray-900">{f.code ?? "·"}</span>
          <Pastille statut={f.statutValidation} />
          {f.soumiseLe && (
            <span>
              Soumise le {dateHeure(f.soumiseLe)} par {f.responsableNom ?? "·"}
              {f.responsableRole ? ` · ${f.responsableRole}` : ""}
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Carte titre="Informations">
            <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
              <Champ libelle="Projet">
                {f.projetId ? (
                  <Link to={`/projets/${f.projetId}`} className="text-primary hover:underline">
                    {f.projetTitre ?? "·"}
                  </Link>
                ) : (
                  "·"
                )}
              </Champ>
              <Champ libelle="Localité">{f.lieu ?? "·"}</Champ>
              <Champ libelle="Dates">
                {dateLongue(f.datePrevuDebut)} → {dateLongue(f.datePrevuFin)}
              </Champ>
              <Champ libelle="Participants prévus">
                {nombreSA(f.participantsPrevus)} · {nombreSA(null)} femmes · {nombreSA(null)} hommes
              </Champ>
              <Champ libelle="Programmée par">
                {f.responsableNom ?? "·"}
                {f.responsableRole ? ` · ${f.responsableRole}` : ""}
              </Champ>
              <Champ libelle="Supervision">{f.superviseur ?? "·"}</Champ>
            </div>
            <div className="mt-6">
              <p className="text-xs text-gray-500">Description</p>
              <p className="mt-1 whitespace-pre-line text-sm text-gray-800">{f.description ?? "·"}</p>
            </div>
          </Carte>

          <Carte
            titre="Activité du projet"
            droite={<span className="text-xs text-gray-500">{f.imputation ?? "·"}</span>}
          >
            <p className="text-sm font-semibold text-gray-900">{ap.titre}</p>

            <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
              <div className="h-full bg-primary" style={{ width: `${pct(ap.realise ?? 0)}%` }} />
              <div className="h-full bg-green-300" style={{ width: `${pct(ap.dejaProgramme ?? 0)}%` }} />
              <div className="h-full bg-[#c9932a]" style={{ width: `${pct(ap.cetteSousActivite ?? 0)}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Réalisé : {nombreSA(ap.realise)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-green-300" /> Déjà programmé : {nombreSA(ap.dejaProgramme)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#c9932a]" /> Cette sous-activité :{" "}
                {nombreSA(ap.cetteSousActivite)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-gray-300" /> Reste à atteindre après :{" "}
                {nombreSA(ap.resteAtteindre)}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Budget de l'activité</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">{montantSA(ap.budgetAlloue)}</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Déjà engagé</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">·</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Cette demande</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">{montantSA(totalDemande)}</p>
              </div>
              <div className="rounded-lg bg-green-50 p-3">
                <p className="text-xs text-green-800">Reste après validation</p>
                <p className="mt-1 text-sm font-semibold text-green-800">·</p>
              </div>
            </div>
          </Carte>

          <Carte titre="Budget de la sous-activité">
            {f.lignesBudget.length === 0 ? (
              <p className="py-4 text-sm text-gray-500">·</p>
            ) : (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-left text-gray-500">
                    <th className="py-2 font-medium">Rubrique</th>
                    <th className="py-2 text-right font-medium">Quantité</th>
                    <th className="py-2 text-right font-medium">Prix unitaire</th>
                    <th className="py-2 text-right font-medium">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {f.lignesBudget.map((l, i) => (
                    <tr key={i}>
                      <td className="py-3 text-gray-900">{l.rubrique}</td>
                      <td className="py-3 text-right text-gray-700">
                        {nombreSA(l.quantite)} {l.unite ?? ""}
                      </td>
                      <td className="py-3 text-right text-gray-700">{montantSA(l.prixUnitaire)}</td>
                      <td className="py-3 text-right font-semibold text-gray-900">{montantSA(l.montant)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={3} className="py-3 font-semibold text-gray-900">
                      Total
                    </td>
                    <td className="py-3 text-right font-semibold text-gray-900">{montantSA(totalDemande)}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </Carte>

          <Carte titre="Pièces jointes">
            {f.pieces.length === 0 ? (
              <p className="py-2 text-sm text-gray-500">·</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {f.pieces.map((p) => (
                  <li key={p.id} className="flex items-center justify-between py-3 text-sm">
                    <button
                      type="button"
                      onClick={() =>
                        telechargerPieceActivite(f.id, p).catch((err) => toast.error(messageErreur(err)))
                      }
                      className="font-semibold text-primary hover:underline"
                    >
                      {p.nom}
                    </button>
                    <span className="text-gray-500">
                      {typeFichier(p.nom)} · {tailleKo(p.taille)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Carte>
        </div>

        <div className="space-y-6">
          {decisionVisible && (
            <Carte titre="Décision">
              <label className="block text-sm text-gray-600">
                Commentaire
                <textarea
                  value={commentaire}
                  onChange={(e) => {
                    setCommentaire(e.target.value);
                    if (e.target.value.trim()) setMotifManquant(false);
                  }}
                  rows={4}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-gray-900 focus:outline-none ${
                    motifManquant ? "border-red-500 focus:border-red-500" : "border-gray-200 focus:border-primary"
                  }`}
                />
              </label>
              {motifManquant && <p className="mt-1 text-sm text-red-600">Le motif du renvoi est obligatoire.</p>}
              <button
                type="button"
                disabled={validation || renvoi}
                onClick={() => valider()}
                className="mt-4 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                Valider et transmettre à la RAF
              </button>
              <button
                type="button"
                disabled={validation || renvoi}
                onClick={onRenvoyer}
                className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Renvoyer à l'agent
              </button>
            </Carte>
          )}

          <Carte titre="Historique">
            {f.historique.length === 0 ? (
              <p className="text-sm text-gray-500">·</p>
            ) : (
              <ol className="space-y-4 border-l border-gray-200 pl-4">
                {f.historique.map((e, i) => (
                  <li key={i}>
                    <p className="text-sm font-semibold text-gray-900">{e.action}</p>
                    <p className="text-xs text-gray-500">
                      {[e.nom, e.date ? dateHeure(e.date) : null].filter(Boolean).join(" · ") || "·"}
                    </p>
                    {e.commentaire && <p className="mt-1 text-sm text-gray-700">{e.commentaire}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Carte>
        </div>
      </div>
    </div>
  );
}
