import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class UsuarioNaoEncontrado extends ErroDominio {
  constructor(id: number) {
    super('USUARIO_NAO_ENCONTRADO', `Usuário ${id} não encontrado.`, EnumTipoErroDominio.NAO_ENCONTRADO);
  }
}
