export interface SearchField {
  value: string;
  weight: number;
}

export interface SearchMatch<T> {
  item: T;
  score: number;
}
