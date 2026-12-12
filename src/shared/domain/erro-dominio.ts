export type TipoErroDominio = 'NAO_ENCONTRADO' | 'CONFLITO' | 'INVALIDO';

export abstract class ErroDominio extends Error {
  protected constructor(
    readonly codigo: string,
    mensagem: string,
    readonly tipo: TipoErroDominio,
  ) {
    super(mensagem);
    this.name = new.target.name;
  }
}
