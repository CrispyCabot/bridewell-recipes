export interface AskChoice<T> {
  label: string;
  value: T;
  style?: 'primary' | 'danger' | 'secondary';
}
