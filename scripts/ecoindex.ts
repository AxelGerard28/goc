/**
 * Calcul de l'EcoIndex (méthode publique de GreenIT.fr / ecoindex.fr) :
 * trois indicateurs (nœuds du DOM, requêtes, poids en Ko) comparés aux quantiles de la base HTTP Archive.
 */
const QUANTILES = {
  dom: [0, 47, 75, 159, 233, 298, 358, 417, 476, 537, 603, 674, 753, 843, 949, 1076, 1237, 1459, 1801, 2479, 594601],
  requests: [0, 2, 15, 25, 34, 42, 49, 56, 63, 70, 78, 86, 95, 105, 117, 130, 147, 170, 205, 281, 3920],
  size: [0, 1.37, 144.7, 319.53, 479.46, 631.97, 783.38, 937.91, 1098.62, 1265.47, 1448.32, 1648.27, 1876.08, 2142.06, 2465.37, 2866.31, 3401.59, 4155.73, 5400.08, 8037.54, 223212.26],
};

function quantile(q: number[], value: number): number {
  for (let i = 1; i < q.length; i++) {
    if (value <= q[i]!) return i - 1 + (value - q[i - 1]!) / (q[i]! - q[i - 1]!);
  }
  return q.length - 1;
}

export function ecoindex(domNodes: number, requests: number, sizeKb: number): { score: number; grade: string } {
  const score = Math.round(
    100 - (5 * (3 * quantile(QUANTILES.dom, domNodes) + 2 * quantile(QUANTILES.requests, requests) + quantile(QUANTILES.size, sizeKb))) / 6,
  );
  const grade = score > 80 ? 'A' : score > 70 ? 'B' : score > 55 ? 'C' : score > 40 ? 'D' : score > 25 ? 'E' : score > 10 ? 'F' : 'G';
  return { score, grade };
}

const GRADE_ORDER = 'ABCDEFG';

/**
 * Le badge affiche la note d'ecoindex.fr, qui mesure l'URL du site, donc la page d'accueil.
 * Renvoie une erreur si le badge annonce mieux que la mesure locale de cette page.
 */
export function checkBadgeGrade(shown: string, homeGrade: string): string | undefined {
  return GRADE_ORDER.indexOf(shown) < GRADE_ORDER.indexOf(homeGrade)
    ? `badge EcoIndex : site.yaml affiche ${shown}, mais la page d’accueil obtient ${homeGrade} en mesure locale`
    : undefined;
}
