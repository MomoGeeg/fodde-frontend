import { Link, useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { useBailleurs } from "@/api/bailleurs";
import { useProjets } from "@/api/budgets";
import {
  DOMAINES_PROGRAMME,
  STATUTS_PROGRAMME,
  useEnregistrerProgramme,
  useRattacherProjet,
  useRetirerProjet,
  usePersonnesCoordination,
  useProgramme,
} from "@/api/programmes";
import { messageErreur } from "@/lib/erreurs";
import { montant } from "@/lib/format";

// Maquette RP_ProgrammeFiche : mêmes sections, même ordre, même disposition.
const DOMAINES = DOMAINES_PROGRAMME;
const ZONES = ["Kolda", "Sédhiou", "Ziguinchor"];
const FONDS_PROPRES = "fonds";

const CARTE = "rounded-xl border border-[#e5e7eb] bg-white p-5";
const TITRE_SECTION = "text-base font-semibold text-[#1a1a1a]";
const ETIQUETTE = "block text-[13px] font-medium text-[#5b6678]";
const CHAMP =
  "mt-1.5 w-full rounded-lg border border-[#d6dce5] bg-white px-3 py-2 text-sm text-[#1a1a1a] placeholder:text-[#9aa3b2] focus:border-[#4a7c2f] focus:outline-none focus:ring-1 focus:ring-[#4a7c2f]";
const BOUTON_AJOUT =
  "flex items-center gap-1.5 rounded-lg border border-dashed border-[#4a7c2f] px-3 py-2 text-sm font-semibold text-[#3d6726] hover:bg-[#f1f7ec]";

const VIDE = {
  code: "",
  titre: "",
  description: "",
  objectifGeneral: "",
  domaines: [],
  objectifs: [""],
  dateDebut: "",
  dateFin: "",
  zones: [],
  financements: [{ type: "bailleur", bailleurId: "", convention: "", montant: "", format: "" }],
  coordinateurId: "",
  statut: "EN_PREPARATION",
};

/** Durée en mois, fin incluse : du 1er janvier au 31 décembre de trois ans font 36 mois. */
function dureeEnMois(debut, fin) {
  if (!debut || !fin) return null;
  const d = new Date(debut);
  const f = new Date(fin);
  const mois = (f.getFullYear() - d.getFullYear()) * 12 + (f.getMonth() - d.getMonth()) + 1;
  return mois > 0 ? mois : null;
}

function versForm(p) {
  return {
    code: p.code ?? "",
    titre: p.titre ?? "",
    description: p.description ?? "",
    objectifGeneral: p.objectifGeneral ?? "",
    domaines: p.domaines ?? [],
    objectifs: p.objectifs?.length ? p.objectifs : [""],
    dateDebut: p.dateDebut ?? "",
    dateFin: p.dateFin ?? "",
    zones: p.zones ?? [],
    financements: p.financements?.length
      ? p.financements.map((f) => ({
          type: f.bailleurId ? "bailleur" : "fonds",
          bailleurId: f.bailleurId ?? "",
          convention: f.numeroConvention ?? "",
          montant: f.montant?.toString() ?? "",
          format: f.formatRapport ?? "",
        }))
      : VIDE.financements,
    coordinateurId: p.coordinateurId ?? "",
    statut: p.statut ?? "EN_PREPARATION",
  };
}

function Erreur({ msg }) {
  return msg ? <p className="mt-1 text-xs text-[#c0392b]">{msg}</p> : null;
}

function Formulaire({ id, initial }) {
  const navigate = useNavigate();
  const [f, setF] = useState(initial);
  const [erreurs, setErreurs] = useState({});
  // Un programme clôturé se consulte seulement.
  const cloture = initial.statut === "CLOTURE";
  const enregistrer = useEnregistrerProgramme(id);
  const rattacher = useRattacherProjet();
  const retirer = useRetirerProjet();
  const [choixProjet, setChoixProjet] = useState("");
  const { data: bailleurs = [] } = useBailleurs();
  const { data: coordinateurs = [] } = usePersonnesCoordination();
  const { data: projets = [] } = useProjets();

  const maj = (champ) => (e) => setF((v) => ({ ...v, [champ]: e.target.value }));
  const duree = dureeEnMois(f.dateDebut, f.dateFin);
  const total = f.financements.reduce((s, l) => s + (Number(l.montant) || 0), 0);

  const basculerDomaine = (d) =>
    setF((v) => ({ ...v, domaines: v.domaines.includes(d) ? v.domaines.filter((x) => x !== d) : [...v.domaines, d] }));

  const majObjectif = (i, valeur) =>
    setF((v) => ({ ...v, objectifs: v.objectifs.map((o, k) => (k === i ? valeur : o)) }));
  const retirerObjectif = (i) => setF((v) => ({ ...v, objectifs: v.objectifs.filter((_, k) => k !== i) }));

  const majLigne = (i, champ, valeur) =>
    setF((v) => ({ ...v, financements: v.financements.map((l, k) => (k === i ? { ...l, [champ]: valeur } : l)) }));
  const retirerLigne = (i) => setF((v) => ({ ...v, financements: v.financements.filter((_, k) => k !== i) }));

  const valider = () => {
    const e = {};
    if (!f.code.trim()) e.code = "Le code est obligatoire";
    if (!f.titre.trim()) e.titre = "Le nom du programme est obligatoire";
    if (f.domaines.length === 0) e.domaines = "Choisissez au moins un domaine";
    if (!f.objectifGeneral.trim()) e.objectifGeneral = "L'objectif général est obligatoire";
    if (f.objectifs.every((o) => !o.trim())) e.objectifs = "Ajoutez au moins un objectif spécifique";
    if (!f.dateDebut) e.dateDebut = "La date de début est obligatoire";
    if (!f.dateFin) e.dateFin = "La date de fin est obligatoire";
    if (f.dateDebut && f.dateFin && f.dateFin < f.dateDebut) e.dateFin = "La fin ne peut pas précéder le début";
    if (!f.coordinateurId) e.coordinateurId = "Le coordinateur est obligatoire";
    setErreurs(e);
    return Object.keys(e).length === 0;
  };

  const soumettre = async (e) => {
    e.preventDefault();
    if (cloture) return;
    if (!valider()) return;
    const payload = {
      code: f.code.trim(),
      titre: f.titre.trim(),
      description: f.description.trim() || null,
      objectifGeneral: f.objectifGeneral.trim(),
      domaines: f.domaines,
      objectifs: f.objectifs.map((o) => o.trim()).filter(Boolean),
      zones: f.zones,
      financements: f.financements.map((l) => ({
        bailleurId: l.type === "bailleur" && l.bailleurId ? l.bailleurId : null,
        numeroConvention: l.type === "bailleur" ? l.convention.trim() || null : null,
        montant: Number(l.montant) || 0,
        formatRapport: l.type === "bailleur" ? l.format.trim() || null : null,
      })),
      coordinateurId: f.coordinateurId,
      statut: f.statut,
      dateDebut: f.dateDebut,
      dateFin: f.dateFin,
    };
    try {
      await enregistrer.mutateAsync(payload);
      toast.success("Programme enregistré");
      navigate("/projets");
    } catch (err) {
      toast.error(messageErreur(err, "Enregistrement impossible"));
    }
  };

  const projetsRattaches = projets.filter((p) => id && p.programmeId === id);
  const projetsDisponibles = projets.filter((p) => id && p.programmeId !== id);

  return (
    <form id="fiche-programme" onSubmit={soumettre} className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
      <fieldset disabled={cloture} className="contents">
      <div className="space-y-6">
        <section className={CARTE}>
          <h2 className={TITRE_SECTION}>1. Identification</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_2fr]">
            <div>
              <label className={ETIQUETTE} htmlFor="code">Code</label>
              <input id="code" value={f.code} onChange={maj("code")} maxLength={30} className={`${CHAMP} bg-[#f3f4f6]`} />
              <Erreur msg={erreurs.code} />
            </div>
            <div>
              <label className={ETIQUETTE} htmlFor="titre">Nom du programme *</label>
              <input
                id="titre"
                value={f.titre}
                onChange={maj("titre")}
                placeholder="Ex. Résilience des exploitations familiales"
                maxLength={300}
                className={CHAMP}
              />
              <Erreur msg={erreurs.titre} />
            </div>
          </div>

          <p className={`${ETIQUETTE} mt-4`}>Domaines d'intervention * (un ou plusieurs)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DOMAINES.map((d) => {
              const coche = f.domaines.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={coche}
                  onClick={() => basculerDomaine(d)}
                  className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm ${
                    coche ? "border-[#4a7c2f] bg-[#e8f2e1] font-medium text-[#3d6726]" : "border-[#d6dce5] bg-white text-[#1a1a1a]"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border ${
                      coche ? "border-[#4a7c2f] bg-[#4a7c2f] text-white" : "border-[#c3cad6] bg-white"
                    }`}
                  >
                    {coche && <Check size={12} />}
                  </span>
                  {d}
                </button>
              );
            })}
          </div>
          <Erreur msg={erreurs.domaines} />

          <div className="mt-4">
            <label className={ETIQUETTE} htmlFor="description">Description</label>
            <textarea
              id="description"
              value={f.description}
              onChange={maj("description")}
              rows={3}
              placeholder="Contexte, problématique, population ciblée…"
              className={CHAMP}
            />
          </div>
        </section>

        <section className={CARTE}>
          <h2 className={TITRE_SECTION}>2. Objectifs</h2>
          <div className="mt-4">
            <label className={ETIQUETTE} htmlFor="objectifGeneral">Objectif général *</label>
            <textarea
              id="objectifGeneral"
              value={f.objectifGeneral}
              onChange={maj("objectifGeneral")}
              rows={2}
              placeholder="Ce que le programme veut changer à long terme"
              className={CHAMP}
            />
            <Erreur msg={erreurs.objectifGeneral} />
          </div>

          <p className={`${ETIQUETTE} mt-4`}>Objectifs spécifiques *</p>
          <div className="mt-2 space-y-2">
            {f.objectifs.map((o, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="w-9 shrink-0 text-xs font-semibold text-[#5b6678]">OS{i + 1}</span>
                <input
                  value={o}
                  onChange={(e) => majObjectif(i, e.target.value)}
                  aria-label={`Objectif spécifique ${i + 1}`}
                  className={`${CHAMP} mt-0`}
                />
                {f.objectifs.length > 1 && (
                  <button type="button" onClick={() => retirerObjectif(i)} className="text-[#9aa3b2] hover:text-[#c0392b]" aria-label="Retirer cet objectif">
                    <X size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <Erreur msg={erreurs.objectifs} />
          <button type="button" onClick={() => setF((v) => ({ ...v, objectifs: [...v.objectifs, ""] }))} className={`${BOUTON_AJOUT} mt-3`}>
            <Plus size={14} /> Ajouter un objectif spécifique
          </button>
        </section>

        <section className={CARTE}>
          <h2 className={TITRE_SECTION}>3. Période et zone</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className={ETIQUETTE} htmlFor="dateDebut">Date de début *</label>
              <input id="dateDebut" type="date" value={f.dateDebut} onChange={maj("dateDebut")} className={CHAMP} />
              <Erreur msg={erreurs.dateDebut} />
            </div>
            <div>
              <label className={ETIQUETTE} htmlFor="dateFin">Date de fin *</label>
              <input id="dateFin" type="date" value={f.dateFin} onChange={maj("dateFin")} className={CHAMP} />
              <Erreur msg={erreurs.dateFin} />
            </div>
            <div>
              <p className={ETIQUETTE}>Durée</p>
              <div className="mt-1.5 rounded-lg border border-[#e5e7eb] bg-[#f5f6f8] px-3 py-2 text-sm text-[#1a1a1a] tabular-nums">
                {duree ? `${duree} mois` : "Non calculée"}
              </div>
            </div>
          </div>
          <div className="mt-4">
            <label className={ETIQUETTE} htmlFor="zones">Zone d'intervention (antennes ou départements)</label>
            <select
              id="zones"
              multiple
              value={f.zones}
              onChange={(e) => setF((v) => ({ ...v, zones: [...e.target.selectedOptions].map((o) => o.value) }))}
              className={`${CHAMP} h-28 [&>option:checked]:bg-[#d9dde3]`}
            >
              {ZONES.map((z) => (
                <option key={z} value={z} className="py-0.5">
                  {z}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className={CARTE}>
          <h2 className={TITRE_SECTION}>4. Financement</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-[#5b6678]">
                  <th className="pb-2 pr-3">Bailleur</th>
                  <th className="pb-2 pr-3">N° de convention</th>
                  <th className="pb-2 pr-3 text-right">Montant (FCFA)</th>
                  <th className="pb-2 pr-3">Format de rapport</th>
                  <th className="w-8 pb-2" />
                </tr>
              </thead>
              <tbody className="align-middle">
                {f.financements.map((l, i) => (
                  <tr key={i} className="border-t border-[#f0f2f6]">
                    <td className="py-2 pr-3">
                      <select
                        value={l.type === "fonds" ? FONDS_PROPRES : l.bailleurId}
                        onChange={(e) =>
                          e.target.value === FONDS_PROPRES
                            ? (majLigne(i, "type", "fonds"), majLigne(i, "bailleurId", ""))
                            : (majLigne(i, "type", "bailleur"), majLigne(i, "bailleurId", e.target.value))
                        }
                        aria-label="Bailleur"
                        className="w-full rounded-lg border border-[#d6dce5] px-2 py-2 text-sm"
                      >
                        <option value="">Choisir un bailleur</option>
                        {bailleurs.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.sigle ?? b.nom}
                          </option>
                        ))}
                        <option value={FONDS_PROPRES}>Fonds propres</option>
                      </select>
                    </td>
                    <td className="py-2 pr-3">
                      {l.type === "bailleur" ? (
                        <input value={l.convention} onChange={(e) => majLigne(i, "convention", e.target.value)} aria-label="N° de convention" className="w-full rounded-lg border border-[#d6dce5] px-2 py-2 text-sm" />
                      ) : (
                        <span className="text-[#9aa3b2]">-</span>
                      )}
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        value={l.montant}
                        onChange={(e) => majLigne(i, "montant", e.target.value.replace(/[^0-9]/g, ""))}
                        inputMode="numeric"
                        aria-label="Montant"
                        className="w-full rounded-lg border border-[#d6dce5] px-2 py-2 text-right text-sm tabular-nums"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      {l.type === "bailleur" ? (
                        <input value={l.format} onChange={(e) => majLigne(i, "format", e.target.value)} placeholder="Ex. Trimestriel" aria-label="Format de rapport" className="w-full rounded-lg border border-[#d6dce5] px-2 py-2 text-sm" />
                      ) : (
                        <span className="text-[#9aa3b2]">-</span>
                      )}
                    </td>
                    <td className="py-2">
                      {f.financements.length > 1 && (
                        <button type="button" onClick={() => retirerLigne(i)} className="text-[#9aa3b2] hover:text-[#c0392b]" aria-label="Retirer cette ligne">
                          <X size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => setF((v) => ({ ...v, financements: [...v.financements, { type: "bailleur", bailleurId: "", convention: "", montant: "", format: "" }] }))} className={BOUTON_AJOUT}>
              <Plus size={14} /> Ajouter un bailleur
            </button>
            <p className="text-sm font-semibold text-[#1a1a1a] tabular-nums">Budget total : {montant(total)}</p>
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className={CARTE}>
          <h2 className={TITRE_SECTION}>Pilotage</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className={ETIQUETTE} htmlFor="coordinateur">Coordinateur du programme *</label>
              <select id="coordinateur" value={f.coordinateurId} onChange={maj("coordinateurId")} className={CHAMP}>
                <option value="">Choisir</option>
                {coordinateurs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {`${p.prenom ?? ""} ${p.nom ?? ""}`.trim()}
                  </option>
                ))}
              </select>
              <Erreur msg={erreurs.coordinateurId} />
            </div>
            <div>
              <label className={ETIQUETTE} htmlFor="statut">Statut</label>
              <select id="statut" value={f.statut} onChange={maj("statut")} className={CHAMP}>
                {Object.entries(STATUTS_PROGRAMME).map(([cle, s]) => (
                  <option key={cle} value={cle}>
                    {s.libelle}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {id && (
          <section className={CARTE}>
            <h2 className={TITRE_SECTION}>Projets rattachés</h2>
            {projetsRattaches.length === 0 ? (
              <p className="mt-3 text-sm text-[#5b6678]">Aucun projet rattaché.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#f0f2f6] text-sm">
                {projetsRattaches.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                    <Link to={`/projets/${p.id}`} className="min-w-0 truncate text-[#1a1a1a] hover:text-[#4a7c2f]">
                      {p.titre}
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await retirer.mutateAsync({ programmeId: id, projetId: p.id });
                          toast.success("Projet retiré du programme");
                        } catch (err) {
                          toast.error(messageErreur(err, "Retrait impossible"));
                        }
                      }}
                      className="shrink-0 text-xs font-medium text-[#c0392b] hover:underline"
                    >
                      Retirer
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {projetsDisponibles.length > 0 && (
              <div className="mt-4 flex flex-col gap-2">
                <select value={choixProjet} onChange={(e) => setChoixProjet(e.target.value)} className={CHAMP}>
                  <option value="">Ajouter un projet</option>
                  {projetsDisponibles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.titre}{p.programmeId ? " (dans un autre programme)" : ""}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!choixProjet || rattacher.isPending}
                  onClick={async () => {
                    try {
                      await rattacher.mutateAsync({ programmeId: id, projetId: choixProjet });
                      toast.success("Projet ajouté au programme");
                      setChoixProjet("");
                    } catch (err) {
                      toast.error(messageErreur(err, "Ajout impossible"));
                    }
                  }}
                  className={BOUTON_AJOUT}
                >
                  <Plus size={14} /> Ajouter
                </button>
              </div>
            )}
          </section>
        )}
      </div>
      </fieldset>
    </form>
  );
}

/** Fiche programme : création (/projets/programmes/nouveau) ou modification (/projets/programmes/:id). */
export default function ProgrammeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: programme, isLoading, error } = useProgramme(id);

  if (id && isLoading) return <p className="text-sm text-[#5b6678]">Chargement…</p>;
  if (id && error) return <p className="text-sm text-[#c0392b]">Programme introuvable.</p>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[#4a7c2f]">
            <Link to="/projets" className="hover:underline">Programmes</Link>
            {" › "}
            {id ? programme?.titre : "Nouveau programme"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1a1a1a]">
            {id ? programme?.titre : "Nouveau programme"}
          </h1>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => navigate("/projets")} className="rounded-lg border border-[#d6dce5] bg-white px-4 py-2.5 text-sm font-medium text-[#1a1a1a] hover:bg-gray-50">
            {programme?.statut === "CLOTURE" ? "Retour" : "Annuler"}
          </button>
          {programme?.statut !== "CLOTURE" && (
            <button type="submit" form="fiche-programme" className="rounded-lg bg-[#4a7c2f] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3d6726]">
              {id && programme?.statut === "EN_COURS" ? "Soumettre la modification" : "Enregistrer le programme"}
            </button>
          )}
        </div>
      </header>

      <Formulaire key={id ? programme?.id : "nouveau"} id={id} initial={id ? versForm(programme) : VIDE} />
    </div>
  );
}
