import {tokenize as base} from './base/runtime.mjs';
import {learnedPost} from './learned-abbr.mjs';
export function tokenize(s){const r=base(s);return /[.ฯ]/u.test(s)?learnedPost(r):r}
