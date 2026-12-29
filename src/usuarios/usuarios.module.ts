import { Module } from '@nestjs/common';
import { FidelidadeModule } from '../fidelidade/fidelidade.module';
import { PedidosModule } from '../pedidos/pedidos.module';
import { UnidadesModule } from '../unidades/unidades.module';
import { AlterarAtivoFuncionarioUseCase } from './app/alterar-ativo-funcionario.use-case';
import { BuscarUsuarioUseCase } from './app/buscar-usuario.use-case';
import { CadastrarClienteUseCase } from './app/cadastrar-cliente.use-case';
import { CadastrarFuncionarioUseCase } from './app/cadastrar-funcionario.use-case';
import { ConsultarDadosPessoaisUseCase } from './app/consultar-dados-pessoais.use-case';
import { ExcluirDadosPessoaisUseCase } from './app/excluir-dados-pessoais.use-case';
import { ListarFuncionariosUseCase } from './app/listar-funcionarios.use-case';
import { RedefinirSenhaUseCase } from './app/redefinir-senha.use-case';
import { TrocarPropriaSenhaUseCase } from './app/trocar-propria-senha.use-case';
import { GeradorMatricula } from './domain/gerador-matricula';
import { PasswordHasher } from './domain/password-hasher';
import { UsuarioRepository } from './domain/usuario.repository';
import { Argon2PasswordHasher } from './infra/argon2-password-hasher';
import { GeradorMatriculaAleatoria } from './infra/gerador-matricula-aleatoria';
import { PrismaUsuarioRepository } from './infra/prisma-usuario.repository';
import { FuncionariosController } from './interfaces/funcionarios.controller';
import { UsuariosController } from './interfaces/usuarios.controller';

@Module({
  imports: [UnidadesModule, PedidosModule, FidelidadeModule],
  controllers: [UsuariosController, FuncionariosController],
  providers: [
    CadastrarClienteUseCase,
    BuscarUsuarioUseCase,
    TrocarPropriaSenhaUseCase,
    RedefinirSenhaUseCase,
    CadastrarFuncionarioUseCase,
    ListarFuncionariosUseCase,
    AlterarAtivoFuncionarioUseCase,
    ExcluirDadosPessoaisUseCase,
    ConsultarDadosPessoaisUseCase,
    { provide: UsuarioRepository, useClass: PrismaUsuarioRepository },
    { provide: PasswordHasher, useClass: Argon2PasswordHasher },
    { provide: GeradorMatricula, useClass: GeradorMatriculaAleatoria },
  ],
  exports: [UsuarioRepository, PasswordHasher],
})
export class UsuariosModule {}
