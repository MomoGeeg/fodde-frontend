import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "@/api/axios";
import { usePortefeuille } from "./portefeuille";
import PortefeuilleRP from "./PortefeuilleRP";

// ─────────────────────────────────────────────────────────────────────────────
// Tableau de bord du responsable des programmes, selon la maquette RP : avancement
// et bénéficiaires des projets en cours, portefeuille, localités et indicateurs clés.
// Pas encore affichés, faute de données : sous-activités à valider (statut de
// validation à créer), rapports aux bailleurs (table à créer).
// ─────────────────────────────────────────────────────────────────────────────

const Panneau = ({ titre, children }) => (
  <section className="flex flex-col gap-3 rounded-xl border border-[#e5e7eb] bg-white p-4">
    <h2 className="text-base font-semibold text-[#1a1a1a]">{titre}</h2>
    {children}
  </section>
);

const pct = (n) => (n == null ? "Sans donnée" : `${Math.round(n)} %`);
const nombre = (n) => new Intl.NumberFormat("fr-FR").format(n ?? 0);

export default function TableauDeBordRP() {
  const { lignesProjets, chargeProjets, indicateursProjets, chargeActivites } = usePortefeuille();

  const perimetres = useQuery({
    queryKey: ["perimetres", "carte"],
    queryFn: () => api.get("/api/perimetres/carte").then((r) => (Array.isArray(r.data) ? r.data : [])),
    staleTime: 60_000,
  });

  const enCours = new Set(lignesProjets.map((l) => l.projet.id));
  const localites = (perimetres.data ?? []).filter((p) => enCours.has(p.projetId));
  const localitesParProjet = (id) => localites.filter((p) => p.projetId === id).length;

  const beneficiaires = lignesProjets.reduce((s, l) => s + l.beneficiaires, 0);
  const femmes = lignesProjets.reduce((s, l) => s + l.femmes, 0);
  const hommes = Math.max(0, beneficiaires - femmes);
  const maxBeneficiaires = Math.max(1, ...lignesProjets.map((l) => l.beneficiaires));

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex justify-end">
        <Link to="/projets/nouveau" className="rounded-lg bg-[#4a7c2f] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#3d6726]">
          + Nouveau projet
        </Link>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-2">
        <Panneau titre="Avancement réel et attendu">
          {chargeProjets || chargeActivites ? (
            <p className="text-sm text-[#5b6678]">Chargement…</p>
          ) : lignesProjets.length === 0 ? (
            <p className="text-sm text-[#5b6678]">Aucun projet en cours.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {lignesProjets.map((l) => (
                <li key={l.projet.id}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate text-[#1a1a1a]">{l.projet.titre}</span>
                    <span className="shrink-0 tabular-nums text-xs text-[#5b6678]">
                      {pct(l.reel)} réel · {pct(l.attendu)} attendu
                    </span>
                  </div>
                  <div className="relative mt-1.5 h-2 rounded-full bg-[#eef0f4]">
                    <span className="absolute inset-y-0 left-0 rounded-full bg-[#4a7c2f]" style={{ width: `${l.reel ?? 0}%` }} />
                    {l.attendu != null && (
                      <span className="absolute -top-1 h-4 w-0.5 bg-[#c9932a]" style={{ left: `${l.attendu}%` }} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panneau>

        <Panneau titre="Bénéficiaires par projet">
          {chargeActivites ? (
            <p className="text-sm text-[#5b6678]">Chargement…</p>
          ) : beneficiaires === 0 ? (
            <p className="text-sm text-[#5b6678]">Aucun bénéficiaire enregistré.</p>
          ) : (
            <>
              <ul className="flex flex-col gap-3">
                {lignesProjets.map((l) => (
                  <li key={l.projet.id}>
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="truncate text-[#1a1a1a]">{l.projet.titre}</span>
                      <span className="shrink-0 tabular-nums text-xs text-[#5b6678]">{nombre(l.beneficiaires)}</span>
                    </div>
                    <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-[#eef0f4]" style={{ width: `${(l.beneficiaires / maxBeneficiaires) * 100}%` }}>
                      <span className="h-full bg-[#4a7c2f]" style={{ width: `${l.beneficiaires ? (l.femmes / l.beneficiaires) * 100 : 0}%` }} />
                      <span className="h-full flex-1 bg-[#c9932a]" />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="flex flex-wrap gap-3.5 text-xs text-[#5b6678]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#4a7c2f]" />
                  Femmes : {nombre(femmes)}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#c9932a]" />
                  Hommes : {nombre(hommes)}
                </span>
                <span>Total : {nombre(beneficiaires)}</span>
              </p>
            </>
          )}
        </Panneau>
      </div>

      <PortefeuilleRP lignesProjets={lignesProjets} chargement={chargeProjets || chargeActivites} />

      <div className="grid gap-3.5 lg:grid-cols-2">
        <Panneau titre={`Localités bénéficiaires${localites.length ? ` (${localites.length})` : ""}`}>
          {perimetres.isLoading ? (
            <p className="text-sm text-[#5b6678]">Chargement…</p>
          ) : localites.length === 0 ? (
            <p className="text-sm text-[#5b6678]">Aucune localité enregistrée.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-[#f0f2f6]">
              {lignesProjets.map((l) => (
                <li key={l.projet.id} className="flex justify-between py-2 text-sm">
                  <span className="truncate text-[#1a1a1a]">{l.projet.titre}</span>
                  <span className="tabular-nums text-[#5b6678]">{localitesParProjet(l.projet.id)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panneau>

        <Panneau titre="Indicateurs clés (cible et atteint)">
          {chargeActivites ? (
            <p className="text-sm text-[#5b6678]">Chargement…</p>
          ) : indicateursProjets.length === 0 ? (
            <p className="text-sm text-[#5b6678]">Aucun indicateur.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {indicateursProjets.slice(0, 8).map((i) => {
                const taux = Number(i.valeurCible) > 0 ? Math.min(100, (Number(i.valeurAtteinte) / Number(i.valeurCible)) * 100) : 0;
                return (
                  <li key={i.id}>
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="truncate text-[#1a1a1a]">{i.libelle}</span>
                      <span className="shrink-0 tabular-nums text-xs text-[#5b6678]">
                        {nombre(Number(i.valeurAtteinte))} / {nombre(Number(i.valeurCible))}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-[#eef0f4]">
                      <span className="block h-full rounded-full bg-[#4a7c2f]" style={{ width: `${taux}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panneau>
      </div>
    </div>
  );
}
