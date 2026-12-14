import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { validarVariaveisAmbiente } from './shared/infra/configuracao/variaveis-ambiente';
import { SharedModule } from './shared/shared.module';
import { UnidadesModule } from './unidades/unidades.module';
import { UsuariosModule } from './usuarios/usuarios.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validarVariaveisAmbiente,
    }),
    SharedModule,
    HealthModule,
    UnidadesModule,
    UsuariosModule,
    AuthModule,
  ],
})
export class AppModule {}
