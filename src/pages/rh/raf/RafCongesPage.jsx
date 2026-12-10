// Page Congés de l'espace RAF (maquette du 09/12/2026).
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { C, TIRET } from "@/lib/tresorerieFormats";
import { messageErreur, useCongesRaf, useDeciderConge } from "@/api/rhRaf";
import { Avatar, BoutonPrincipal, Chargement, EnTetePage, GrilleKpi, Kpi, Pastille } from "./commun";
import { dateFr, nomComplet } from "./formats";

const TYPES = {
  ANNUEL: { label: "Annuel", barre: C.vert, fond: "#e8f0e3", texte: "#3d6726" },
  MALADIE: { label: "Maladie", barre: C.rouge, fond: "#f8e3e0", texte: "#a33a2b" },
  MATERNITE: { label: "Maternité", barre: C.bleuGris, fond: "#e3eef1", texte: "#2c5f6d" },
  EXCEPTIONNEL: { label: "Exceptionnel", barre: C.moutarde, fond: "#fbf1dc", texte: "#8a6212" },
  PATERNITE: { label: "Paternité", barre: C.bleuGris, fond: "#e3eef1", texte: "#2c5f6d" },
  SANS_SOLDE: { label: "Sans solde", barre: C.axe, fond: "#eef1f5", texte: "#5b6678" },
  RECUPERATION: { label: "Récupération", barre: C.axe, fond: "#eef1f5", texte: "#5b6678" },
  MISSION: { label: "Mission", barre: C.axe, fond: "#eef1f5", texte: "#5b6678" },
};
const type = (t) => TYPES[t] ?? { label: t, barre: C.axe, fond: "#eef1f5", texte: "#5b6678" };
const HACHURES = `repeating-linear-gradient(135deg, ${C.moutarde} 0 3px, #fbf1dc 3px 7px)`;
const LEGENDE = ["ANNUEL", "MALADIE", "MATERNITE", "EXCEPTIONNEL"];

const jourMois = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : TIRET);
const nombre = (n) => (n == null ? TIRET : Number(n).toLocaleString("fr-FR"));
const pluriel = (n, mot) => `${n} ${mot}${Math.abs(n) > 1 ? "s" : ""}`;

function libelleSemaine(du, au) {
  if (!du || !au) return "Absents la semaine prochaine";
  return du.slice(5, 7) === au.slice(5, 7) ? `Absents du ${du.slice(8, 10)} au ${jourMois(au)}` : `Absents du ${jourMois(du)} au ${jourMois(au)}`;
}

function nomMois(annee, mois) {
  const t = new Date(annee, mois - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function moisVoisin(annee, mois, pas) {
  const d = new Date(annee, mois - 1 + pas, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// ── À valider ────────────────────────────────────────────────────────────────

function infoDemande(d) {
  if (d.chevauchements?.length) {
    const noms = d.chevauchements.map((n) => n.replace(/^(.+) (\[Démo\] Agent)$/, "$2 $1"));
    const liste = noms.length === 1 ? noms[0] : `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`;
    return `Chevauche : ${liste} ${noms.length > 1 ? "absents" : "absent"} la même semaine`;
  }
  if (d.finContrat) return `Contrat jusqu'au ${dateFr(d.finContrat)}`;
  return null;
}

function CarteDemande({ demande: d, refuser }) {
  const decider = useDeciderConge();
  const t = type(d.type);
  const info = infoDemande(d);
  const negatif = d.soldeApres != null && Number(d.soldeApres) < 0;
  const valider = () =>
    decider.mutate({ id: d.id }, { onError: (err) => toast.error(messageErreur(err, "Impossible de valider cette demande")) });

  return (
    <div className="rounded-[10px] border border-[#e5e7eb] p-3">
      <div className="flex items-start gap-2.5">
        <Avatar personne={d} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-tight">{nomComplet(d)}</p>
          <p className="text-xs text-[#5b6678]">{d.poste ?? TIRET}</p>
        </div>
        <Pastille fond={t.fond} texte={t.texte}>{t.label}</Pastille>
      </div>
      <div className="mt-2 grid grid-cols-[1fr_auto] gap-x-4 text-[13px]">
        <p>
          Du <span className="font-bold">{dateFr(d.debut)}</span> au <span className="font-bold">{dateFr(d.fin)}</span>
        </p>
        <p className="text-[#5b6678]">
          <span className="font-bold text-[#1c2433]">{d.nbJours}</span> {d.nbJours > 1 ? "jours" : "jour"}
        </p>
      </div>
      {d.soldeApres != null && (
        <p className={`text-[13px] ${negatif ? "font-bold text-[#a33a2b]" : "text-[#5b6678]"}`}>
          Solde après : {nombre(d.soldeApres)} j
        </p>
      )}
      {info && <p className="mt-2 text-xs text-[#5b6678]">{info}</p>}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={!d.peutDecider || decider.isPending}
          onClick={valider}
          className="h-8 rounded-lg bg-[#4a7c2f] px-3.5 text-[13px] font-bold text-white hover:bg-[#3f6a28] disabled:opacity-50"
        >
          Valider
        </button>
        <button
          type="button"
          disabled={!d.peutDecider || decider.isPending}
          onClick={() => refuser(d)}
          className="h-8 rounded-lg border border-[#d6dce5] bg-white px-3.5 text-[13px] font-semibold text-[#a33a2b] hover:bg-[#fdf3f1] disabled:opacity-50"
        >
          Refuser
        </button>
      </div>
    </div>
  );
}

function RefusDemande({ demande, fermer }) {
  const decider = useDeciderConge();
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    const echap = (e) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [fermer]);

  const envoyer = (e) => {
    e.preventDefault();
    if (!motif.trim()) return setErreur("Indiquez le motif du refus");
    decider.mutate(
      { id: demande.id, refus: true, motif: motif.trim() },
      { onSuccess: fermer, onError: (err) => setErreur(messageErreur(err, "Impossible de refuser cette demande")) },
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,26,26,0.25)] p-4" onMouseDown={(e) => e.target === e.currentTarget && fermer()}>
      <form role="dialog" aria-modal="true" onSubmit={envoyer} noValidate className="w-full max-w-[420px] rounded-xl bg-white p-5 font-inter text-[#1c2433]">
        <p className="text-base font-bold">Refuser la demande de {nomComplet(demande)} ?</p>
        <p className="mt-1 text-[13px] text-[#5b6678]">
          {type(demande.type).label} · {dateFr(demande.debut)} - {dateFr(demande.fin)}
        </p>
        <label className="mt-4 block text-[13px] font-semibold" htmlFor="motif-refus">Motif</label>
        <textarea
          id="motif-refus"
          autoFocus
          rows={3}
          value={motif}
          onChange={(e) => {
            setMotif(e.target.value);
            setErreur(null);
          }}
          className="mt-1 w-full rounded-lg border border-[#d6dce5] px-3 py-2 text-sm outline-none focus:border-[#4a7c2f]"
        />
        {erreur && <p role="alert" className="mt-1 text-xs font-semibold text-[#a33a2b]">{erreur}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={fermer} className="h-10 rounded-[10px] border border-[#d6dce5] bg-white px-4 text-sm font-semibold hover:bg-[#f5f6f8]">
            Annuler
          </button>
          <button type="submit" disabled={decider.isPending} className="h-10 rounded-[10px] bg-[#c0392b] px-4 text-sm font-bold text-white hover:bg-[#a33a2b] disabled:opacity-60">
            Refuser
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Calendrier du mois ───────────────────────────────────────────────────────

function Calendrier({ calendrier: cal, aujourdhui, changerMois }) {
  const jours = cal.jours;
  const n = jours.length;
  const premier = jours[0]?.date;
  const dernier = jours[n - 1]?.date;
  const index = (iso) => jours.findIndex((j) => j.date === iso);
  const colonnes = `150px repeat(${n}, minmax(15px, 1fr))`;
  const fondJour = (j) => (j.weekEnd || j.ferie ? "bg-[#f5f6f8]" : "");
  const bordJour = (j) => (j.date === aujourdhui ? "border-x border-[#4a7c2f]" : "");

  return (
    <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Mois précédent"
            onClick={() => changerMois(moisVoisin(cal.annee, cal.mois, -1))}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#d6dce5] hover:bg-[#f5f6f8]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2 className="text-[17px] font-bold">{nomMois(cal.annee, cal.mois)}</h2>
          <button
            type="button"
            aria-label="Mois suivant"
            onClick={() => changerMois(moisVoisin(cal.annee, cal.mois, 1))}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#d6dce5] hover:bg-[#f5f6f8]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5b6678]">
          {LEGENDE.map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: TYPES[t].barre }} />
              {TYPES[t].label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: HACHURES }} />
            À valider
          </span>
        </div>
      </div>

      <div className="mt-3 max-h-[300px] overflow-auto">
        <div style={{ minWidth: 150 + n * 15 }}>
          <div className="sticky top-0 z-20 grid bg-white" style={{ gridTemplateColumns: colonnes }}>
            <span />
            {jours.map((j) => (
              <span key={j.date} className={`flex h-6 items-center justify-center text-[10px] tabular-nums ${j.weekEnd || j.ferie ? "text-[#9ca3af]" : "text-[#5b6678]"}`}>
                {j.date === aujourdhui ? (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded bg-[#4a7c2f] px-0.5 font-bold text-white">
                    {Number(j.date.slice(8, 10))}
                  </span>
                ) : (
                  Number(j.date.slice(8, 10))
                )}
              </span>
            ))}
          </div>
          {cal.lignes.length === 0 && <p className="py-6 text-center text-[13px] text-[#5b6678]">Aucune absence ce mois-ci</p>}
          {cal.lignes.map((l) => (
            <div key={l.employeId} className="grid border-t border-[#f0f2f6]" style={{ gridTemplateColumns: colonnes }}>
              <span className="row-start-1 truncate py-2 pr-2 text-[13px]" title={nomComplet(l)}>{nomComplet(l)}</span>
              {jours.map((j, i) => (
                <span key={j.date} className={`row-start-1 ${fondJour(j)} ${bordJour(j)}`} style={{ gridColumn: i + 2 }} />
              ))}
              {l.absences.map((a) => {
                const t = type(a.type);
                const debut = index(a.debut < premier ? premier : a.debut);
                const fin = index(a.fin > dernier ? dernier : a.fin);
                return (
                  <span
                    key={a.id}
                    title={`${t.label} · ${dateFr(a.debut)} - ${dateFr(a.fin)}${a.aValider ? " (à valider)" : ""}`}
                    className="relative z-10 row-start-1 h-[18px] self-center rounded"
                    style={{
                      gridColumn: `${debut + 2} / ${fin + 3}`,
                      background: a.aValider ? HACHURES : t.barre,
                      border: a.aValider ? `1px solid ${C.moutarde}` : undefined,
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Soldes ───────────────────────────────────────────────────────────────────

function Soldes({ annee, soldes }) {
  return (
    <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
      <h2 className="text-[17px] font-bold">Soldes de congés {annee}</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead>
            <tr className="border-b border-[#f0f2f6] text-left text-[#5b6678]">
              <th className="px-1.5 py-2 font-medium">Nom</th>
              <th className="w-[110px] px-1.5 py-2 text-right font-medium">Acquis</th>
              <th className="w-[80px] px-1.5 py-2 text-right font-medium">Pris</th>
              <th className="w-[120px] px-1.5 py-2 text-right font-medium">Restant</th>
              <th className="w-[300px] py-2 pl-8 pr-1.5 font-medium">Prochain congé</th>
            </tr>
          </thead>
          <tbody>
            {soldes.map((s) => (
              <tr key={s.employeId} className="border-b border-[#f0f2f6] last:border-0">
                <td className="px-1.5 py-2 font-semibold">{nomComplet(s)}</td>
                <td className="px-1.5 py-2 text-right tabular-nums">{nombre(s.acquis)}</td>
                <td className="px-1.5 py-2 text-right tabular-nums">{nombre(s.pris)}</td>
                <td className={`px-1.5 py-2 text-right font-bold tabular-nums ${Number(s.restant) >= 15 ? "text-[#a86f0c]" : ""}`}>
                  {nombre(s.restant)}
                </td>
                <td className="py-2 pl-8 pr-1.5 text-[#5b6678] tabular-nums">
                  {s.prochainConge ? `${dateFr(s.prochainConge)}${s.prochainAValider ? " (à valider)" : ""}` : TIRET}
                </td>
              </tr>
            ))}
            {soldes.length === 0 && (
              <tr>
                <td colSpan={5} className="px-1.5 py-6 text-center text-[#5b6678]">Aucun employé</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function RafCongesPage() {
  const [mois, setMois] = useState(null);
  const { data, isLoading, isError } = useCongesRaf(mois);
  const [aRefuser, setARefuser] = useState(null);
  const kpi = data?.kpi;
  const anciennete = kpi?.plusAncienneJours;

  return (
    <div className="font-inter -m-4 min-h-full space-y-4 bg-[#f5f6f8] p-4 text-[#1c2433] lg:-m-6 lg:px-8 lg:py-7">
      <EnTetePage page="Congés" titre="Gestion des congés">
        <BoutonPrincipal to="/conges/nouveau">+ Saisir un congé</BoutonPrincipal>
      </EnTetePage>

      {isLoading || isError || !data ? (
        <Chargement erreur={isError} />
      ) : (
        <>
          <GrilleKpi>
            <Kpi
              libelle="Demandes à valider"
              valeur={kpi.aValider}
              note={anciennete == null ? TIRET : `La plus ancienne : ${anciennete === 0 ? "aujourd'hui" : `il y a ${anciennete} j`}`}
              couleurNote="#a86f0c"
              bande={C.moutarde}
            />
            <Kpi libelle="En congé aujourd'hui" valeur={kpi.enConge} note={`Sur ${kpi.actifs} actifs`} bande={C.vert} />
            <Kpi
              libelle={libelleSemaine(kpi.semaineDu, kpi.semaineAu)}
              valeur={kpi.absentsSemaine}
              note={`Dont ${kpi.dontAValider} à valider`}
              bande={C.bleuGris}
            />
            <Kpi
              libelle="Jours restants à prendre"
              valeur={nombre(kpi.joursRestants)}
              note={`${pluriel(kpi.employes15, "employé")} à 15 j ou plus`}
              couleurNote={C.rouge}
              bande={C.rouge}
            />
          </GrilleKpi>

          <div className="grid grid-cols-1 items-start gap-4 min-[1200px]:grid-cols-5">
            <section className="rounded-xl border border-[#e5e7eb] bg-white p-4 min-[1200px]:col-span-2">
              <h2 className="text-[17px] font-bold">À valider</h2>
              <div className="mt-3 space-y-3">
                {data.aValider.map((d) => (
                  <CarteDemande key={d.id} demande={d} refuser={setARefuser} />
                ))}
                {data.aValider.length === 0 && <p className="py-4 text-center text-[13px] text-[#5b6678]">Aucune demande</p>}
              </div>
            </section>
            <div className="min-w-0 min-[1200px]:col-span-3">
              <Calendrier calendrier={data.calendrier} aujourdhui={data.aujourdhui} changerMois={setMois} />
            </div>
          </div>

          <Soldes annee={data.annee} soldes={data.soldes} />
        </>
      )}

      {aRefuser && <RefusDemande demande={aRefuser} fermer={() => setARefuser(null)} />}
    </div>
  );
}
