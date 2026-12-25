import N from './n-numbers.js';
import S from './s-logic.js';
import Q from './q-quadratic.js';
import T from './t-trig.js';
import D from './d-data.js';
import C from './c-count.js';
import P from './p-prob.js';
import G from './g-geometry.js';
import Z from './z-integer.js';

/** 学習する順（前提になる単元が必ず先に来る） */
export const UNITS = [N, S, Q, T, D, C, P, G, Z];
UNITS.forEach((u) => u.skills.forEach((s) => (s.u = u.id)));
export const SKILLS = UNITS.flatMap((u) => u.skills);
export const byId = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
