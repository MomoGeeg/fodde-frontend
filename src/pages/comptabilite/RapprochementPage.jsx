import { useAction, useCompta } from "@/api/comptabilite";
import { TIRET, francs, jourMois } from "@/lib/tresorerieFormats";
import { useState } from "react";
import { Attente, Bouton, Carte, Cellule, Ligne, Montant, NavMois, Page, Segments, Tableau } from "./commun";
import { pdfRapprochement } from "./documents";
import { dateFr, decaler, moisCourant, nomCompte } from "./formats";

/** Mois à rapprocher : celui qui suit le dernier rapprochement, sans dépasser le mois en cours. */
const moisARapprocher = (c) => {
  if (!c.dernierRapprochement) return moisCourant();
  const suivant = decaler(c.dernierRapprochement.slice(0, 7), 1);
  return suivant > moisCourant() ? moisCourant() : suivant;
};

function SoldeReleve({ r, enregistrer }) {
  const initial = r.soldeReleve == null ? "" : String(Math.round(Number(r.soldeReleve)));
  const [valeur, setValeur] = useState(initial);
  const garder = () => valeur !== "" && valeur !== initial && enregistrer(Number(valeur));
  return (
    <Montant
      aria-label="Solde du relevé bancaire"
      valeur={valeur}
      changer={setValeur}
      disabled={r.valide}
      onBlur={garder}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="!h-12 !text-xl font-bold"
    />
  );
}

function Rapprochement({ compte, mois, changerMois, segments }) {
  const requete = useCompta("/rapprochement", { compteId: compte.id, mois });
  const action = useAction();
  const enregistrement = useAction({ succes: "Opération enregistrée" });
  const validation = useAction({ succes: "Rapprochement validé" });
  const r = requete.data;
  const base = { compteId: compte.id, mois };
  const occupe = action.isPending || enregistrement.isPending || validation.isPending;
  const actuel = r && r.compteId === compte.id && r.mois === mois;
  const ecart = actuel && r.ecart != null ? Math.abs(Number(r.ecart)) : null;
  const fondEcart = ecart == null ? "#5b6678" : ecart === 0 ? "#4a7c2f" : "#c0392b";

  return (
    <Page
      fil={[{ label: "Rapprochement bancaire" }]}
      titre="Rapprochement bancaire"
      actions={<Bouton ton="secondaire" disabled={!actuel} onClick={() => pdfRapprochement(r, nomCompte(compte))}>Télécharger l'état (PDF)</Bouton>}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {segments}
        <NavMois mois={mois} changer={changerMois} />
      </div>
      {!actuel ? (
        <Attente requete={requete} />
      ) : (
        <>
          <div className="grid gap-3.5 min-[900px]:grid-cols-3">
            <Carte>
              <p className="mb-2 text-[13px] text-[#5b6678]">Solde du relevé bancaire au {jourMois(r.fin)}</p>
              <SoldeReleve key={`${compte.id}-${mois}-${r.soldeReleve}`} r={r} enregistrer={(solde) => action.mutate({ methode: "put", chemin: "/rapprochement/solde", corps: { ...base, solde } })} />
            </Carte>
            <Carte>
              <p className="text-[13px] text-[#5b6678]">Solde comptable au {jourMois(r.fin)}</p>
              <p className="mt-2.5 text-[26px] font-bold text-[#1a1a1a] tabular-nums">{francs(r.soldeComptable)}</p>
            </Carte>
            <section className="rounded-xl p-4 text-white" style={{ background: fondEcart }}>
              <p className="text-[13px]">Écart</p>
              <p className="mt-2.5 text-[26px] font-bold tabular-nums">{ecart == null ? TIRET : francs(ecart)}</p>
            </section>
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <Carte titre="Mouvements du mois" droite={<span className="text-[13px] text-[#5b6678]">{r.pointes} / {r.mouvements.length} pointés</span>}>
              <Tableau
                colonnes={[{ label: "", className: "w-11" }, { label: "Date" }, { label: "Libellé" }, { label: "Entrée", droite: true }, { label: "Sortie", droite: true }]}
                vide={r.mouvements.length === 0 && "Aucun mouvement"}
              >
                {r.mouvements.map((m) => {
                  const fige = r.valide || !r.releveId || occupe;
                  const pointer = () => action.mutate({ methode: "put", chemin: "/rapprochement/pointage", corps: { ...base, mouvementId: m.id, pointe: !m.pointe } });
                  return (
                    <Ligne key={m.id} onClick={fige ? undefined : pointer} className={m.pointe ? "" : "bg-[#fdf0e1]"}>
                      <Cellule>
                        <input type="checkbox" checked={m.pointe} disabled={fige} onChange={pointer} onClick={(e) => e.stopPropagation()} aria-label={`Pointer ${m.libelle}`} className="block h-[18px] w-[18px] accent-[#4a7c2f]" />
                      </Cellule>
                      <Cellule gris>{jourMois(m.date)}</Cellule>
                      <Cellule>{m.libelle}</Cellule>
                      <Cellule droite gras className="text-[#3d6726]">{francs(m.entree)}</Cellule>
                      <Cellule droite gras>{francs(m.sortie)}</Cellule>
                    </Ligne>
                  );
                })}
              </Tableau>
            </Carte>

            <div className="space-y-4">
              <Carte titre="Sur le relevé, absent de la plateforme">
                {r.surReleve.filter((o) => !o.enregistree).length === 0 ? (
                  <p className="text-[13px] text-[#5b6678]">Aucune opération</p>
                ) : (
                  <ul className="space-y-2.5">
                    {r.surReleve.filter((o) => !o.enregistree).map((o) => (
                      <li key={o.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#fbe7e4] p-2.5">
                        <span className="min-w-0 text-[13px]">
                          <span className="block font-semibold">{o.libelle}</span>
                          <span className="block text-[#a33a2b]">{jourMois(o.date)} · {francs(o.montant)}</span>
                        </span>
                        <Bouton ton="danger" petit disabled={occupe || r.valide} onClick={() => enregistrement.mutate({ chemin: `/rapprochement/operations/${o.id}/enregistrer`, corps: {} })}>
                          Enregistrer
                        </Bouton>
                      </li>
                    ))}
                  </ul>
                )}
              </Carte>
              <Carte className="text-center">
                <Bouton className="w-full" disabled={!r.peutValider || occupe} onClick={() => validation.mutate({ chemin: "/rapprochement/valider", corps: base })}>
                  Valider le rapprochement
                </Bouton>
                <p className="mt-3 text-xs text-[#5b6678]">Dernier rapprochement validé : {dateFr(r.dernierValide)}</p>
              </Carte>
            </div>
          </div>
        </>
      )}
    </Page>
  );
}

/** Compte et mois choisis à l'ouverture (premier compte en écart), puis gardés : enregistrer ou valider ne change pas de page. */
function ChoixCompte({ comptes }) {
  const [choix, setChoix] = useState(() => {
    const c = comptes.find((x) => x.ecart != null) ?? comptes[0];
    return { id: c.id, mois: moisARapprocher(c) };
  });
  const compte = comptes.find((c) => c.id === choix.id) ?? comptes[0];
  return (
    <Rapprochement
      compte={compte}
      mois={choix.mois}
      changerMois={(mois) => setChoix({ id: compte.id, mois })}
      segments={
        <Segments
          libelle="Compte"
          valeur={compte.id}
          changer={(id) => setChoix({ id, mois: moisARapprocher(comptes.find((c) => c.id === id)) })}
          options={comptes.map((c) => ({ cle: c.id, label: c.nom }))}
        />
      }
    />
  );
}

export default function RapprochementPage() {
  const requete = useCompta("/comptes");
  if (!requete.data?.length) return <Page fil={[{ label: "Rapprochement bancaire" }]} titre="Rapprochement bancaire"><Attente requete={requete} /></Page>;
  return <ChoixCompte comptes={requete.data} />;
}
