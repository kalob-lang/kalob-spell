import {
  KalobAutocompleteItem,
  KalobSpell,
  KalobSpellOptions,
} from './autocomplete.js';
import { SpellCheckOptions, SpellDiagnostic } from './morphology.js';

export interface CodeMirrorDiagnostic {
  from: number;
  to: number;
  severity: 'hint' | 'info' | 'warning' | 'error';
  message: string;
}

export interface CodeMirrorEditorViewLike {
  state: {
    doc: {
      toString(): string;
    };
  };
}

export interface CodeMirrorCompletion {
  label: string;
  type?: string;
  detail?: string;
  apply?: string;
  info?: string | (() => Node | null);
}

export interface CodeMirrorCompletionResult {
  from: number;
  to?: number;
  options: CodeMirrorCompletion[];
}

export interface CodeMirrorCompletionContextLike {
  explicit: boolean;
  pos: number;
  matchBefore(expr: RegExp): { from: number; to: number; text: string } | null;
}

export interface CodeMirrorAutocompleteOptions extends KalobSpellOptions {
  stripPrefix?: boolean;
}

export interface CodeMirrorSpellLinterOptions extends SpellCheckOptions {}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function formatCompletionInfoHtml(cat: string, pos: string): string {
  return `<strong>Type:</strong> ${escapeHtml(cat)}\n               <strong>POS:</strong> ${escapeHtml(pos)}`;
}

function toCodeMirrorCompletion(item: KalobAutocompleteItem): CodeMirrorCompletion {
  if (item.type === 'Memory') {
    return {
      label: item.label,
      type: item.type,
      detail: item.detail,
      apply: item.apply,
      info: item.info,
    };
  }

  const cat = item.cat ?? item.type;
  const pos = item.pos ?? '';
  return {
    label: item.label,
    type: item.type,
    detail: item.detail,
    info: () => {
      const infoElem = document.createElement('div');
      infoElem.innerHTML = formatCompletionInfoHtml(cat, pos);
      return infoElem;
    },
  };
}

function resolveSpellAndOptions<TOpts>(
  spellOrOptions?: KalobSpell | TOpts,
  maybeOptions?: TOpts
): { spell: KalobSpell; options?: TOpts } {
  if (spellOrOptions instanceof KalobSpell) {
    return { spell: spellOrOptions, options: maybeOptions };
  }
  return {
    spell: new KalobSpell((spellOrOptions as KalobSpellOptions | undefined) ?? {}),
    options: spellOrOptions,
  };
}

export function createSpellLintSource(
  spellOrOptions?: KalobSpell | CodeMirrorSpellLinterOptions,
  maybeOptions?: CodeMirrorSpellLinterOptions
): (view: CodeMirrorEditorViewLike) => CodeMirrorDiagnostic[] {
  const { spell, options } = resolveSpellAndOptions(spellOrOptions, maybeOptions);
  return (view: CodeMirrorEditorViewLike): CodeMirrorDiagnostic[] => {
    const diagnostics: SpellDiagnostic[] = spell.lint(view.state.doc.toString(), options);
    return diagnostics.map((d) => ({
      from: d.from,
      to: d.to,
      severity: d.severity,
      message: d.message,
    }));
  };
}

export function createSpellLinter<TView extends CodeMirrorEditorViewLike, TExtension>(
  linterFn: (source: (view: TView) => CodeMirrorDiagnostic[]) => TExtension,
  spellOrOptions?: KalobSpell | CodeMirrorSpellLinterOptions,
  maybeOptions?: CodeMirrorSpellLinterOptions
): TExtension {
  const lintSource = createSpellLintSource(spellOrOptions, maybeOptions);
  return linterFn((view: TView) => lintSource(view));
}

export function createCodeMirrorAutocomplete(
  spellOrOptions?: KalobSpell | CodeMirrorAutocompleteOptions,
  maybeOptions?: CodeMirrorAutocompleteOptions
): (context: CodeMirrorCompletionContextLike) => CodeMirrorCompletionResult | null {
  const { spell, options } = resolveSpellAndOptions(spellOrOptions, maybeOptions);
  const stripPrefix = options?.stripPrefix ?? false;

  return (context: CodeMirrorCompletionContextLike): CodeMirrorCompletionResult | null => {
    const match = context.matchBefore(/!\d*/) ?? context.matchBefore(/[A-Za-z']*/);
    const syntheticText = match ? match.text : '';
    const offsetDelta = match ? match.from : context.pos;

    const result = spell.completeAt(syntheticText, syntheticText.length, {
      explicit: context.explicit,
      stripPrefix,
      memories: options?.memories,
    });

    if (!result) return null;

    return {
      from: offsetDelta + result.from,
      options: result.options.map(toCodeMirrorCompletion),
    };
  };
}

export function createCodeMirrorAutocompleteOverrides(
  spellOrOptions?: KalobSpell | Omit<CodeMirrorAutocompleteOptions, 'stripPrefix'>,
  maybeOptions?: Omit<CodeMirrorAutocompleteOptions, 'stripPrefix'>
): Array<(context: CodeMirrorCompletionContextLike) => CodeMirrorCompletionResult | null> {
  const { spell, options } = resolveSpellAndOptions(spellOrOptions, maybeOptions);
  return [
    createCodeMirrorAutocomplete(spell, { ...options, stripPrefix: false }),
    createCodeMirrorAutocomplete(spell, { ...options, stripPrefix: true }),
  ];
}
