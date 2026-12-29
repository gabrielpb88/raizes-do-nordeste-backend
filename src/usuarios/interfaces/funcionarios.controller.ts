import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { EnumPerfil } from '../../shared/domain/perfil';
import type { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { Autenticado } from '../../shared/interfaces/auth/autenticado.decorator';
import { UsuarioLogado } from '../../shared/interfaces/auth/usuario-logado.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { ParseIdPipe } from '../../shared/interfaces/validacao/parse-id.pipe';
import { AlterarAtivoFuncionarioUseCase } from '../app/alterar-ativo-funcionario.use-case';
import { CadastrarFuncionarioUseCase } from '../app/cadastrar-funcionario.use-case';
import { ListarFuncionariosUseCase } from '../app/listar-funcionarios.use-case';
import { AlterarAtivoDto } from '../../shared/interfaces/alterar-ativo.dto';
import { CadastrarFuncionarioDto } from './cadastrar-funcionario.dto';
import { ListarFuncionariosDto } from './listar-funcionarios.dto';
import { FuncionariosPaginadosDto, UsuarioDto } from './usuario.dto';

@ApiTags('usuarios')
@ApiUnprocessableEntityResponse({
  type: RespostaErroDto,
  description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
})
@Autenticado(EnumPerfil.ADMIN, EnumPerfil.GERENTE)
@Controller('usuarios/funcionarios')
export class FuncionariosController {
  constructor(
    private readonly cadastrarFuncionario: CadastrarFuncionarioUseCase,
    private readonly listarFuncionarios: ListarFuncionariosUseCase,
    private readonly alterarAtivoFuncionario: AlterarAtivoFuncionarioUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Cadastra um funcionário',
    description:
      'ADMIN cadastra ATENDENTE, COZINHA e GERENTE em qualquer unidade; GERENTE cadastra ATENDENTE e COZINHA na própria unidade. A matrícula de quatro dígitos é gerada pelo sistema e devolvida na resposta.',
  })
  @ApiCreatedResponse({ type: UsuarioDto })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Unidade não encontrada (UNIDADE_NAO_ENCONTRADA)',
  })
  @ApiConflictResponse({
    type: RespostaErroDto,
    description: 'Nenhuma matrícula livre encontrada (MATRICULA_INDISPONIVEL)',
  })
  async cadastrar(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Body() dados: CadastrarFuncionarioDto,
  ): Promise<UsuarioDto> {
    return UsuarioDto.deUsuario(await this.cadastrarFuncionario.executar(usuario, dados));
  }

  @Get()
  @ApiOperation({
    summary: 'Lista funcionários',
    description:
      'ADMIN lista ATENDENTE, COZINHA e GERENTE de toda a rede; GERENTE lista ATENDENTE e COZINHA da própria unidade.',
  })
  @ApiOkResponse({ type: FuncionariosPaginadosDto })
  async listar(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Query() consulta: ListarFuncionariosDto,
  ): Promise<FuncionariosPaginadosDto> {
    const resultado = await this.listarFuncionarios.executar(
      usuario,
      {
        perfil: consulta.perfil,
        unidadeId: consulta.unidadeId,
        ativo: consulta.ativo,
      },
      consulta.paraPaginacao(),
    );

    return {
      ...resultado,
      itens: resultado.itens.map((item) => UsuarioDto.deUsuario(item)),
    };
  }

  @Patch(':id/ativo')
  @ApiOperation({
    summary: 'Ativa ou desativa um funcionário',
    description: 'Funcionário inativo não consegue fazer login, e o token que ele já tinha deixa de valer.',
  })
  @ApiParam({ name: 'id', type: Number, example: 3 })
  @ApiOkResponse({ type: UsuarioDto })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Funcionário não encontrado (FUNCIONARIO_NAO_ENCONTRADO)',
  })
  async alterarAtivo(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Param('id', ParseIdPipe) id: number,
    @Body() dados: AlterarAtivoDto,
  ): Promise<UsuarioDto> {
    return UsuarioDto.deUsuario(await this.alterarAtivoFuncionario.executar(usuario, id, dados.ativo));
  }
}
