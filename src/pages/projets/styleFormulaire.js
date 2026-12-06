// Style commun des formulaires « Nouveau programme » et « Nouveau projet » (maquettes du 06/12/2026).
export const CARTE = "space-y-3.5 rounded-[14px] border border-[#e5e7eb] bg-white p-[22px]";
export const TITRE_SECTION = "text-base font-semibold text-[#1a1a1a]";
export const ETIQUETTE = "mb-1.5 block text-[13px] font-medium text-[#1a1a1a]";
export const CHAMP =
  "block h-[42px] w-full rounded-lg border border-[#d6dce5] bg-white px-3 text-sm text-[#1a1a1a] placeholder:text-[#8a94a6] focus:border-[#4a7c2f] focus:outline-none disabled:bg-[#f6f8fb]";
export const CHAMP_LECTURE = "block h-[42px] w-full rounded-lg border border-[#d6dce5] bg-[#f6f8fb] px-3 text-sm text-[#1a1a1a] focus:outline-none";
export const TEXTE =
  "block w-full resize-y rounded-lg border border-[#d6dce5] bg-white px-3 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#8a94a6] focus:border-[#4a7c2f] focus:outline-none";
export const GRILLE = "grid gap-3.5 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]";
export const BOUTON_SECONDAIRE =
  "h-11 rounded-[10px] border border-[#d6dce5] bg-white px-4 text-sm font-semibold text-[#1a1a1a] hover:bg-gray-50";
export const BOUTON_PRINCIPAL = "h-11 rounded-[10px] bg-[#4a7c2f] px-4 text-sm font-semibold text-white hover:bg-[#3d6726]";
export const BOUTON_GRISE = "h-11 cursor-not-allowed rounded-[10px] bg-[#c9d3e1] px-4 text-sm font-semibold text-[#6b778a]";

/** Durée en mois, fin incluse : du 1er janvier au 31 décembre de trois ans font 36 mois. */
export function dureeEnMois(debut, fin) {
  if (!debut || !fin) return null;
  const d = new Date(debut);
  const f = new Date(fin);
  const mois = (f.getFullYear() - d.getFullYear()) * 12 + (f.getMonth() - d.getMonth()) + 1;
  return mois > 0 ? mois : null;
}
