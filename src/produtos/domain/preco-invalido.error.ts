import { ErroDominio } from '../../shared/domain/erro-dominio';

export class PrecoInvalido extends ErroDominio {
  constructor() {
    super('PRECO_INVALIDO', 'O preço deve ser maior que zero.', 'INVALIDO');
  }
}
