export const EnumTipoErroDominio = {
  NAO_ENCONTRADO: 'NAO_ENCONTRADO',
  CONFLITO: 'CONFLITO',
  INVALIDO: 'INVALIDO',
  NAO_AUTENTICADO: 'NAO_AUTENTICADO',
  PROIBIDO: 'PROIBIDO',
} as const;

export type EnumTipoErroDominio = (typeof EnumTipoErroDominio)[keyof typeof EnumTipoErroDominio];

export abstract class ErroDominio extends Error {
  protected constructor(
    readonly codigo: string,
    mensagem: string,
    readonly tipo: EnumTipoErroDominio,
  ) {
    super(mensagem);
    this.name = new.target.name;
  }
}
