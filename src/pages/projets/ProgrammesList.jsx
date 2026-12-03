import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useBailleurs } from "@/api/bailleurs";
import { useProjets } from "@/api/budgets";
import { DOMAINES_PROGRAMME, STATUTS_PROGRAMME, usePersonnesCoordination, useProgrammes } from "@/api/programmes";
import { montant } from "@/lib/format";
import BarreProgres from "@/components/shared/BarreProgres";
import { avancementReel, consommation, useIndicateursDesProjets } from "@/lib/avancement";

// Maquette RP_Programmes : recherche, filtres, cartes par programme.

const CARTE = "flex flex-col rounded-xl border border-[#e5e7eb] bg-white p-5";
const CHAMP = "mt-1.5 w-full rounded-lg border border-[#d6dce5] bg-white px-3 py-2 text-sm text-[#1a1a1a] focus:border-[#4a7c2f] focus:outline-none focus:ring-1 focus:ring-[#4a7c2f]";
const ETIQUETTE = "block text-[13px] font-medium text-[#5b6678]";

const PASTILLE = {
  BROUILLON: "bg-[#eef0f4] text-[#4d5649]",
  EN_VALIDATION: "bg-[#fdf0e1] text-[#8a4b0f]",
  EN_COURS: "bg-[#e8f2e1] text-[#3d6726]",
  CLOTURE: "bg-[#eef0f4] text-[#4d5649]",
};

const annees = (p) => {
  if (!p.dateDebut || !p.dateFin) return "Non renseignée";
  const d = p.dateDebut.slice(0, 4);
  const f = p.dateFin.slice(0, 4);
  return d === f ? d : `${d}–${f}`;
};

function Carte({ programme, nomCoordinateur, nomsBailleurs, avancement, consomme }) {
  const navigate = useNavigate();
  const statut = STATUTS_PROGRAMME[programme.statut];
  return (
    <article className={CARTE}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs text-[#5b6678]">
          {programme.code}
          {programme.domaines?.length > 0 && ` · ${programme.domaines.join(" · ")}`}
        </p>
        {statut && (
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${PASTILLE[programme.statut]}`}>
            {statut.libelle}
          </span>
        )}
      </div>
      <h2 className="mt-2 text-lg font-semibold leading-snug text-[#1a1a1a]">{programme.titre}</h2>

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
        <div>
          <dt className="text-[13px] text-[#5b6678]">Période</dt>
          <dd className="text-[#1a1a1a] tabular-nums">{annees(programme)}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-[#5b6678]">Budget total</dt>
          <dd className="text-[#1a1a1a] tabular-nums">{programme.montantFinance > 0 ? montant(programme.montantFinance) : "À définir"}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-[#5b6678]">Projets</dt>
          <dd className="text-[#1a1a1a]">{programme.nombreDeProjets} {programme.nombreDeProjets > 1 ? "projets" : "projet"}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-[#5b6678]">Bailleurs</dt>
          <dd className="text-[#1a1a1a]">{nomsBailleurs.length ? nomsBailleurs.join(", ") : "À identifier"}</dd>
        </div>
      </dl>

      <div className="mt-5 space-y-3 text-sm">
        <div>
          <div className="flex justify-between">
            <span className="text-[#5b6678]">Avancement</span>
            <span className="font-semibold tabular-nums text-[#1a1a1a]">{avancement == null ? "Non renseigné" : `${Math.round(avancement)} %`}</span>
          </div>
          <div className="mt-1.5"><BarreProgres valeur={avancement} largeur="min-w-0" /></div>
        </div>
        <div>
          <div className="flex justify-between">
            <span className="text-[#5b6678]">Budget consommé</span>
            <span className="font-semibold tabular-nums text-[#1a1a1a]">{consomme == null ? "Non renseigné" : `${Math.round(consomme)} %`}</span>
          </div>
          <div className="mt-1.5"><BarreProgres valeur={consomme} couleur="#c9932a" largeur="min-w-0" /></div>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#f0f2f6] pt-4 text-sm">
        <span className="text-[#5b6678]">Coordination : {nomCoordinateur ?? "Non désignée"}</span>
        <button onClick={() => navigate(`/projets/programmes/${programme.id}`)} className="shrink-0 font-semibold text-[#3d6726] hover:underline">
          Ouvrir la fiche
        </button>
      </div>
    </article>
  );
}

/** Onglet Programmes : recherche, filtres par domaine et statut, cartes par programme. */
export default function ProgrammesList({ peutCreer }) {
  const navigate = useNavigate();
  const { data: programmes = [], isLoading, error } = useProgrammes();
  const { data: bailleurs = [] } = useBailleurs();
  const { data: coordinateurs = [] } = usePersonnesCoordination();
  const { data: projets = [] } = useProjets();
  const indicateursProjets = useIndicateursDesProjets(projets);
  const [recherche, setRecherche] = useState("");
  const [domaine, setDomaine] = useState("");
  const [statut, setStatut] = useState("");

  const nomsBailleurs = useMemo(() => {
    const parId = new Map(bailleurs.map((b) => [b.id, b.sigle ?? b.nom]));
    return (p) => [...new Set((p.financements ?? []).map((f) => parId.get(f.bailleurId)).filter(Boolean))];
  }, [bailleurs]);

  const nomCoordinateur = (id) => {
    const p = coordinateurs.find((c) => c.id === id);
    return p ? `${p.prenom ?? ""} ${p.nom ?? ""}`.trim() : null;
  };

  // Avancement du programme : moyenne des avancements de ses projets ; consommation : dépenses sur budget.
  const metriques = (programme) => {
    const rattaches = projets.map((pr, i) => ({ pr, indicateurs: indicateursProjets[i]?.data ?? [] })).filter((x) => x.pr.programmeId === programme.id);
    const avancements = rattaches.map((x) => avancementReel(x.indicateurs)).filter((v) => v != null);
    const budget = rattaches.reduce((s, x) => s + (Number(x.pr.budgetTotal) || 0), 0);
    const depense = rattaches.reduce((s, x) => s + (Number(x.pr.montantDepense) || 0), 0);
    return {
      avancement: avancements.length ? avancements.reduce((s, v) => s + v, 0) / avancements.length : null,
      consomme: consommation(depense, budget),
    };
  };

  const visibles = programmes.filter((p) => {
    const texte = recherche.trim().toLowerCase();
    const correspond = !texte || p.titre.toLowerCase().includes(texte) || (p.domaines ?? []).some((d) => d.toLowerCase().includes(texte));
    return correspond && (!domaine || (p.domaines ?? []).includes(domaine)) && (!statut || p.statut === statut);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid w-full gap-3 rounded-xl border border-[#e5e7eb] bg-white p-4 sm:grid-cols-[2fr_1fr_1fr]">
          <div>
            <label className={ETIQUETTE} htmlFor="recherche">Rechercher</label>
            <input id="recherche" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Nom du programme, domaine…" className={CHAMP} />
          </div>
          <div>
            <label className={ETIQUETTE} htmlFor="domaine">Domaine</label>
            <select id="domaine" value={domaine} onChange={(e) => setDomaine(e.target.value)} className={CHAMP}>
              <option value="">Tous</option>
              {DOMAINES_PROGRAMME.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={ETIQUETTE} htmlFor="statut">Statut</label>
            <select id="statut" value={statut} onChange={(e) => setStatut(e.target.value)} className={CHAMP}>
              <option value="">Tous</option>
              {Object.entries(STATUTS_PROGRAMME).map(([cle, s]) => (
                <option key={cle} value={cle}>{s.libelle}</option>
              ))}
            </select>
          </div>
        </div>
        {peutCreer && (
          <button onClick={() => navigate("/projets/programmes/nouveau")} className="flex items-center gap-1.5 rounded-lg bg-[#4a7c2f] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3d6726]">
            <Plus size={15} /> Nouveau programme
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-[#5b6678]">Chargement…</p>
      ) : error ? (
        <p className="text-sm text-[#c0392b]">Impossible de charger les programmes.</p>
      ) : visibles.length === 0 ? (
        <p className="text-sm text-[#5b6678]">Aucun programme.</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibles.map((p) => (
            <Carte key={p.id} programme={p} nomCoordinateur={nomCoordinateur(p.coordinateurId)} nomsBailleurs={nomsBailleurs(p)} {...metriques(p)} />
          ))}
        </div>
      )}
    </div>
  );
}
