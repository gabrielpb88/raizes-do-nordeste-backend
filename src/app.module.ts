import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module';
import { validarVariaveisAmbiente } from './shared/infra/configuracao/variaveis-ambiente';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validarVariaveisAmbiente,
    }),
    HealthModule,
  ],
})
export class AppModule {}
