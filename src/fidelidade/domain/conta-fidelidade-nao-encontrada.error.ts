import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class ContaFidelidadeNaoEncontrada extends ErroDominio {
  constructor(mensagem = 'O cliente não participa do programa de fidelidade.') {
    super('CONTA_FIDELIDADE_NAO_ENCONTRADA', mensagem, EnumTipoErroDominio.NAO_ENCONTRADO);
  }
}
