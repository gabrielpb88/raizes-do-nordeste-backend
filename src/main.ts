import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { VariaveisAmbiente } from './shared/infra/configuracao/variaveis-ambiente';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configuracao =
    app.get<ConfigService<VariaveisAmbiente, true>>(ConfigService);
  await app.listen(configuracao.get('PORT', { infer: true }));
}
void bootstrap();
