// The data behind /risk-checker, as returned by getRiskCheckerData() in lib/api.js.
// It is edited in the admin and served by bdgy-api (GET /public/risk-checker).
// The project is JavaScript; these types are used through JSDoc in match.mjs (editors pick them up).
// validateRiskData() in match.mjs enforces the cross-references TypeScript can't (tags and themes that must exist).

export type InputKey = 'industry' | 'model' | 'customer' | 'revenue' | 'acquisition' | 'dependencies';

export interface RiskInput {
  label: string;
  /** How much this question counts towards a match. */
  weight: number;
  /** Option key -> display text. */
  options: Record<string, string>;
}

export interface RiskTheme {
  label: string;
  /** The question shown to the founder. */
  question: string;
}

export interface CaseRisk {
  text: string;
  /** A key of RiskData.themes. */
  theme: string;
}

export interface RiskCase {
  slug: string;
  name: string;
  sector: string;
  years: string;
  outcome: string;
  /** True when the case study only infers its causes. */
  causesInferred: boolean;
  /** One array of option keys per input. */
  tags: Record<InputKey, string[]>;
  risks: CaseRisk[];
  mainSource: { title: string; url: string };
}

export interface RiskData {
  inputs: Record<InputKey, RiskInput>;
  themes: Record<string, RiskTheme>;
  /** Dependency option key -> theme key. */
  dependencyToTheme: Record<string, string>;
  cases: RiskCase[];
}

/** The founder's answers: option keys per input. Missing or empty groups are ignored. */
export type Answers = Partial<Record<InputKey, string[]>>;

export type MatchLabel = 'strong' | 'partial' | 'weak';

export interface SharedAnswer {
  input: InputKey;
  key: string;
  label: string;
}

export interface CaseMatch {
  case: RiskCase;
  /** 0 to 1. */
  match: number;
  /** Rounded percentage, 0 to 100. */
  percent: number;
  label: MatchLabel;
  shared: SharedAnswer[];
}

export interface ThemeGroup {
  theme: string;
  label: string;
  question: string;
  /** matched: from the shown cases; dependency: the founder listed a dependency; overall: added for thin matches. */
  kind: 'matched' | 'dependency' | 'overall';
  /** Shown cases with this theme (matched), or archive-wide cases with it (overall). */
  count: number;
  /** Number of shown cases (matched) or of all cases (overall). */
  of: number;
  risks: { text: string; caseName: string; slug: string }[];
}

export interface MatchResult {
  answered: boolean;
  total: number;
  ranked: CaseMatch[];
  shown: CaseMatch[];
  strong: number;
  partial: number;
  thin: boolean;
  themeGroups: ThemeGroup[];
  questions: { theme: string; question: string; label: string }[];
}
