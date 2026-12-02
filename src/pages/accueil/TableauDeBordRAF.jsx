import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import api from "@/api/axios";
import { Bloc, Carte, Vide } from "@/components/tableau/Blocs";
import BudgetsProjets from "@/components/tableau/BudgetsProjets";
import { montant } from "@/lib/format";
import { usePortefeuille } from "./portefeuille";
import TableauProjets from "./TableauProjets";

// ─────────────────────────────────────────────────────────────────────────────
// Accueil du RAF : ce qu'il doit valider, ses propres demandes, les avances à
// justifier, le budget de chaque projet et l'état des projets en cours.
// Même disposition que l'accueil du RP.
// ─────────────────────────────────────────────────────────────────────────────

export default function TableauDeBordRAF({ aTraiter = [], chargeATraiter = false, blocDemandes = null }) {
  const { chargeProjets, lignesProjets, actifs, termines } = usePortefeuille();

  const avances = useQuery({
    queryKey: ["accueil", "avances-non-justifiees"],
    queryFn: () =>
      api
        .get("/api/avances?justifiee=false")
        .then((r) => (Array.isArray(r.data) ? r.data : []))
        .catch(() => []),
    staleTime: 60_000,
  });
  const listeAvances = [...(avances.data ?? [])].sort((a, b) => b.joursEcoules - a.joursEcoules);
  const totalAValider = aTraiter.reduce((somme, t) => somme + t.nombre, 0);

  return (
    <div className="space-y-6">
      <section className="grille-cartes grid grid-cols-2 gap-3 md:grid-cols-3">
        <Carte libelle="Projets en cours" valeur={actifs.length} chargement={chargeProjets} />
        <Carte libelle="Projets terminés" valeur={termines.length} chargement={chargeProjets} />
        <Carte
          libelle="Avances non justifiées"
          valeur={listeAvances.length}
          chargement={avances.isLoading}
          alerte={listeAvances.length > 0}
          detail={
            listeAvances.length
              ? montant(listeAvances.reduce((somme, a) => somme + Number(a.montant ?? 0), 0))
              : undefined
          }
        />
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Bloc titre={`À valider${totalAValider ? ` (${totalAValider})` : ""}`}>
          {chargeATraiter ? (
            <Vide>Chargement…</Vide>
          ) : aTraiter.length ? (
            <ul className="divide-y divide-filet/70">
              {aTraiter.map((t) => (
                <li key={t.libelle}>
                  <Link to={t.lien} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-50">
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-2 text-xs font-semibold text-white tabular-nums">
                      {t.nombre}
                    </span>
                    <span className="flex-1 text-gray-800">{t.libelle}</span>
                    <ChevronRight size={16} className="text-gray-400" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Vide>Rien à valider.</Vide>
          )}
        </Bloc>
        {blocDemandes}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Bloc titre="Avances à justifier">
          {avances.isLoading ? (
            <Vide>Chargement…</Vide>
          ) : listeAvances.length ? (
            <ul className="divide-y divide-filet/70">
              {listeAvances.slice(0, 10).map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-gray-900">{a.beneficiaireNom}</span>
                    <span className="block truncate text-xs text-gray-500">
                      {a.projetCode}
                      {a.motif && ` · ${a.motif}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-gray-900 tabular-nums">{montant(a.montant)}</span>
                    <span className="block text-xs text-gray-500">il y a {a.joursEcoules} j</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Vide>Aucune avance à justifier.</Vide>
          )}
        </Bloc>
        <BudgetsProjets projets={lignesProjets.map((l) => l.projet)} chargement={chargeProjets} />
      </div>

      <TableauProjets lignesProjets={lignesProjets} chargement={chargeProjets} />
    </div>
  );
}
