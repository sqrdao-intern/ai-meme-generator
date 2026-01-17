
export interface MemeText {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  isUppercase: boolean;
  fontWeight: string;
  strokeColor: string;
  strokeWidth: number;
}

export interface MemeTemplate {
  id: string;
  url: string;
  name: string;
}

export type Tool = 'text' | 'select';
