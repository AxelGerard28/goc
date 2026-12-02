/**
 * Mini moteur de gabarits : un tag de template qui échappe tout par défaut.
 * Seules les valeurs déjà marquées `SafeHtml` (sorties d'autres gabarits ou HTML produit
 * par le pipeline Markdown) sont insérées telles quelles.
 */
export class SafeHtml {
  readonly value: string;
  constructor(value: string) {
    this.value = value;
  }
  toString(): string {
    return this.value;
  }
}

type Interpolation = SafeHtml | string | number | boolean | null | undefined | readonly Interpolation[];

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
}

function render(value: Interpolation): string {
  if (value === null || value === undefined || value === false || value === true) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  return escapeHtml(String(value));
}

export function html(strings: TemplateStringsArray, ...values: Interpolation[]): SafeHtml {
  let out = strings[0] ?? '';
  values.forEach((v, i) => {
    out += render(v) + (strings[i + 1] ?? '');
  });
  return new SafeHtml(out);
}

/** À n'utiliser que pour du HTML de confiance (sortie du pipeline Markdown). */
export function unsafeRaw(value: string): SafeHtml {
  return new SafeHtml(value);
}

/** Attribut optionnel : `attr('aria-current', cond && 'page')`. */
export function attr(name: string, value: string | number | false | null | undefined): SafeHtml {
  if (value === false || value === null || value === undefined) return new SafeHtml('');
  return new SafeHtml(` ${name}="${escapeHtml(String(value))}"`);
}
