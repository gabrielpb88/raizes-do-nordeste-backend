import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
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
import type { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { Autenticado } from '../../shared/interfaces/auth/autenticado.decorator';
import { Publica } from '../../shared/interfaces/auth/publica.decorator';
import { UsuarioLogado } from '../../shared/interfaces/auth/usuario-logado.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { ParseIdPipe } from '../../shared/interfaces/validacao/parse-id.pipe';
import { BuscarUsuarioUseCase } from '../app/buscar-usuario.use-case';
import { CadastrarClienteUseCase } from '../app/cadastrar-cliente.use-case';
import { RedefinirSenhaUseCase } from '../app/redefinir-senha.use-case';
import { TrocarPropriaSenhaUseCase } from '../app/trocar-propria-senha.use-case';
import { CadastrarClienteDto } from './cadastrar-cliente.dto';
import { RedefinirSenhaDto, TrocarPropriaSenhaDto } from './senhas.dto';
import { UsuarioDto } from './usuario.dto';

@ApiTags('usuarios')
@Controller('usuarios')
export class UsuariosController {
  constructor(
    private readonly cadastrarCliente: CadastrarClienteUseCase,
    private readonly buscarUsuario: BuscarUsuarioUseCase,
    private readonly trocarPropriaSenha: TrocarPropriaSenhaUseCase,
    private readonly redefinirSenha: RedefinirSenhaUseCase,
  ) {}

  @Post()
  @Publica()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Cadastra um cliente',
    description:
      'Rota pública (RF01). Coleta só nome, e-mail e senha; o CPF fica para a adesão à fidelidade.',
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
  async consultarProprio(
    @UsuarioLogado() usuario: UsuarioAutenticado,
  ): Promise<UsuarioDto> {
    return UsuarioDto.deUsuario(await this.buscarUsuario.executar(usuario.id));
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
  async trocarSenha(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Body() dados: TrocarPropriaSenhaDto,
  ): Promise<void> {
    await this.trocarPropriaSenha.executar(
      usuario,
      dados.senhaAtual,
      dados.novaSenha,
    );
  }

  @Patch(':id/senha')
  @Autenticado('ADMIN', 'GERENTE')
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
