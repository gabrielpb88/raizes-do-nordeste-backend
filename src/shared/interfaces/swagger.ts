import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { RespostaErroDto } from './erros/resposta-erro.dto';

export const CAMINHO_SWAGGER = 'docs';

export function configurarSwagger(app: INestApplication): void {
  const configuracao = new DocumentBuilder()
    .setTitle('API Raízes do Nordeste')
    .setDescription(
      'API da rede de lanchonetes Raízes do Nordeste. Rotas protegidas exigem o token JWT no cabeçalho Authorization (Bearer). ' +
        'Todas as falhas seguem o formato RespostaErroDto.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const documento = SwaggerModule.createDocument(app, configuracao, {
    extraModels: [RespostaErroDto],
  });

  SwaggerModule.setup(CAMINHO_SWAGGER, app, documento);
}
