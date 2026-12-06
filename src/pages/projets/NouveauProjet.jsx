import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api from "@/api/axios";
import { useBailleurs } from "@/api/bailleurs";
import { useProgrammes } from "@/api/programmes";
import { messageErreur } from "@/lib/erreurs";
import {
  BOUTON_GRISE,
  BOUTON_PRINCIPAL,
  BOUTON_SECONDAIRE,
  CARTE,
  CHAMP,
  CHAMP_LECTURE,
  ETIQUETTE,
  GRILLE,
  TEXTE,
  TITRE_SECTION,
  dureeEnMois,
} from "./styleFormulaire";

// Maquette « Nouveau projet » : le projet porte son programme, son bailleur, sa convention et son budget.
const FORMATS = ["Trimestriel", "Semestriel", "Annuel"];
const LIGNES = [
  ["PERSONNEL", "Personnel"],
  ["ACTIVITES", "Activités terrain"],
  ["EQUIPEMENT", "Équipements"],
  ["FONCTIONNEMENT", "Fonctionnement"],
];
const INDICATEUR_VIDE = { libelle: "", unite: "", reference: "", cible: "" };
const CHAMP_TABLEAU =
  "block h-[38px] w-full rounded-lg border border-[#d6dce5] bg-white px-2.5 text-[13px] text-[#1a1a1a] focus:border-[#4a7c2f] focus:outline-none";
const BOUTON_VERT =
  "h-9 rounded-lg border border-[#4a7c2f] bg-white px-3 text-[13px] font-bold text-[#3d6726] hover:bg-[#f1f7ec]";

const chiffres = (v) => String(v).replace(/[^\d]/g, "");
const espaces = (v) => (v ? new Intl.NumberFormat("fr-FR").format(Number(v)) : "");
const decimal = (v) => String(v).replace(",", ".").replace(/[^\d.]/g, "");
const nombre = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

const aUnObjectifAvecIndicateur = (objectifs) =>
  objectifs.some((o) => o.libelle.trim() && o.indicateurs.some((i) => i.libelle.trim()));

function Erreur({ msg }) {
  return msg ? <p className="mt-1 text-xs text-[#c0392b]">{msg}</p> : null;
}

export default function NouveauProjet() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const { data: programmes = [] } = useProgrammes();
  const { data: bailleurs = [] } = useBailleurs();
  const [f, setF] = useState({
    programmeId: params.get("programme") ?? "",
    titre: "",
    bailleur: "",
    numeroConvention: "",
    montantConvention: "",
    formatRapport: "",
    description: "",
    dateDebut: "",
    dateFin: "",
  });
  const [localites, setLocalites] = useState([]);
  const [saisieLocalite, setSaisieLocalite] = useState("");
  const [budget, setBudget] = useState({ PERSONNEL: "", ACTIVITES: "", EQUIPEMENT: "", FONCTIONNEMENT: "" });
  const [objectifs, setObjectifs] = useState([{ libelle: "", indicateurs: [] }]);
  const [erreurs, setErreurs] = useState({});

  const annee = f.dateDebut ? Number(f.dateDebut.slice(0, 4)) : new Date().getFullYear();
  const { data: code } = useQuery({
    queryKey: ["projets", "prochain-code", annee],
    queryFn: () => api.get("/api/projets/prochain-code", { params: { annee } }).then((r) => r.data.code),
  });

  const creer = useMutation({
    mutationFn: (corps) => api.post("/api/projets", corps).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projets"] });
      qc.invalidateQueries({ queryKey: ["programmes"] });
    },
  });

  const maj = (champ) => (e) => setF((v) => ({ ...v, [champ]: e.target.value }));
  const duree = dureeEnMois(f.dateDebut, f.dateFin);
  const total = LIGNES.reduce((s, [cle]) => s + (Number(budget[cle]) || 0), 0);
  const complet = aUnObjectifAvecIndicateur(objectifs);

  const ajouterLocalite = () => {
    const l = saisieLocalite.trim();
    if (l && !localites.includes(l)) setLocalites((v) => [...v, l]);
    setSaisieLocalite("");
  };
  const majObjectif = (i, changement) => setObjectifs((v) => v.map((o, k) => (k === i ? { ...o, ...changement } : o)));
  const majIndicateur = (i, j, champ, valeur) =>
    setObjectifs((v) =>
      v.map((o, k) => (k === i ? { ...o, indicateurs: o.indicateurs.map((x, m) => (m === j ? { ...x, [champ]: valeur } : x)) } : o)),
    );

  const valider = (brouillon) => {
    const e = {};
    if (!f.programmeId) e.programmeId = "Le programme est obligatoire";
    if (!f.titre.trim()) e.titre = "Le nom du projet est obligatoire";
    if (!f.dateDebut) e.dateDebut = "La date de début est obligatoire";
    if (!f.dateFin) e.dateFin = "La date de fin est obligatoire";
    else if (f.dateDebut && f.dateFin <= f.dateDebut) e.dateFin = "La fin doit suivre le début";
    if (f.montantConvention && total > Number(f.montantConvention)) e.budget = "Le budget alloué dépasse le montant de la convention";
    if (!brouillon) {
      if (!f.bailleur) e.bailleur = "Le bailleur est obligatoire";
      if (!f.numeroConvention.trim()) e.numeroConvention = "Le numéro de convention est obligatoire";
      if (!(Number(f.montantConvention) > 0)) e.montantConvention = "Le montant doit être supérieur à 0";
    }
    setErreurs(e);
    return Object.keys(e).length === 0;
  };

  const enregistrer = async (brouillon) => {
    if (!valider(brouillon)) return toast.error("Veuillez corriger les erreurs du formulaire");
    const montant = Number(f.montantConvention) || null;
    try {
      const projet = await creer.mutateAsync({
        titre: f.titre.trim(),
        description: f.description.trim() || null,
        programmeId: f.programmeId,
        bailleur: f.bailleur || null,
        numeroConvention: f.numeroConvention.trim() || null,
        montantConvention: montant,
        formatRapport: f.formatRapport || null,
        budgetTotal: montant ?? 0,
        devise: "XOF",
        dateDebut: f.dateDebut,
        dateFin: f.dateFin,
        localites,
        lignesBudget: LIGNES.map(([cle]) => ({ categorie: cle, montant: Number(budget[cle]) || 0 })),
        objectifs: objectifs.map((o) => ({
          libelle: o.libelle.trim(),
          indicateurs: o.indicateurs.map((i) => ({
            libelle: i.libelle.trim(),
            unite: i.unite.trim() || null,
            reference: nombre(i.reference),
            cible: nombre(i.cible),
          })),
        })),
        brouillon,
      });
      toast.success(brouillon ? "Brouillon enregistré" : "Projet créé");
      navigate(`/projets/${projet.id}`);
    } catch (err) {
      toast.error(messageErreur(err, "Le projet n'a pas pu être enregistré"));
    }
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] text-[#5b6678]">
            <Link to="/projets" className="text-[#4a7c2f] underline">Projets</Link> › Nouveau projet
          </p>
          <h1 className="text-[28px] font-bold leading-tight text-[#1a1a1a]">Nouveau projet</h1>
        </div>
        <div className="flex items-end gap-2">
          <button type="button" onClick={() => navigate("/projets")} className={BOUTON_SECONDAIRE}>
            Annuler
          </button>
          <button type="button" disabled={creer.isPending} onClick={() => enregistrer(true)} className={BOUTON_SECONDAIRE}>
            Enregistrer le brouillon
          </button>
          <button
            type="button"
            disabled={!complet || creer.isPending}
            onClick={() => enregistrer(false)}
            className={complet ? BOUTON_PRINCIPAL : BOUTON_GRISE}
          >
            Créer le projet
          </button>
        </div>
      </header>

      {!complet && (
        <p className="rounded-[10px] border border-[#f0c48f] bg-[#fdf0e1] px-3.5 py-3 text-[13px] font-semibold text-[#7a420c]">
          Il manque un objectif avec au moins un indicateur.
        </p>
      )}

      <section className={CARTE}>
        <h2 className={TITRE_SECTION}>1. Identification</h2>
        <div>
          <label className={ETIQUETTE} htmlFor="programme">Programme *</label>
          <select id="programme" value={f.programmeId} onChange={maj("programmeId")} className={CHAMP}>
            <option value="" />
            {programmes.map((p) => (
              <option key={p.id} value={p.id}>{`${p.code} ${p.titre}`}</option>
            ))}
          </select>
          <Erreur msg={erreurs.programmeId} />
        </div>
        <div className={GRILLE}>
          <div>
            <label className={ETIQUETTE} htmlFor="code">Code</label>
            <input id="code" readOnly value={code ?? ""} className={CHAMP_LECTURE} />
          </div>
          <div className="sm:col-span-2">
            <label className={ETIQUETTE} htmlFor="titre">Nom du projet *</label>
            <input id="titre" value={f.titre} onChange={maj("titre")} maxLength={300} className={CHAMP} />
            <Erreur msg={erreurs.titre} />
          </div>
          <div>
            <label className={ETIQUETTE} htmlFor="bailleur">Bailleur *</label>
            <select id="bailleur" value={f.bailleur} onChange={maj("bailleur")} className={CHAMP}>
              <option value="" />
              {bailleurs.map((b) => (
                <option key={b.id} value={b.nom}>{b.sigle || b.nom}</option>
              ))}
            </select>
            <Erreur msg={erreurs.bailleur} />
          </div>
          <div>
            <label className={ETIQUETTE} htmlFor="convention">N° de convention *</label>
            <input id="convention" value={f.numeroConvention} onChange={maj("numeroConvention")} maxLength={100} className={CHAMP} />
            <Erreur msg={erreurs.numeroConvention} />
          </div>
          <div>
            <label className={ETIQUETTE} htmlFor="montant">Montant de la convention (FCFA) *</label>
            <input
              id="montant"
              inputMode="numeric"
              value={espaces(f.montantConvention)}
              onChange={(e) => setF((v) => ({ ...v, montantConvention: chiffres(e.target.value) }))}
              className={CHAMP}
            />
            <Erreur msg={erreurs.montantConvention} />
          </div>
          <div>
            <label className={ETIQUETTE} htmlFor="format">Format de rapport</label>
            <select id="format" value={f.formatRapport} onChange={maj("formatRapport")} className={CHAMP}>
              <option value="" />
              {FORMATS.map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={ETIQUETTE} htmlFor="description">Description</label>
          <textarea id="description" value={f.description} onChange={maj("description")} rows={3} placeholder="Problème visé, bénéficiaires, approche…" className={TEXTE} />
        </div>
      </section>

      <section className={CARTE}>
        <h2 className={TITRE_SECTION}>2. Période et localités</h2>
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
          <label className={ETIQUETTE} htmlFor="localite">Localités bénéficiaires</label>
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#d6dce5] bg-white p-2">
            {localites.map((l) => (
              <span key={l} className="inline-flex items-center gap-1 rounded-[14px] bg-[#e8f2e1] px-2.5 py-1 text-xs font-bold text-[#3d6726]">
                {l}
                <button type="button" onClick={() => setLocalites((v) => v.filter((x) => x !== l))} aria-label={`Retirer ${l}`} className="leading-none">
                  ×
                </button>
              </span>
            ))}
            <input
              id="localite"
              value={saisieLocalite}
              onChange={(e) => setSaisieLocalite(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  ajouterLocalite();
                }
              }}
              onBlur={ajouterLocalite}
              placeholder="Ajouter une localité…"
              className="min-w-[160px] flex-1 border-0 bg-transparent px-1 py-1 text-sm text-[#1a1a1a] placeholder:text-[#8a94a6] focus:outline-none"
            />
          </div>
        </div>
      </section>

      <section className={CARTE}>
        <h2 className={TITRE_SECTION}>3. Budget</h2>
        <div className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(160px,1fr))]">
          {LIGNES.map(([cle, libelle]) => (
            <div key={cle}>
              <label className={ETIQUETTE} htmlFor={`ligne-${cle}`}>{libelle}</label>
              <input
                id={`ligne-${cle}`}
                inputMode="numeric"
                value={espaces(budget[cle])}
                onChange={(e) => setBudget((v) => ({ ...v, [cle]: chiffres(e.target.value) }))}
                className={`${CHAMP} text-right tabular-nums`}
              />
            </div>
          ))}
        </div>
        <Erreur msg={erreurs.budget} />
        <p className="text-right text-sm font-bold text-[#1a1a1a] tabular-nums">
          Budget alloué : {new Intl.NumberFormat("fr-FR").format(total)} FCFA
        </p>
      </section>

      <section className={CARTE}>
        <h2 className={TITRE_SECTION}>4. Objectifs et indicateurs *</h2>
        {objectifs.map((o, i) => (
          <div key={i} className="space-y-3 rounded-[10px] border border-[#e8ecf2] p-3.5">
            <div>
              <label className={ETIQUETTE} htmlFor={`objectif-${i}`}>Objectif {i + 1}</label>
              <input id={`objectif-${i}`} value={o.libelle} onChange={(e) => majObjectif(i, { libelle: e.target.value })} className={CHAMP} />
            </div>
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-[13px] font-medium text-[#5b6678]">
                  <th className="px-1.5 pb-1.5 font-medium">Indicateur</th>
                  <th className="w-[90px] px-1.5 pb-1.5 font-medium">Unité</th>
                  <th className="w-[80px] px-1.5 pb-1.5 text-right font-medium">Référence</th>
                  <th className="w-[80px] px-1.5 pb-1.5 text-right font-medium">Cible</th>
                </tr>
              </thead>
              <tbody>
                {o.indicateurs.map((x, j) => (
                  <tr key={j}>
                    <td className="px-1.5 py-1">
                      <input value={x.libelle} onChange={(e) => majIndicateur(i, j, "libelle", e.target.value)} aria-label="Indicateur" className={CHAMP_TABLEAU} />
                    </td>
                    <td className="px-1.5 py-1">
                      <input value={x.unite} onChange={(e) => majIndicateur(i, j, "unite", e.target.value)} aria-label="Unité" className={CHAMP_TABLEAU} />
                    </td>
                    <td className="px-1.5 py-1">
                      <input
                        inputMode="decimal"
                        value={x.reference}
                        onChange={(e) => majIndicateur(i, j, "reference", decimal(e.target.value))}
                        aria-label="Référence"
                        className={`${CHAMP_TABLEAU} text-right`}
                      />
                    </td>
                    <td className="px-1.5 py-1">
                      <input
                        inputMode="decimal"
                        value={x.cible}
                        onChange={(e) => majIndicateur(i, j, "cible", decimal(e.target.value))}
                        aria-label="Cible"
                        className={`${CHAMP_TABLEAU} text-right`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              type="button"
              onClick={() => majObjectif(i, { indicateurs: [...o.indicateurs, { ...INDICATEUR_VIDE }] })}
              className={BOUTON_VERT}
            >
              + Ajouter un indicateur
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setObjectifs((v) => [...v, { libelle: "", indicateurs: [] }])} className={BOUTON_VERT}>
          + Ajouter un objectif
        </button>
      </section>
    </div>
  );
}
