import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Put, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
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
import { Publica } from '../../shared/interfaces/auth/publica.decorator';
import { UsuarioLogado } from '../../shared/interfaces/auth/usuario-logado.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { ParseIdPipe } from '../../shared/interfaces/validacao/parse-id.pipe';
import { AlterarSituacaoUnidadeUseCase } from '../app/alterar-situacao-unidade.use-case';
import { BuscarUnidadeUseCase } from '../app/buscar-unidade.use-case';
import { CriarUnidadeUseCase } from '../app/criar-unidade.use-case';
import { ListarUnidadesUseCase } from '../app/listar-unidades.use-case';
import { SubstituirUnidadeUseCase } from '../app/substituir-unidade.use-case';
import { AlterarSituacaoUnidadeDto } from './alterar-situacao-unidade.dto';
import { DadosUnidadeDto } from './dados-unidade.dto';
import { ListarUnidadesDto } from './listar-unidades.dto';
import { UnidadeDto, UnidadesPaginadasDto } from './unidade.dto';

@ApiTags('unidades')
@ApiUnprocessableEntityResponse({
  type: RespostaErroDto,
  description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
})
@Controller('unidades')
export class UnidadesController {
  constructor(
    private readonly listarUnidades: ListarUnidadesUseCase,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
    private readonly criarUnidade: CriarUnidadeUseCase,
    private readonly substituirUnidade: SubstituirUnidadeUseCase,
    private readonly alterarSituacaoUnidade: AlterarSituacaoUnidadeUseCase,
  ) {}

  @Get()
  @Publica()
  @ApiOperation({
    summary: 'Lista as unidades da rede',
    description: 'Rota pública, paginada e com filtros opcionais por situação e cidade.',
  })
  @ApiOkResponse({ type: UnidadesPaginadasDto })
  async listar(@Query() consulta: ListarUnidadesDto): Promise<UnidadesPaginadasDto> {
    const resultado = await this.listarUnidades.executar(
      { situacao: consulta.situacao, cidade: consulta.cidade },
      consulta.paraPaginacao(),
    );

    return {
      ...resultado,
      itens: resultado.itens.map((unidade) => UnidadeDto.deUnidade(unidade)),
    };
  }

  @Get(':id')
  @Publica()
  @ApiOperation({
    summary: 'Consulta uma unidade',
    description: 'Rota pública.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: UnidadeDto })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Unidade não encontrada (UNIDADE_NAO_ENCONTRADA)',
  })
  async buscar(@Param('id', ParseIdPipe) id: number): Promise<UnidadeDto> {
    return UnidadeDto.deUnidade(await this.buscarUnidade.executar(id));
  }

  @Post()
  @Autenticado(EnumPerfil.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Cadastra uma unidade',
    description: 'Somente ADMIN. A unidade é criada com a situação FECHADA.',
  })
  @ApiCreatedResponse({ type: UnidadeDto })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  async criar(@Body() dados: DadosUnidadeDto): Promise<UnidadeDto> {
    return UnidadeDto.deUnidade(await this.criarUnidade.executar(dados));
  }

  @Put(':id')
  @Autenticado(EnumPerfil.ADMIN)
  @ApiOperation({
    summary: 'Substitui os dados cadastrais de uma unidade',
    description: 'Somente ADMIN. Todos os campos são obrigatórios. A situação não é alterada por esta rota.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: UnidadeDto })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Unidade não encontrada (UNIDADE_NAO_ENCONTRADA)',
  })
  async substituir(@Param('id', ParseIdPipe) id: number, @Body() dados: DadosUnidadeDto): Promise<UnidadeDto> {
    return UnidadeDto.deUnidade(await this.substituirUnidade.executar(id, dados));
  }

  @Patch(':id/situacao')
  @Autenticado(EnumPerfil.ADMIN, EnumPerfil.GERENTE)
  @ApiOperation({
    summary: 'Abre ou fecha uma unidade',
    description:
      'Aceita apenas o campo situacao (ABERTA ou FECHADA). ADMIN altera qualquer unidade; GERENTE, só a própria (RN12).',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: UnidadeDto })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Unidade não encontrada (UNIDADE_NAO_ENCONTRADA)',
  })
  async alterarSituacao(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Param('id', ParseIdPipe) id: number,
    @Body() dados: AlterarSituacaoUnidadeDto,
  ): Promise<UnidadeDto> {
    return UnidadeDto.deUnidade(await this.alterarSituacaoUnidade.executar(usuario, id, dados.situacao));
  }
}
