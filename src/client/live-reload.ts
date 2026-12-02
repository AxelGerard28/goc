/** Rechargement automatique en développement uniquement (GOC-02). Jamais inclus dans le build de production. */
let failed = false;
const source = new EventSource('/__goc/events');
source.addEventListener('reload', () => location.reload());
source.addEventListener('error', () => {
  failed = true;
});
source.addEventListener('open', () => {
  // Le serveur a redémarré (code du générateur modifié) : la page est peut-être obsolète.
  if (failed) location.reload();
});
