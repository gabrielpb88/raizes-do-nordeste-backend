import { ErroDominio } from './erro-dominio';

export class AcessoNegado extends ErroDominio {
  constructor(mensagem: string) {
    super('ACESSO_NEGADO', mensagem, 'PROIBIDO');
  }
}
