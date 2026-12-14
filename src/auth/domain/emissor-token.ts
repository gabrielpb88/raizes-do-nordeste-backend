import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';

export interface TokenEmitido {
  token: string;
  expiraEm: Date;
}

export abstract class EmissorToken {
  abstract emitir(usuario: UsuarioAutenticado): Promise<TokenEmitido>;
}
