import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pause, Play, Send, CheckCircle2, Edit, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { activitesProjetApi, projetsApi } from "@/api/projets.api";
import { useProgramme } from "@/api/programmes";
import { usePilotageProjet } from "@/api/projetPilotage";
import useAuthStore from "@/stores/auth.store";
import TabEquipe from "./TabEquipe";

const STATUTS = {
  BROUILLON: { label: "Brouillon", ton: "bg-gray-100 text-gray-700" },
  EN_VALIDATION: { label: "En validation", ton: "bg-amber-50 text-amber-700" },
  EN_VALIDATION_SE: { label: "Validation SE", ton: "bg-amber-50 text-amber-700" },
  ACTIF: { label: "En cours", ton: "bg-green-50 text-green-700" },
  SUSPENDU: { label: "Suspendu", ton: "bg-orange-50 text-orange-700" },
  EN_CLOTURE: { label: "En clôture", ton: "bg-gray-100 text-gray-700" },
  CLOTURE: { label: "Clôturé", ton: "bg-gray-100 text-gray-500" },
  ARCHIVE: { label: "Archivé", ton: "bg-gray-100 text-gray-500" },
};

const ONGLETS = [
  { cle: "budget", libelle: "Budget" },
  { cle: "activites", libelle: "Sous-activités" },
  { cle: "localites", libelle: "Bénéficiaires et localités" },
  { cle: "bailleur", libelle: "Bailleur et rapports" },
  { cle: "equipe", libelle: "Équipe" },
  { cle: "apropos", libelle: "À propos" },
];

const nombre = (n) => new Intl.NumberFormat("fr-SN").format(Math.round(Number(n) || 0));
const millions = (n) => `${((Number(n) || 0) / 1e6).toFixed(1).replace(".", ",")} M`;
const dateFr = (d) => (d ? new Date(d).toLocaleDateString("fr-FR") : "");
const pct = (a, b) => (b ? Math.round((Number(a) / Number(b)) * 100) : 0);

function moisRestants(fin) {
  if (!fin) return null;
  const now = new Date();
  const f = new Date(fin);
  return Math.max(0, (f.getFullYear() - now.getFullYear()) * 12 + f.getMonth() - now.getMonth());
}

function ecartAvancement(reel, attendu) {
  const ecart = Number(reel) - Number(attendu);
  if (ecart <= -10) return { libelle: "en retard", couleur: "bg-red-600" };
  if (ecart < 0) return { libelle: "à surveiller", couleur: "bg-amber-500" };
  return { libelle: "dans les temps", couleur: "bg-primary" };
}

function CourbeAvancement({ points }) {
  const W = 640;
  const H = 220;
  const x = (i) => (points.length <= 1 ? 0 : (i / (points.length - 1)) * W);
  const y = (v) => H - (Math.min(100, Math.max(0, Number(v))) / 100) * H;
  const ligne = (cle) => points.map((p, i) => `${x(i)},${y(p[cle])}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full" role="img" aria-label="Avancement réel et attendu">
      <polyline points={ligne("attendu")} fill="none" stroke="#c9a227" strokeWidth="2" strokeDasharray="6 4" />
      <polyline points={ligne("reel")} fill="none" stroke="#4a7c2f" strokeWidth="3" />
    </svg>
  );
}

function Barre({ valeur, max, couleur = "bg-primary" }) {
  const p = Math.min(100, pct(valeur, max));
  return (
    <div className="h-2 w-full rounded-full bg-gray-100">
      <div className={`h-2 rounded-full ${couleur}`} style={{ width: `${p}%` }} />
    </div>
  );
}

function Vide({ texte }) {
  return <p className="py-6 text-sm text-gray-500">{texte}</p>;
}

export default function ProjetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [onglet, setOnglet] = useState("budget");

  const roles = user?.roles ?? [];
  const isSE = roles.includes("ROLE_SE") || roles.includes("ROLE_ADMIN");
  const isRP = roles.includes("ROLE_RESPONSABLE_PROGRAMMES");
  const isRAF = roles.includes("ROLE_RAF");
  const isAdmin = roles.includes("ROLE_ADMIN");
  const canManage = isRP || isAdmin;

  const { data: projet, isLoading, isError } = useQuery({
    queryKey: ["projet", id],
    queryFn: () => projetsApi.getById(id),
  });
  const { data: pilotage } = usePilotageProjet(id);
  const { data: programme } = useProgramme(projet?.programmeId);
  const { data: activitesData = [] } = useQuery({
    queryKey: ["activites", id],
    queryFn: () => activitesProjetApi.getByProjet(id),
    enabled: !!id,
  });

  const rafraichir = () => {
    queryClient.invalidateQueries({ queryKey: ["projet", id] });
    queryClient.invalidateQueries({ queryKey: ["projets"] });
  };

  const { mutate: changerStatut, isPending: changementEnCours } = useMutation({
    mutationFn: (statut) => projetsApi.changerStatut(id, { statut, validateurId: user?.id }),
    onSuccess: () => {
      rafraichir();
      toast.success("Statut mis à jour");
    },
    onError: (err) => toast.error(err?.response?.data?.erreur ?? err.message ?? "Changement impossible"),
  });

  const { mutate: soumettre, isPending: soumissionEnCours } = useMutation({
    mutationFn: () => projetsApi.soumettre(id),
    onSuccess: () => {
      rafraichir();
      toast.success("Projet soumis à validation");
    },
    onError: (err) => toast.error(err?.response?.data?.erreur ?? err.message ?? "Soumission impossible"),
  });

  const { mutate: verifierBudget, isPending: verificationEnCours } = useMutation({
    mutationFn: () => projetsApi.verifierBudget(id),
    onSuccess: () => {
      rafraichir();
      toast.success("Budget validé");
    },
    onError: (err) => toast.error(err?.response?.data?.erreur ?? err.message ?? "Validation du budget impossible"),
  });

  const { mutate: validerProjet, isPending: validationEnCours } = useMutation({
    mutationFn: () => projetsApi.valider(id),
    onSuccess: () => {
      rafraichir();
      toast.success("Projet validé, il est actif");
    },
    onError: (err) => toast.error(err?.response?.data?.erreur ?? err.message ?? "Validation impossible"),
  });

  if (isLoading) return <div className="h-40 animate-pulse rounded-xl bg-gray-100" />;
  if (isError || !projet) return <p className="text-sm text-red-600">Projet introuvable.</p>;

  const readOnly = ["CLOTURE", "ARCHIVE"].includes(projet.statut);
  const statut = STATUTS[projet.statut] ?? { label: projet.statut, ton: "bg-gray-100 text-gray-700" };
  const p = pilotage;
  const dernier = p?.avancementMensuel?.at(-1);
  const ecart = dernier ? ecartAvancement(dernier.reel, dernier.attendu) : null;
  const depense = (p?.budget ?? []).reduce((s, l) => s + Number(l.depense), 0);
  const aValider = p?.sousActivites?.aValider ?? 0;
  const mesuresEnAttente = p?.mesuresEnAttente ?? 0;
  const participants = p?.beneficiaires?.participants ?? 0;
  const femmes = p?.beneficiaires?.femmes ?? 0;
  const restants = moisRestants(projet.dateFin);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-gray-500">
            Programmes › {programme?.code ?? "Sans programme"} › {projet.code}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-[#1a1a1a]">{projet.titre}</h1>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statut.ton}`}>{statut.label}</span>
          </div>
          <p className="mt-1 text-sm text-gray-600">
            {projet.code} · {projet.bailleur} · {dateFr(projet.dateDebut)} → {dateFr(projet.dateFin)}
            {restants !== null && ` · ${restants} mois restants`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => navigate("/projets?onglet=projets")} className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            <ArrowLeft size={15} /> Retour
          </button>
          {projet.statut === "BROUILLON" && (isRP || isRAF) && !readOnly && (
            <button disabled={soumissionEnCours} onClick={() => soumettre()} className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
              <Send size={15} /> Soumettre
            </button>
          )}
          {projet.statut === "EN_VALIDATION" && isRAF && (
            <button disabled={verificationEnCours} onClick={() => verifierBudget()} className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
              <CheckCircle2 size={15} /> Valider
            </button>
          )}
          {projet.statut === "EN_VALIDATION_SE" && isSE && (
            <button disabled={validationEnCours} onClick={() => validerProjet()} className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
              <CheckCircle2 size={15} /> Valider
            </button>
          )}
          {projet.statut === "ACTIF" && isSE && (
            <button disabled={changementEnCours} onClick={() => changerStatut("SUSPENDU")} className="flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-medium text-orange-700 hover:bg-orange-100 disabled:opacity-50">
              <Pause size={15} /> Suspendre le projet
            </button>
          )}
          {projet.statut === "SUSPENDU" && isSE && (
            <button disabled={changementEnCours} onClick={() => changerStatut("ACTIF")} className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm font-medium text-green-700 hover:bg-green-100 disabled:opacity-50">
              <Play size={15} /> Réactiver le projet
            </button>
          )}
          {canManage && !readOnly && (
            <button onClick={() => navigate("edit")} className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              <Edit size={15} /> Modifier
            </button>
          )}
        </div>
      </div>


      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Avancement</p>
          <p className="mt-1 text-3xl font-semibold text-[#1a1a1a]">{dernier ? `${dernier.reel} %` : "Aucune donnée"}</p>
          <p className="mt-1 text-xs text-gray-500">{dernier ? `Attendu : ${dernier.attendu} % · ${ecart.libelle}` : "Aucune donnée"}</p>
          <div className={`mt-4 h-1.5 rounded-full ${ecart?.couleur ?? "bg-gray-200"}`} />
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Budget consommé</p>
          <p className="mt-1 text-3xl font-semibold text-[#1a1a1a]">{pct(depense, projet.budgetTotal)} %</p>
          <p className="mt-1 text-xs text-gray-500">{`${millions(depense)} sur ${millions(projet.budgetTotal)} ${projet.devise ?? "FCFA"}`}</p>
          <div className="mt-4 h-1.5 rounded-full bg-primary" />
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Sous-activités</p>
          <p className="mt-1 text-3xl font-semibold text-[#1a1a1a]">{`${p?.sousActivites?.realisees ?? 0} / ${p?.sousActivites?.total ?? 0}`}</p>
          <p className="mt-1 text-xs text-gray-500">{`${aValider} à valider`}</p>
          <div className="mt-4 h-1.5 rounded-full bg-amber-500" />
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Bénéficiaires</p>
          <p className="mt-1 text-3xl font-semibold text-[#1a1a1a]">{nombre(participants)}</p>
          <p className="mt-1 text-xs text-gray-500">{`${nombre(femmes)} femmes · ${nombre(participants - femmes)} hommes`}</p>
          <div className="mt-4 h-1.5 rounded-full bg-teal-700" />
        </div>
      </div>

      {(aValider > 0 || mesuresEnAttente > 0) && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-[#1a1a1a]">À traiter</h2>
          <ul className="mt-3 divide-y divide-gray-100 text-sm">
            {aValider > 0 && (
              <li className="flex items-center justify-between py-2">
                <span>{`${aValider} sous-activités en attente de validation`}</span>
                <button onClick={() => setOnglet("activites")} className="font-medium text-primary hover:underline">Voir</button>
              </li>
            )}
            {mesuresEnAttente > 0 && (
              <li className="flex items-center justify-between py-2">
                <span>{`${mesuresEnAttente} mesures en attente de vérification par le S&E`}</span>
                <button onClick={() => navigate(`/indicateurs`)} className="font-medium text-primary hover:underline">Voir</button>
              </li>
            )}
          </ul>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-3">
          <h2 className="text-base font-semibold text-[#1a1a1a]">Évolution de l'avancement</h2>
          {p?.avancementMensuel?.length ? (
            <div className="mt-4">
              <CourbeAvancement points={p.avancementMensuel.map((m) => ({ reel: m.reel, attendu: m.attendu }))} />
            </div>
          ) : (
            <Vide texte="Aucune donnée d'avancement." />
          )}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-base font-semibold text-[#1a1a1a]">Résultats</h2>
          {p?.indicateurs?.length ? (
            <ul className="mt-4 space-y-4">
              {p.indicateurs.map((i) => (
                <li key={i.id}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-[#1a1a1a]">{i.libelle}</span>
                    <span className="tabular-nums text-gray-700">{`${nombre(i.atteint)} / ${nombre(i.cible)} ${i.unite ?? ""}`}</span>
                  </div>
                  <div className="mt-2"><Barre valeur={i.atteint} max={i.cible} /></div>
                  <p className="mt-1 text-xs text-gray-500">
                    {i.derniereMesureVerifiee ? `Dernière mesure vérifiée : ${dateFr(i.derniereMesureVerifiee)}` : "Aucune mesure vérifiée"}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <Vide texte="Aucun indicateur." />
          )}
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap gap-1 border-b border-gray-200 px-3">
          {ONGLETS.map((o) => (
            <button
              key={o.cle}
              onClick={() => setOnglet(o.cle)}
              className={`border-b-2 px-3 py-3 text-sm font-medium ${onglet === o.cle ? "border-primary text-primary" : "border-transparent text-gray-500 hover:text-gray-800"}`}
            >
              {o.libelle}
            </button>
          ))}
        </div>

        <div className="p-5">
          {onglet === "budget" && (
            (p?.budget?.length ?? 0) === 0 ? <Vide texte="Aucune ligne budgétaire." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-left text-gray-500">
                      <th className="py-2">Ligne</th>
                      <th className="py-2 text-right">Budget</th>
                      <th className="py-2 text-right">Engagé</th>
                      <th className="py-2 text-right">Dépensé</th>
                      <th className="py-2 text-right">Reste</th>
                      <th className="py-2 pl-4">Consommation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.budget.map((l) => {
                      const reste = Number(l.prevu) - Number(l.engage) - Number(l.depense);
                      return (
                        <tr key={l.code} className="border-b border-gray-100">
                          <td className="py-2 font-medium text-[#1a1a1a]">{l.intitule}</td>
                          <td className="py-2 text-right tabular-nums">{millions(l.prevu)}</td>
                          <td className="py-2 text-right tabular-nums">{millions(l.engage)}</td>
                          <td className="py-2 text-right tabular-nums">{millions(l.depense)}</td>
                          <td className="py-2 text-right tabular-nums">{millions(reste)}</td>
                          <td className="py-2 pl-4">
                            <div className="flex items-center gap-2">
                              <div className="w-32"><Barre valeur={l.depense} max={l.prevu} /></div>
                              <span className="tabular-nums text-xs text-gray-500">{pct(l.depense, l.prevu)} %</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}

          {onglet === "activites" && (
            activitesData.length === 0 ? <Vide texte="Aucune sous-activité." /> : (
              <ul className="divide-y divide-gray-100 text-sm">
                {activitesData.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <span className="font-medium text-[#1a1a1a]">{a.titre}</span>
                    <span className="text-gray-500">{`${dateFr(a.datePrevuDebut)} → ${dateFr(a.datePrevuFin)}`}</span>
                    <span className="text-gray-700">{a.statut}</span>
                  </li>
                ))}
              </ul>
            )
          )}

          {onglet === "localites" && (
            (p?.localites?.length ?? 0) === 0 ? <Vide texte="Aucune localité." /> : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-left text-gray-500">
                    <th className="py-2">Localité</th>
                    <th className="py-2">Type</th>
                    <th className="py-2 text-right">Participants</th>
                    <th className="py-2 text-right">Femmes</th>
                    <th className="py-2 text-right">Hommes</th>
                  </tr>
                </thead>
                <tbody>
                  {p.localites.map((l) => (
                    <tr key={l.perimetreId} className="border-b border-gray-100">
                      <td className="py-2 font-medium text-[#1a1a1a]">{l.nom}</td>
                      <td className="py-2 text-gray-600">{l.typeLieu}</td>
                      <td className="py-2 text-right tabular-nums">{nombre(l.participants)}</td>
                      <td className="py-2 text-right tabular-nums">{nombre(l.femmes)}</td>
                      <td className="py-2 text-right tabular-nums">{nombre(l.participants - l.femmes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {onglet === "bailleur" && <Vide texte="Aucune tranche ni rapport enregistré." />}

          {onglet === "equipe" && <TabEquipe projet={projet} />}

          {onglet === "apropos" && (
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-gray-500">Description</dt><dd className="mt-1 text-[#1a1a1a]">{projet.description || "Aucune description."}</dd></div>
              <div><dt className="text-gray-500">Zone géographique</dt><dd className="mt-1 text-[#1a1a1a]">{projet.zoneGeographique || "Non renseignée"}</dd></div>
              <div><dt className="text-gray-500">Programme de rattachement</dt><dd className="mt-1 text-[#1a1a1a]">{programme?.titre ?? "Aucun programme"}</dd></div>
              <div><dt className="text-gray-500">Budget total</dt><dd className="mt-1 tabular-nums text-[#1a1a1a]">{`${nombre(projet.budgetTotal)} ${projet.devise ?? "FCFA"}`}</dd></div>
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}
