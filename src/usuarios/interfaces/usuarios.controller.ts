import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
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
import { Publica } from '../../shared/interfaces/auth/publica.decorator';
import { UsuarioLogado } from '../../shared/interfaces/auth/usuario-logado.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { ParseIdPipe } from '../../shared/interfaces/validacao/parse-id.pipe';
import { BuscarUsuarioUseCase } from '../app/buscar-usuario.use-case';
import { CadastrarClienteUseCase } from '../app/cadastrar-cliente.use-case';
import { ConsultarDadosPessoaisUseCase } from '../app/consultar-dados-pessoais.use-case';
import { ExcluirDadosPessoaisUseCase } from '../app/excluir-dados-pessoais.use-case';
import { RedefinirSenhaUseCase } from '../app/redefinir-senha.use-case';
import { TrocarPropriaSenhaUseCase } from '../app/trocar-propria-senha.use-case';
import { CadastrarClienteDto } from './cadastrar-cliente.dto';
import { DadosPessoaisDto } from './dados-pessoais.dto';
import { ExcluirDadosPessoaisDto, RedefinirSenhaDto, TrocarPropriaSenhaDto } from './senhas.dto';
import { UsuarioDto } from './usuario.dto';

@ApiTags('usuarios')
@Controller('usuarios')
export class UsuariosController {
  constructor(
    private readonly cadastrarCliente: CadastrarClienteUseCase,
    private readonly buscarUsuario: BuscarUsuarioUseCase,
    private readonly trocarPropriaSenha: TrocarPropriaSenhaUseCase,
    private readonly redefinirSenha: RedefinirSenhaUseCase,
    private readonly excluirDadosPessoais: ExcluirDadosPessoaisUseCase,
    private readonly consultarDadosPessoais: ConsultarDadosPessoaisUseCase,
  ) {}

  @Post()
  @Publica()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Cadastra um cliente',
    description: 'Rota pública (RF01). Coleta só nome, e-mail e senha; o CPF fica para a adesão à fidelidade.',
  })
  @ApiCreatedResponse({ type: UsuarioDto })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
  })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiConflictResponse({
    type: RespostaErroDto,
    description: 'E-mail já cadastrado (EMAIL_JA_CADASTRADO)',
  })
  async cadastrar(@Body() dados: CadastrarClienteDto): Promise<UsuarioDto> {
    return UsuarioDto.deUsuario(await this.cadastrarCliente.executar(dados));
  }

  @Get('me')
  @Autenticado()
  @ApiOperation({
    summary: 'Consulta os dados do usuário logado',
    description: 'Qualquer perfil autenticado.',
  })
  @ApiOkResponse({ type: UsuarioDto })
  async consultarProprio(@UsuarioLogado() usuario: UsuarioAutenticado): Promise<UsuarioDto> {
    return UsuarioDto.deUsuario(await this.buscarUsuario.executar(usuario.id));
  }

  @Get('me/dados')
  @Autenticado()
  @ApiOperation({
    summary: 'Consulta os dados pessoais tratados sobre o próprio usuário',
    description:
      'Qualquer perfil autenticado, só sobre si mesmo (RF13, direito de acesso da LGPD). Devolve o cadastro, a conta de fidelidade com o CPF completo, todos os consentimentos (inclusive os revogados) e um resumo dos pedidos e dos movimentos de pontos. Nunca devolve a senha. Cada consulta é registrada na auditoria (DADOS_PESSOAIS_CONSULTADOS).',
  })
  @ApiOkResponse({ type: DadosPessoaisDto })
  async consultarDados(@UsuarioLogado() usuario: UsuarioAutenticado): Promise<DadosPessoaisDto> {
    return DadosPessoaisDto.deDados(await this.consultarDadosPessoais.executar(usuario));
  }

  @Patch('me/senha')
  @Autenticado()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Troca a própria senha',
    description:
      'Qualquer perfil autenticado, informando a senha atual. Senha atual errada resulta em 422 SENHA_ATUAL_INCORRETA.',
  })
  @ApiNoContentResponse({ description: 'Senha alterada' })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
  })
  async trocarSenha(@UsuarioLogado() usuario: UsuarioAutenticado, @Body() dados: TrocarPropriaSenhaDto): Promise<void> {
    await this.trocarPropriaSenha.executar(usuario, dados.senhaAtual, dados.novaSenha);
  }

  @Post('me/exclusao')
  @Autenticado(EnumPerfil.CLIENTE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Exclui os dados pessoais do próprio cliente (anonimização)',
    description:
      'Só o CLIENTE, para a própria conta, confirmando a senha (RF13, RN14). O nome é substituído, o e-mail é apagado e a senha deixa de valer: o login e o token atual param de funcionar, e o e-mail fica livre para um novo cadastro. O CPF da fidelidade é apagado, o saldo de pontos é descartado e os consentimentos ativos são revogados. Pedidos, pagamentos e históricos ficam, sem identificação pessoal. Recusada enquanto houver pedido do cliente em andamento (AGUARDANDO_PAGAMENTO até PRONTO). Registrada na auditoria (CLIENTE_ANONIMIZADO).',
  })
  @ApiNoContentResponse({ description: 'Dados anonimizados' })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Senha ausente (VALIDATION_ERROR) ou incorreta (SENHA_ATUAL_INCORRETA)',
  })
  @ApiConflictResponse({
    type: RespostaErroDto,
    description: 'Cliente com pedidos em andamento (PEDIDOS_EM_ANDAMENTO)',
  })
  async excluirDados(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Body() dados: ExcluirDadosPessoaisDto,
  ): Promise<void> {
    await this.excluirDadosPessoais.executar(usuario, dados.senha);
  }

  @Patch(':id/senha')
  @Autenticado(EnumPerfil.ADMIN, EnumPerfil.GERENTE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Redefine a senha de outro usuário',
    description:
      'ADMIN redefine a senha de qualquer usuário; GERENTE, só de ATENDENTE e COZINHA da própria unidade. Não exige a senha atual.',
  })
  @ApiParam({ name: 'id', type: Number, example: 3 })
  @ApiNoContentResponse({ description: 'Senha redefinida' })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
  })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Usuário não encontrado (USUARIO_NAO_ENCONTRADO)',
  })
  async redefinir(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Param('id', ParseIdPipe) id: number,
    @Body() dados: RedefinirSenhaDto,
  ): Promise<void> {
    await this.redefinirSenha.executar(usuario, id, dados.novaSenha);
  }
}
