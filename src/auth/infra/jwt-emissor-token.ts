import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { EmissorToken, TokenEmitido } from '../domain/emissor-token';
import { PayloadToken } from './payload-token';

@Injectable()
export class JwtEmissorToken extends EmissorToken {
  constructor(private readonly jwt: JwtService) {
    super();
  }

  async emitir(usuario: UsuarioAutenticado): Promise<TokenEmitido> {
    const payload: PayloadToken = {
      sub: usuario.id,
      perfil: usuario.perfil,
      unidadeId: usuario.unidadeId,
    };
    const token = await this.jwt.signAsync(payload);
    const { exp } = this.jwt.decode<{ exp: number }>(token);

    return { token, expiraEm: new Date(exp * 1000) };
  }
}
