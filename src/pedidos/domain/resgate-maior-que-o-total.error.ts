import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class ResgateMaiorQueOTotal extends ErroDominio {
  constructor(pontos: number, maximo: number) {
    super(
      'RESGATE_MAIOR_QUE_O_TOTAL',
      `O resgate de ${pontos} pontos passa do total do pedido; o máximo é ${maximo} pontos.`,
      EnumTipoErroDominio.INVALIDO,
    );
  }
}
