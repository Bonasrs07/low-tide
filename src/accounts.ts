import data from '../data/accounts.json';
import { readCsv } from '../engine/csv';
import type { Post } from '../engine/types';

export interface Account {
  id: string;
  name: string;
  about: string;
  /** The days that the numbers cover, which is not the same as the first and the last post. */
  from: string;
  to: string;
  posts: Post[];
}

export const accounts: Account[] = data.map(({ csv, ...account }) => ({ ...account, posts: readCsv(csv.join('\n')) }));
