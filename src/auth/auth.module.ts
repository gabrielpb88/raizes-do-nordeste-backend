import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { VariaveisAmbiente } from '../shared/infra/configuracao/variaveis-ambiente';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { AutenticarUseCase } from './app/autenticar.use-case';
import { EmissorToken } from './domain/emissor-token';
import { JwtEmissorToken } from './infra/jwt-emissor-token';
import { JwtStrategy } from './infra/jwt.strategy';
import { AuthController } from './interfaces/auth.controller';
import { JwtAuthGuard } from './interfaces/jwt-auth.guard';
import { RolesGuard } from './interfaces/roles.guard';

function lerExpiracao(valor: string): JwtSignOptions['expiresIn'] {
  return (
    /^\d+$/.test(valor) ? Number(valor) : valor
  ) as JwtSignOptions['expiresIn'];
}

@Module({
  imports: [
    UsuariosModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configuracao: ConfigService<VariaveisAmbiente, true>) => ({
        secret: configuracao.get('JWT_SECRET', { infer: true }),
        signOptions: {
          algorithm: 'HS256',
          expiresIn: lerExpiracao(
            configuracao.get('JWT_EXPIRES_IN', { infer: true }),
          ),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AutenticarUseCase,
    JwtStrategy,
    { provide: EmissorToken, useClass: JwtEmissorToken },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
