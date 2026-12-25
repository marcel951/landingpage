// A deliberately small browser-side teaching model, not the Java interpreter.
// No eval, network access, user-defined rules, or executable code.
type Term = number | string | Term[];
type Value = number | Value[];

const ops = new Set(['+', '*', '-', 'square', 'length', 'reverse', 'append', 'map', 'filter', 'fold-left']);
const format = (term: Term | Value): string =>
  Array.isArray(term) ? '(' + term.map(format).join(' ') + ')' : String(term);

function parse(source: string): Term {
  if (!source.trim()) throw new Error('Bitte gib einen Ausdruck ein.');
  if (source.length > 240) throw new Error('Maximal 240 Zeichen in dieser Demo.');
  const tokens = source.match(/\(|\)|[^\s()]+/g) ?? [];
  if (tokens.length > 100) throw new Error('Zu viele Terme.');
  let at = 0;
  function next(depth: number): Term {
    if (depth > 16) throw new Error('Ausdruck ist zu tief verschachtelt.');
    const token = tokens[at++];
    if (token === undefined) throw new Error('Unvollständiger Ausdruck.');
    if (token === ')') throw new Error('Unerwartete schließende Klammer.');
    if (token === '(') {
      const result: Term[] = [];
      while (tokens[at] !== ')') {
        if (at >= tokens.length) throw new Error('Eine schließende Klammer fehlt.');
        result.push(next(depth + 1));
      }
      at++;
      return result;
    }
    if (/^-?\d+(?:\.\d+)?$/.test(token)) {
      const value = Number(token);
      if (!Number.isFinite(value) || Math.abs(value) > 1e9) throw new Error('Zahl außerhalb des Demo-Bereichs.');
      return value;
    }
    if (/^[a-zA-Z+*?_-][a-zA-Z0-9+*?_-]*$/.test(token)) return token;
    throw new Error('Nicht unterstütztes Zeichen oder Symbol.');
  }
  const term = next(0);
  if (at !== tokens.length) throw new Error('Bitte genau einen Ausdruck eingeben.');
  return term;
}

const number = (v: Value): number => {
  if (typeof v !== 'number') throw new Error('Hier wird eine Zahl erwartet.');
  return v;
};
const list = (v: Value): Value[] => {
  if (!Array.isArray(v)) throw new Error('Hier wird eine Liste erwartet.');
  return v;
};
const checked = (v: number): number => {
  if (!Number.isFinite(v) || Math.abs(v) > 1e12) throw new Error('Ergebnis außerhalb des Demo-Bereichs.');
  return v;
};

export function evaluateDemo(source: string): { result: string; steps: string[] } {
  const tree = parse(source);
  const steps: string[] = [];
  let budget = 128;
  function run(term: Term): Value {
    if (--budget < 0) throw new Error('Schrittgrenze erreicht.');
    if (typeof term === 'number') return term;
    if (typeof term === 'string') throw new Error('Unbekanntes Symbol: ' + term);
    if (!term.length) return [];
    const [head, ...args] = term;
    if (typeof head !== 'string') return term.map(run);
    if (!ops.has(head)) throw new Error('Nicht unterstützte Operation: ' + head);
    const arity = (n: number) => { if (args.length !== n) throw new Error(head + ' erwartet ' + n + ' Argumente.'); };
    let result: Value;
    if (head === '+' || head === '*' || head === '-') {
      arity(2);
      const a = number(run(args[0])), b = number(run(args[1]));
      result = checked(head === '+' ? a + b : head === '*' ? a * b : a - b);
    } else if (head === 'square') {
      arity(1); result = checked(number(run(args[0])) ** 2);
    } else if (head === 'length') {
      arity(1); result = list(run(args[0])).length;
    } else if (head === 'reverse') {
      arity(1); result = [...list(run(args[0]))].reverse();
    } else if (head === 'append') {
      arity(2); result = [...list(run(args[0])), ...list(run(args[1]))];
    } else if (head === 'map') {
      arity(2); if (args[0] !== 'square') throw new Error('Die Demo unterstützt map mit square.');
      result = list(run(args[1])).map(v => checked(number(v) ** 2));
    } else if (head === 'filter') {
      arity(2); if (args[0] !== 'even?') throw new Error('Die Demo unterstützt filter mit even?.');
      result = list(run(args[1])).filter(v => number(v) % 2 === 0);
    } else {
      arity(3); if (args[0] !== '+') throw new Error('Die Demo unterstützt fold-left mit +.');
      const initial = number(run(args[1]));
      result = list(run(args[2])).reduce<number>((acc, v) => checked(acc + number(v)), initial);
    }
    steps.push(format(term) + ' → ' + format(result));
    return result;
  }
  return { result: format(run(tree)), steps };
}

const form = document.querySelector<HTMLFormElement>('[data-modal-demo]');
const input = form?.querySelector<HTMLInputElement>('[data-modal-input]');
const output = form?.querySelector<HTMLElement>('[data-modal-output]');
const trace = form?.querySelector<HTMLElement>('[data-modal-trace]');
if (form && input && output && trace) {
  function evaluate() {
    if (!input || !output || !trace) return;
    try {
      const { result, steps } = evaluateDemo(input.value);
      output.textContent = result;
      output.classList.remove('is-error');
      trace.textContent = steps.length ? steps.join('\n') : 'Der Term ist bereits ein Wert.';
    } catch (error) {
      output.textContent = error instanceof Error ? error.message : 'Ungültiger Ausdruck.';
      output.classList.add('is-error');
      trace.textContent = 'Keine Auswertung.';
    }
  }
  form.addEventListener('submit', event => { event.preventDefault(); evaluate(); });
  form.querySelectorAll<HTMLButtonElement>('[data-modal-example]').forEach(button => {
    button.addEventListener('click', () => { input.value = button.dataset.modalExample ?? ''; evaluate(); });
  });
  form.hidden = false;
  document.querySelector<HTMLElement>('[data-modal-fallback]')?.setAttribute('hidden', '');
}
