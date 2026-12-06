import { Link, useNavigate, useParams } from "react-router-dom";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import api from "@/api/axios";
import { FORMATS_ACCEPTES, deposerFichier, useCreerDocument, verifierFichier } from "@/api/documents.api";
import {
  DOMAINES_PROGRAMME,
  useEnregistrerProgramme,
  usePersonnesCoordination,
  useProgramme,
} from "@/api/programmes";
import { messageErreur } from "@/lib/erreurs";
import { BOUTON_PRINCIPAL, BOUTON_SECONDAIRE, CARTE, CHAMP, CHAMP_LECTURE, ETIQUETTE, GRILLE, TEXTE, TITRE_SECTION, dureeEnMois } from "./styleFormulaire";

// Maquette « Nouveau programme » : un programme n'a ni bailleur ni budget, ce sont ses projets qui les portent.
const ZONES = ["Kolda", "Sédhiou", "Ziguinchor"];
const STATUTS = [
  ["BROUILLON", "En préparation"],
  ["EN_COURS", "En cours"],
  ["SUSPENDU", "Suspendu"],
  ["CLOTURE", "Clôturé"],
];

const VIDE = {
  titre: "",
  description: "",
  objectifGeneral: "",
  domaines: [],
  objectifs: ["", ""],
  dateDebut: "",
  dateFin: "",
  zones: [],
  coordinateurId: "",
  statut: "BROUILLON",
};

function versForm(p) {
  return {
    titre: p.titre ?? "",
    description: p.description ?? "",
    objectifGeneral: p.objectifGeneral ?? "",
    domaines: p.domaines ?? [],
    objectifs: p.objectifs?.length ? p.objectifs : [""],
    dateDebut: p.dateDebut ?? "",
    dateFin: p.dateFin ?? "",
    zones: p.zones ?? [],
    coordinateurId: p.coordinateurId ?? "",
    statut: p.statut ?? "BROUILLON",
  };
}

function Erreur({ msg }) {
  return msg ? <p className="mt-1 text-xs text-[#c0392b]">{msg}</p> : null;
}

function Formulaire({ id, initial, code }) {
  const navigate = useNavigate();
  const [f, setF] = useState(initial);
  const [erreurs, setErreurs] = useState({});
  const [note, setNote] = useState(null);
  const entreeNote = useRef(null);
  const cloture = initial.statut === "CLOTURE";
  const enregistrer = useEnregistrerProgramme(id);
  const creerDocument = useCreerDocument();
  const { data: coordinateurs = [] } = usePersonnesCoordination();

  const maj = (champ) => (e) => setF((v) => ({ ...v, [champ]: e.target.value }));
  const duree = dureeEnMois(f.dateDebut, f.dateFin);
  const basculerDomaine = (d) =>
    setF((v) => ({ ...v, domaines: v.domaines.includes(d) ? v.domaines.filter((x) => x !== d) : [...v.domaines, d] }));
  const majObjectif = (i, valeur) => setF((v) => ({ ...v, objectifs: v.objectifs.map((o, k) => (k === i ? valeur : o)) }));

  const choisirNote = (fichier) => {
    if (!fichier) return;
    const erreur = verifierFichier(fichier);
    if (erreur) return toast.error(erreur);
    setNote(fichier);
  };

  const valider = () => {
    const e = {};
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
    if (cloture || !valider()) return;
    try {
      const programme = await enregistrer.mutateAsync({
        titre: f.titre.trim(),
        description: f.description.trim() || null,
        objectifGeneral: f.objectifGeneral.trim(),
        domaines: f.domaines,
        objectifs: f.objectifs.map((o) => o.trim()).filter(Boolean),
        zones: f.zones,
        coordinateurId: f.coordinateurId,
        dateDebut: f.dateDebut,
        dateFin: f.dateFin,
        statut: f.statut,
      });
      if (note) {
        try {
          const doc = await creerDocument.mutateAsync({
            titre: `Note conceptuelle ${programme.code}`,
            description: programme.titre,
            typeDocument: "AUTRE",
            categorie: "Note conceptuelle",
          });
          await deposerFichier(doc.id, note);
        } catch (err) {
          toast.error(messageErreur(err, "La note conceptuelle n'a pas pu être déposée"));
        }
      }
      toast.success("Programme enregistré");
      navigate("/projets");
    } catch (err) {
      toast.error(messageErreur(err, "Enregistrement impossible"));
    }
  };

  const statuts = initial.statut === "EN_VALIDATION" ? [["EN_VALIDATION", "En validation"], ...STATUTS] : STATUTS;

  return (
    <form id="fiche-programme" onSubmit={soumettre} className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,298px)]">
      <fieldset disabled={cloture} className="contents">
        <div className="space-y-4">
          <section className={CARTE}>
            <h2 className={TITRE_SECTION}>1. Identification</h2>
            <div className={GRILLE}>
              <div>
                <label className={ETIQUETTE} htmlFor="code">Code</label>
                <input id="code" value={code} readOnly className={CHAMP_LECTURE} />
              </div>
              <div className="sm:col-span-2">
                <label className={ETIQUETTE} htmlFor="titre">Nom du programme *</label>
                <input id="titre" value={f.titre} onChange={maj("titre")} placeholder="Ex. Résilience des exploitations familiales" maxLength={300} className={CHAMP} />
                <Erreur msg={erreurs.titre} />
              </div>
            </div>

            <div>
              <p className={ETIQUETTE}>Domaines d'intervention * (un ou plusieurs)</p>
              <div className="flex flex-wrap gap-2">
                {DOMAINES_PROGRAMME.map((d) => {
                  const coche = f.domaines.includes(d);
                  return (
                    <label
                      key={d}
                      className={`flex h-10 cursor-pointer items-center gap-2 rounded-[20px] border px-3.5 text-[13px] ${
                        coche ? "border-[#4a7c2f] bg-[#e8f2e1] font-semibold text-[#3d6726]" : "border-[#d6dce5] bg-white text-[#1a1a1a]"
                      }`}
                    >
                      <input type="checkbox" checked={coche} onChange={() => basculerDomaine(d)} className="h-4 w-4 accent-[#4a7c2f]" />
                      {d}
                    </label>
                  );
                })}
              </div>
              <Erreur msg={erreurs.domaines} />
            </div>

            <div>
              <label className={ETIQUETTE} htmlFor="description">Description</label>
              <textarea id="description" value={f.description} onChange={maj("description")} rows={3} placeholder="Contexte, problématique, population ciblée…" className={TEXTE} />
            </div>
          </section>

          <section className={CARTE}>
            <h2 className={TITRE_SECTION}>2. Objectifs</h2>
            <div>
              <label className={ETIQUETTE} htmlFor="objectifGeneral">Objectif général *</label>
              <textarea id="objectifGeneral" value={f.objectifGeneral} onChange={maj("objectifGeneral")} rows={2} placeholder="Ce que le programme veut changer à long terme" className={TEXTE} />
              <Erreur msg={erreurs.objectifGeneral} />
            </div>
            <div>
              <p className={ETIQUETTE}>Objectifs spécifiques *</p>
              <div className="space-y-2">
                {f.objectifs.map((o, i) => (
                  <div key={i} className="flex items-center">
                    <span className="w-11 shrink-0 text-xs font-bold text-[#5b6678]">OS{i + 1}</span>
                    <input value={o} onChange={(e) => majObjectif(i, e.target.value)} aria-label={`Objectif spécifique ${i + 1}`} className={CHAMP} />
                  </div>
                ))}
              </div>
              <Erreur msg={erreurs.objectifs} />
              <button
                type="button"
                onClick={() => setF((v) => ({ ...v, objectifs: [...v.objectifs, ""] }))}
                className="mt-2.5 h-9 rounded-lg border border-dashed border-[#9fb0c7] bg-white px-3 text-[13px] font-bold text-[#1a1a1a] hover:bg-[#f6f8fb]"
              >
                + Ajouter un objectif spécifique
              </button>
            </div>
          </section>

          <section className={CARTE}>
            <h2 className={TITRE_SECTION}>3. Période et zone</h2>
            <div className={GRILLE}>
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
                <label className={ETIQUETTE} htmlFor="duree">Durée</label>
                <input id="duree" readOnly value={duree ? `${duree} mois` : ""} className={CHAMP_LECTURE} />
              </div>
            </div>
            <div>
              <label className={ETIQUETTE} htmlFor="zones">Zone d'intervention (antennes / départements)</label>
              <select
                id="zones"
                multiple
                value={f.zones}
                onChange={(e) => setF((v) => ({ ...v, zones: [...e.target.selectedOptions].map((o) => o.value) }))}
                className="block h-16 w-full rounded-lg border border-[#d6dce5] bg-white px-1 py-1 text-sm text-[#1a1a1a]"
              >
                {ZONES.map((z) => (
                  <option key={z} value={z}>{z}</option>
                ))}
              </select>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className={CARTE}>
            <h2 className={TITRE_SECTION}>Pilotage</h2>
            <div>
              <label className={ETIQUETTE} htmlFor="coordinateur">Coordinateur du programme *</label>
              <select id="coordinateur" value={f.coordinateurId} onChange={maj("coordinateurId")} className={CHAMP}>
                <option value="" />
                {coordinateurs.map((p) => (
                  <option key={p.id} value={p.id}>{`${p.prenom ?? ""} ${p.nom ?? ""}`.trim()}</option>
                ))}
              </select>
              <Erreur msg={erreurs.coordinateurId} />
            </div>
            <div>
              <label className={ETIQUETTE} htmlFor="statut">Statut</label>
              <select id="statut" value={f.statut} onChange={maj("statut")} className={CHAMP}>
                {statuts.map(([cle, libelle]) => (
                  <option key={cle} value={cle} disabled={cle === "EN_VALIDATION"}>{libelle}</option>
                ))}
              </select>
            </div>
          </section>

          <section className={CARTE}>
            <h2 className={TITRE_SECTION}>Documents</h2>
            <div
              role="button"
              tabIndex={0}
              onClick={() => entreeNote.current?.click()}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && entreeNote.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                choisirNote(e.dataTransfer.files?.[0]);
              }}
              className="cursor-pointer rounded-[10px] border-2 border-dashed border-[#c9d3e1] px-4 py-4 text-center text-[13px] text-[#5b6678]"
            >
              {note ? note.name : "Déposer la note conceptuelle"}
              <span className="block font-bold text-[#4a7c2f]">Parcourir</span>
              <input ref={entreeNote} type="file" accept={FORMATS_ACCEPTES} className="hidden" onChange={(e) => choisirNote(e.target.files?.[0])} />
            </div>
          </section>
        </div>
      </fieldset>
    </form>
  );
}

/** Fiche programme : création (/projets/programmes/nouveau) ou modification (/projets/programmes/:id/modifier). */
export default function ProgrammeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: programme, isLoading, error } = useProgramme(id);
  const annee = new Date().getFullYear();
  const { data: prochain } = useQuery({
    queryKey: ["programmes", "prochain-code", annee],
    queryFn: () => api.get("/api/programmes/prochain-code", { params: { annee } }).then((r) => r.data.code),
    enabled: !id,
  });

  if (id && isLoading) return <p className="text-sm text-[#5b6678]">Chargement…</p>;
  if (id && error) return <p className="text-sm text-[#c0392b]">Programme introuvable.</p>;
  const titre = id ? programme?.titre : "Nouveau programme";

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] text-[#5b6678]">
            <Link to="/projets" className="text-[#4a7c2f] underline">Programmes</Link> › {titre}
          </p>
          <h1 className="text-[28px] font-bold leading-tight text-[#1a1a1a]">{titre}</h1>
        </div>
        <div className="flex items-end gap-2">
          <button type="button" onClick={() => navigate("/projets")} className={BOUTON_SECONDAIRE}>
            {programme?.statut === "CLOTURE" ? "Retour" : "Annuler"}
          </button>
          {programme?.statut !== "CLOTURE" && (
            <button type="submit" form="fiche-programme" className={BOUTON_PRINCIPAL}>
              {id && programme?.statut === "EN_COURS" ? "Soumettre la modification" : "Enregistrer le programme"}
            </button>
          )}
        </div>
      </header>

      <Formulaire
        key={id ? programme?.id : "nouveau"}
        id={id}
        initial={id ? versForm(programme) : VIDE}
        code={id ? programme?.code ?? "" : prochain ?? ""}
      />
    </div>
  );
}
