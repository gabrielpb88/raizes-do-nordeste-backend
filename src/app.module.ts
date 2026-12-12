import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module';
import { validarVariaveisAmbiente } from './shared/infra/configuracao/variaveis-ambiente';
import { SharedModule } from './shared/shared.module';
import { UnidadesModule } from './unidades/unidades.module';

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
  ],
})
export class AppModule {}
