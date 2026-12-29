import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class FuncionarioNaoEncontrado extends ErroDominio {
  constructor(id: number) {
    super('FUNCIONARIO_NAO_ENCONTRADO', `Funcionário ${id} não encontrado.`, EnumTipoErroDominio.NAO_ENCONTRADO);
  }
}
