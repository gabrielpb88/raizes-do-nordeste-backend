import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { EstoqueModule } from './estoque/estoque.module';
import { FidelidadeModule } from './fidelidade/fidelidade.module';
import { HealthModule } from './health/health.module';
import { PagamentosModule } from './pagamentos/pagamentos.module';
import { PedidosModule } from './pedidos/pedidos.module';
import { ProdutosModule } from './produtos/produtos.module';
import { RelatoriosModule } from './relatorios/relatorios.module';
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
    ProdutosModule,
    EstoqueModule,
    PedidosModule,
    PagamentosModule,
    FidelidadeModule,
    RelatoriosModule,
  ],
})
export class AppModule {}
