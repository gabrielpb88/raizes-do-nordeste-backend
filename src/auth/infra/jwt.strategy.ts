import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { VariaveisAmbiente } from '../../shared/infra/configuracao/variaveis-ambiente';
import { UsuarioRepository } from '../../usuarios/domain/usuario.repository';
import { PayloadToken } from './payload-token';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configuracao: ConfigService<VariaveisAmbiente, true>,
    private readonly usuarios: UsuarioRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configuracao.get('JWT_SECRET', { infer: true }),
      algorithms: ['HS256'],
    });
  }

  async validate(payload: PayloadToken): Promise<UsuarioAutenticado> {
    const usuario = await this.usuarios.buscarPorId(payload.sub);

    if (!usuario?.ativo) {
      throw new UnauthorizedException();
    }

    return usuario.paraAutenticado();
  }
}
