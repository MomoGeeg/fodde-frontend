// Documents FODDE imprimables (modèles « Appel de fonds », « Demande de facture proforma », « Bon de commande »)
// et état de rapprochement. Le navigateur les enregistre en PDF, comme l'export des présences.
import { nombre } from "@/lib/tresorerieFormats";
import { MODES, dateFr, libelleMois, majusculeInitiale, quantite, rang } from "./formats";
import { toast } from "sonner";

const e = (v) => String(v ?? "-").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const f = (v) => (v == null ? "-" : nombre(Number(v)));

const ENTETE = `<header><img src="${window.location.origin}/fodde-logo.png" alt=""><div>
<b>FORUM POUR UN DÉVELOPPEMENT DURABLE ENDOGÈNE</b><br>ONG D'APPUI AU DÉVELOPPEMENT<br>
Agrément ONG n° 5124 du 18 juin 2007 - NINEA : 28306372Q9 du 20 novembre 2007</div></header>`;
const PIED = `<footer>Kolda (Sénégal), quartier Saré Kémo n° 421 - Tél. : (221) 33 996 12 73 - BP : 78 - Email : contact@ongfodde.org</footer>`;

const STYLE = (paysage) => `@page{size:A4 ${paysage ? "landscape" : "portrait"};margin:14mm}
body{font-family:Inter,Arial,sans-serif;font-size:11.5px;color:#1a1a1a;margin:0}
header{display:flex;gap:14px;align-items:center;border-bottom:1.5px solid #1a1a1a;padding-bottom:10px;margin-bottom:16px;line-height:1.5}header img{height:52px}
h1{font-size:15px;text-align:center;margin:14px 0}p{margin:5px 0}.d{text-align:right}
table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #1a1a1a;padding:5px 7px;text-align:left;vertical-align:top}th{background:#eef1f5;font-size:10.5px}
td.n,th.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}tr{break-inside:avoid}small{color:#5b6678}
.sign{display:flex;justify-content:space-between;gap:20px;margin-top:28px;font-weight:700;min-height:80px;break-inside:avoid}
.saut{break-before:page}footer{margin-top:24px;border-top:1px solid #1a1a1a;padding-top:6px;text-align:center;font-size:10px}`;

function imprimer(titre, corps, paysage = false) {
  const w = window.open("", "_blank");
  if (!w) {
    toast.error("Autorisez l'ouverture des fenêtres pour télécharger le PDF.");
    return;
  }
  w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${e(titre)}</title><style>${STYLE(paysage)}</style></head><body>${corps}</body></html>`);
  w.document.close();
  w.focus();
  const lancer = () => w.print();
  const logo = w.document.querySelector("img");
  if (!logo || logo.complete) setTimeout(lancer, 50);
  else {
    logo.onload = lancer;
    logo.onerror = lancer;
  }
}

const table = (colonnes, lignes, pied = "") =>
  `<table><thead><tr>${colonnes.map(([l, n]) => `<th${n ? ' class="n"' : ""}>${l}</th>`).join("")}</tr></thead><tbody>${lignes
    .map((l) => `<tr>${l.map((v, i) => `<td${colonnes[i][1] ? ' class="n"' : ""}>${v}</td>`).join("")}</tr>`)
    .join("")}${pied}</tbody></table>`;

/** Appel de fonds : soldes du budget et de la trésorerie, avant et après chaque ligne. */
export function pdfAppel(a) {
  let solde = a.soldeCompte == null ? null : Number(a.soldeCompte);
  const lignes = a.lignes.map((l) => {
    const avant = solde;
    solde = solde == null ? null : solde - Number(l.montant);
    return [rang(l.ordre), `${e(l.objet)}<br><small>${e([l.imputation, l.ref].filter(Boolean).join(" · "))}</small>`, f(l.soldeAvant), f(avant), f(l.montant), f(l.soldeApres), f(solde), e(MODES[l.mode])];
  });
  const ordres = [...new Set(a.lignes.map((l) => l.beneficiaire).filter(Boolean))];
  imprimer(
    `Appel de fonds ${a.numero}`,
    `<p><b>ONG FODDE</b></p><h1>APPEL DE FONDS BANQUE FODDE ${e(a.numero).toUpperCase()} DU ${dateFr(a.date)}</h1>${table(
      [["N°"], ["Projets et rubriques"], ["Solde budget précédent", 1], ["Solde trésorerie précédent", 1], ["Montant appelé", 1], ["Solde budget final", 1], ["Solde trésorerie final", 1], ["Mode de décaissement"]],
      lignes,
      `<tr><td colspan="4"><b>${e(majusculeInitiale(a.montantEnLettres))}</b></td><td class="n"><b>${f(a.montant)}</b></td><td colspan="3"></td></tr>`,
    )}${ordres.length ? `<p><b>Ordre :</b> ${ordres.map((o) => `* ${e(o)}`).join(" ")}</p>` : ""}
<div class="sign"><span>Le Comptable</span><span>Le Directeur Exécutif</span><span>La Responsable Administrative et Financière</span></div>`,
    true,
  );
}

/** Demande de facture proforma, suivie de l'accusé de réception par fournisseur. */
export function pdfProforma(p) {
  const fournisseurs = p.offres.map((o, i) => [rang(i + 1), e(o.fournisseur), e(o.adresse), "", ""]);
  while (fournisseurs.length < 4) fournisseurs.push([rang(fournisseurs.length + 1), "&nbsp;", "", "", ""]);
  const projet = `<p><b>PROJET :</b> ${e(p.projet)}</p><p><b>IMPUTATION BUDGÉTAIRE :</b> ${e(p.imputation)}</p>`;
  imprimer(
    `Demande de facture proforma ${p.numero}`,
    `${ENTETE}<h1>DEMANDE DE FACTURE PROFORMA ${e(p.numero)}</h1>${projet}<p><b>FOURNISSEUR :</b> Divers de la place</p>${table(
      [["N° Ordre"], ["Désignation / description"], ["Unité"], ["Qté", 1]],
      [[`<b>${""}</b>`, `<b>${e(p.objet)}</b>`, "", ""], ...p.articles.map((a) => [rang(a.ordre), e(a.designation), e(a.unite), quantite(a.quantite)])],
    )}<p>Toutes les offres seront libellées en TTC</p><p><b>Date limite de dépôt de votre offre :</b> ${dateFr(p.dateLimite)}</p>
<div class="sign"><span></span><span>La Responsable Administrative et Financière</span></div>${PIED}
<div class="saut"></div>${ENTETE}<h1>ACCUSÉ DE RÉCEPTION PAR FOURNISSEUR</h1><p><b>DOSSIER - FACTURE PROFORMA ${e(p.numero)} · ${e(p.objet)}</b></p>${projet}${table(
      [["N° d'ordre"], ["Fournisseur"], ["Adresse"], ["Téléphone"], ["Acquit de réception / Date"]],
      fournisseurs,
    )}${PIED}`,
  );
}

export function pdfBon(b) {
  const fournisseur = [b.fournisseur, b.fournisseurRc && `RC : ${b.fournisseurRc}`, b.fournisseurNinea && `NINEA : ${b.fournisseurNinea}`, b.fournisseurTelephone && `Tél. : ${b.fournisseurTelephone}`, b.fournisseurAdresse];
  imprimer(
    `Bon de commande ${b.numero}`,
    `${ENTETE}<p class="d">Kolda, le ${dateFr(b.dateEmission)}</p><h1>BON DE COMMANDE ${e(b.numero)}${b.referenceBailleur ? `<br>${e(b.referenceBailleur)}` : ""}</h1>
<p><b>PROJET :</b> ${e(b.projet)}</p><p><b>IMPUTATION BUDGÉTAIRE :</b> ${e(b.imputation)}</p><p><b>FOURNISSEUR :</b> ${e(fournisseur.filter(Boolean).join(" · "))}</p>${table(
      [["N° ordre"], ["Désignation"], ["Unité"], ["Qté", 1], ["P. Unit", 1], ["Prix Total", 1]],
      b.articles.map((a) => [rang(a.ordre), e(a.designation), e(a.unite), quantite(a.quantite), f(a.prixUnitaire), f(a.prixTotal)]),
      `<tr><td colspan="5"><b>TOTAL</b></td><td class="n"><b>${f(b.total)}</b></td></tr>`,
    )}<p>Arrêté le présent bon à la somme de : <b>${e(majusculeInitiale(b.totalEnLettres))} TTC</b></p>
<p><b>Date de livraison :</b> ${dateFr(b.livraisonPrevue)}</p><p><b>Lieu de livraison :</b> ${e(b.lieuLivraison)}</p><p><b>Modalités de paiement :</b> ${e(b.modalitesPaiement)}</p>
<div class="sign"><span>Acceptation de la commande en toutes ses dispositions par le fournisseur :</span><span>Le Directeur Exécutif</span></div>${PIED}`,
  );
}

/** État de rapprochement d'un compte pour un mois. */
export function pdfRapprochement(r, compte) {
  const jour = dateFr(r.fin);
  imprimer(
    `État de rapprochement ${compte} ${r.mois}`,
    `${ENTETE}<h1>ÉTAT DE RAPPROCHEMENT BANCAIRE<br>${e(compte)} · ${libelleMois(r.mois)}</h1>${table(
      [["Solde du relevé bancaire au " + jour, 1], ["Solde comptable au " + jour, 1], ["Écart", 1]],
      [[f(r.soldeReleve), f(r.soldeComptable), f(r.ecart == null ? null : Math.abs(r.ecart))]],
    )}<p><b>Mouvements du mois · ${r.pointes} / ${r.mouvements.length} pointés</b></p>${table(
      [["Date"], ["Libellé"], ["Entrée", 1], ["Sortie", 1], ["Pointé"]],
      r.mouvements.map((m) => [dateFr(m.date), e(m.libelle), f(m.entree), f(m.sortie), m.pointe ? "Oui" : "Non"]),
    )}${
      r.surReleve.length
        ? `<p><b>Sur le relevé, absent de la plateforme</b></p>${table([["Date"], ["Libellé"], ["Montant", 1], ["Enregistrée"]], r.surReleve.map((o) => [dateFr(o.date), e(o.libelle), f(o.montant), o.enregistree ? "Oui" : "Non"]))}`
        : ""
    }<p>Dernier rapprochement validé : ${dateFr(r.dernierValide)}</p>
<div class="sign"><span>Le Comptable</span><span>La Responsable Administrative et Financière</span></div>`,
  );
}
