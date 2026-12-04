import { Link } from "react-router-dom";
import { lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { perimetresApi } from "@/api/perimetres";
import { sousActivitesApi } from "@/api/sousActivites";
import { joursDepuis } from "@/lib/sousActivite";
import { montant } from "@/lib/format";
import { usePortefeuille } from "./portefeuille";
import PortefeuilleRP from "./PortefeuilleRP";

// ─────────────────────────────────────────────────────────────────────────────
// Tableau de bord du responsable des programmes, selon la maquette RP. Non affichés
// faute de données : sous-activités à valider (statut de validation à créer côté
// backend), rapports aux bailleurs (table à créer), évolution dans le temps
// (pas d'historique d'avancement).
// ─────────────────────────────────────────────────────────────────────────────

const CartePerimetres = lazy(() => import("@/components/perimetres/CartePerimetres"));

const nombre = (n) => new Intl.NumberFormat("fr-FR").format(Math.round(n ?? 0));

/** Carte chiffre clé : libellé, valeur, précision, et bande colorée en bas. */
const KPI = ({ libelle, valeur, detail, bande }) => (
  <div className="flex flex-col overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
    <div className="p-4">
      <p className="text-[13px] font-medium text-[#5b6678]">{libelle}</p>
      <p className="mt-1 text-[28px] font-semibold tracking-tight text-[#1a1a1a] tabular-nums">{valeur}</p>
      {detail && <p className="mt-0.5 text-xs text-[#5b6678]">{detail}</p>}
    </div>
    <div className="h-6" style={{ background: bande }} />
  </div>
);

const Panneau = ({ titre, droite, children }) => (
  <section className="flex flex-col gap-3 rounded-xl border border-[#e5e7eb] bg-white p-4">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-base font-semibold text-[#1a1a1a]">{titre}</h2>
      {droite}
    </div>
    {children}
  </section>
);

const Vide = ({ children }) => <p className="text-sm text-[#5b6678]">{children}</p>;

export default function TableauDeBordRP() {
  const { lignesProjets, chargeProjets, indicateursProjets, chargeActivites } = usePortefeuille();

  const perimetres = useQuery({ queryKey: ["perimetres", "carte"], queryFn: perimetresApi.carte, staleTime: 5 * 60_000 });
  const sousActivites = useQuery({
    queryKey: ["sous-activites", { onglet: "A_VALIDER" }],
    queryFn: () => sousActivitesApi.liste({ onglet: "A_VALIDER" }),
    staleTime: 60_000,
  });
  const aValiderSA = sousActivites.data?.compteurs?.aValider ?? 0;
  const plusAncienneSA = Math.max(
    0,
    ...(sousActivites.data?.lignes ?? []).filter((l) => l.soumiseLe).map((l) => joursDepuis(l.soumiseLe)),
  );

  const enCours = new Set(lignesProjets.map((l) => l.projet.id));
  const localites = (perimetres.data ?? []).filter((p) => enCours.has(p.projetId));

  const beneficiaires = lignesProjets.reduce((s, l) => s + l.beneficiaires, 0);
  const femmes = lignesProjets.reduce((s, l) => s + l.femmes, 0);
  const hommes = Math.max(0, beneficiaires - femmes);
  const maxBenef = Math.max(1, ...lignesProjets.map((l) => l.beneficiaires));

  const enRetard = lignesProjets.filter((l) => l.statut === "retard").length;
  const surveiller = lignesProjets.filter((l) => l.statut === "surveiller").length;
  const budget = lignesProjets.reduce((s, l) => s + l.budget, 0);
  const depense = lignesProjets.reduce((s, l) => s + (l.depense ?? 0), 0);
  const tauxGlobal = budget > 0 ? (depense / budget) * 100 : 0;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KPI libelle="Projets en cours" valeur={lignesProjets.length} detail="Programmes et projets actifs" bande="#4a7c2f" />
        <KPI
          libelle="Projets en retard"
          valeur={enRetard}
          detail={`${surveiller} à surveiller`}
          bande={enRetard > 0 ? "#c0392b" : "#6aaf42"}
        />
        <KPI
          libelle="Sous-activités à valider"
          valeur={aValiderSA}
          detail={aValiderSA > 0 ? `En attente depuis ${plusAncienneSA} j` : "Aucune en attente"}
          bande={aValiderSA > 0 ? "#c9932a" : "#6aaf42"}
        />
        <KPI
          libelle="Budget consommé"
          valeur={`${Math.round(tauxGlobal)} %`}
          detail={`${montant(depense)} sur ${montant(budget)}`}
          bande="#6aaf42"
        />
      </div>

      <div className="grid gap-3.5 lg:grid-cols-2">
        <Panneau
          titre="Bénéficiaires par projet"
          droite={
            <span className="flex gap-3 text-xs text-[#5b6678]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#4a7c2f]" />
                Femmes
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#c9932a]" />
                Hommes
              </span>
            </span>
          }
        >
          {chargeActivites ? (
            <Vide>Chargement…</Vide>
          ) : beneficiaires === 0 ? (
            <Vide>Aucun bénéficiaire enregistré.</Vide>
          ) : (
            <>
              <div className="flex h-44 items-end gap-4 border-b border-[#eef0f4] px-2">
                {lignesProjets.map((l) => {
                  const h = (n) => `${(n / maxBenef) * 100}%`;
                  return (
                    <div key={l.projet.id} className="flex h-full flex-1 flex-col justify-end">
                      <div className="flex h-full items-end justify-center gap-1">
                        <span className="w-1/3 rounded-t bg-[#4a7c2f]" style={{ height: h(l.femmes) }} />
                        <span className="w-1/3 rounded-t bg-[#c9932a]" style={{ height: h(Math.max(0, l.beneficiaires - l.femmes)) }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-4 px-2">
                {lignesProjets.map((l) => (
                  <p key={l.projet.id} className="flex-1 truncate text-center text-xs text-[#5b6678]" title={l.projet.titre}>
                    {l.projet.titre.split(" ")[0]}
                  </p>
                ))}
              </div>
              <p className="text-xs text-[#5b6678]">
                Total : {nombre(beneficiaires)} · {nombre(femmes)} femmes · {nombre(hommes)} hommes
              </p>
            </>
          )}
        </Panneau>

        <Panneau titre="Indicateurs clés, cible et atteint">
          {chargeActivites ? (
            <Vide>Chargement…</Vide>
          ) : indicateursProjets.length === 0 ? (
            <Vide>Aucun indicateur.</Vide>
          ) : (
            <ul className="flex flex-col gap-3.5">
              {indicateursProjets.slice(0, 8).map((i) => {
                const cible = Number(i.valeurCible) || 0;
                const atteint = Number(i.valeurAtteinte) || 0;
                const taux = cible > 0 ? Math.min(100, (atteint / cible) * 100) : 0;
                const couleur = taux >= 75 ? "#4a7c2f" : taux >= 50 ? "#c9932a" : "#c0392b";
                return (
                  <li key={i.id}>
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-[#1a1a1a]">{i.libelle}</span>
                      <span className="shrink-0 font-semibold tabular-nums text-[#1a1a1a]">
                        {nombre(atteint)} / {nombre(cible)} {i.unite ?? ""}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-[#eef0f4]">
                      <span className="block h-full rounded-full" style={{ width: `${taux}%`, background: couleur }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panneau>
      </div>

      <PortefeuilleRP lignesProjets={lignesProjets} chargement={chargeProjets || chargeActivites} />

      <div className="grid gap-3.5 lg:grid-cols-2">
        <Panneau
          titre="Localités bénéficiaires"
          droite={<span className="text-xs text-[#5b6678]">{localites.length} périmètres localisés</span>}
        >
          {perimetres.isLoading ? (
            <Vide>Chargement…</Vide>
          ) : localites.length === 0 ? (
            <Vide>Aucune localité enregistrée.</Vide>
          ) : (
            <Suspense fallback={<Vide>Chargement de la carte…</Vide>}>
              <CartePerimetres perimetres={localites} />
            </Suspense>
          )}
        </Panneau>
      </div>
    </div>
  );
}
