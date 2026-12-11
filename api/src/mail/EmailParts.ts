export interface EmailParts {
  subject: string;
  heading: string;
  paragraphs: string[];
  button: { label: string; url: string } | null;
  footer: { label: string; url: string } | null;
}
