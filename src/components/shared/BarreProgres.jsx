// Barre d'avancement de la maquette : piste grise, remplissage vert, repère noir pour l'attendu.
export default function BarreProgres({ valeur, attendu = null, couleur = "#4a7c2f", largeur = "min-w-[110px]" }) {
  const rempli = valeur == null ? 0 : Math.max(0, Math.min(100, valeur));
  return (
    <div className={`relative h-2 w-full ${largeur} rounded-full bg-[#eef0f4]`}>
      <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${rempli}%`, background: couleur }} />
      {attendu != null && (
        <span className="absolute -top-1 h-4 w-0.5 bg-[#1a1a1a]" style={{ left: `${Math.max(0, Math.min(100, attendu))}%` }} />
      )}
    </div>
  );
}
