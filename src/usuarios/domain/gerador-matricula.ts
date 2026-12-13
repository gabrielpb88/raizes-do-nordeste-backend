export const FORMATO_MATRICULA = /^\d{4}$/;

export abstract class GeradorMatricula {
  abstract gerar(): string;
}
