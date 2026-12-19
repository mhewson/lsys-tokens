// The app's only view of the data: the core contract, read through @lsys-tokens/core package exports.
// No token data is copied into this app; Vite bundles the published files at build time.
import tokensJson from '@lsys-tokens/core/dist/design-tokens/tokens.dtcg.json';
import manifest from '@lsys-tokens/core/manifest.json';

/** Schema version of the contract this app was written against (core/canonical/manifest.json). */
export const BUILT_FOR_SCHEMA = '0.23';
export const schemaVersion: string = manifest.schemaVersion;
export const schemaMatches = schemaVersion === BUILT_FOR_SCHEMA;

export type Status = 'active' | 'unverified';
export interface Source { system: string; id: string; iri: string }
export interface Meta {
  type: string;
  kind: string;
  sources: Source[];
  provenance: { iss: string; iat: string | null; retrieved: string | null };
  status: Status;
  context?: Record<string, unknown>;
}
export interface Token<V = unknown> {
  $value: V;
  $description?: string;
  $type?: string;
  $extensions: { 'org.lsys': Meta };
  key?: string;
}
import type { Rules, ProfilePoint } from './grammar';

export interface Turn { angle: string; sign: number }
export interface LSystem {
  angle: Record<string, Token<number>>;
  axiom: Token<string>;
  iterations: Token<number>;
  rules: Token<Rules>;
  shrink: Token<number>;
  widthRatio: Token<number>;
  turns: Token<Record<string, Turn>>;
}
interface Tokens {
  lsystem: Record<string, LSystem>;
  structure: Record<string, Token<string>>;
  taxon: Record<string, Token<string>>;
  alias?: Record<string, Token<string>>;
  [group: string]: unknown;
}

export const T = tokensJson as unknown as Tokens;
export const meta = (t: Token) => t.$extensions['org.lsys'];
export const isToken = (t: unknown): t is Token => !!t && typeof t === 'object' && '$value' in t;

const REF = /^\{([^{}]+)\}$/;
export const isRef = (v: unknown): v is string => typeof v === 'string' && REF.test(v);
export const refPath = (ref: string) => ref.match(REF)![1].split('.');

/** Follow a DTCG `{group.name}` reference to the token it names. Throws if it does not resolve. */
export function resolveRef(ref: string): Token {
  let node: unknown = T;
  for (const part of refPath(ref)) {
    node = node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined;
  }
  if (!isToken(node)) throw new Error(`Unresolved token reference ${ref}`);
  return node;
}

/** A token's value with any chain of references followed (an alias's $value is itself a reference). */
export function resolveValue(t: Token, seen = new Set<Token>()): unknown {
  if (seen.has(t)) throw new Error('Circular token reference');
  seen.add(t);
  return isRef(t.$value) ? resolveValue(resolveRef(t.$value), seen) : t.$value;
}

/** symbol -> [angle token name in this species' `angle` group, sign], resolving each turn's reference. */
export function turnBindings(species: string): Record<string, [string, number]> {
  const P = T.lsystem[species];
  const out: Record<string, [string, number]> = {};
  for (const [sym, { angle, sign }] of Object.entries(P.turns.$value)) {
    const target = resolveRef(angle);
    const name = Object.keys(P.angle).find(n => P.angle[n] === target);
    if (!name) throw new Error(`Turn ${sym} of ${species} points outside its angle group: ${angle}`);
    out[sym] = [name, sign];
  }
  return out;
}

/** A token's number, for {token} references in grammar expressions. Throws if it is not a number. */
export function tokenNumber(id: string): number {
  const v = resolveValue(resolveRef(`{${id}}`));
  if (typeof v !== 'number') throw new Error(`{${id}} is not a number token`);
  return v;
}

/** A token's profile along its parent axis (docs/PROFILES.md, #24), for profile() and sampled() in grammar expressions; undefined if it has none. */
export function tokenProfile(id: string): ProfilePoint[] | undefined {
  const p = (meta(resolveRef(`{${id}}`)).context?.profile as { points?: ProfilePoint[] } | undefined);
  return p?.points;
}
