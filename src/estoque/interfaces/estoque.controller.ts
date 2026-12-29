import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { EnumPerfil } from '../../shared/domain/perfil';
import type { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { Autenticado } from '../../shared/interfaces/auth/autenticado.decorator';
import { UsuarioLogado } from '../../shared/interfaces/auth/usuario-logado.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { ConsultarSaldosUseCase } from '../app/consultar-saldos.use-case';
import { ListarMovimentacoesUseCase } from '../app/listar-movimentacoes.use-case';
import { RegistrarMovimentacaoEstoqueUseCase } from '../app/registrar-movimentacao-estoque.use-case';
import { ConsultarEstoqueDto } from './consultar-estoque.dto';
import { ListarMovimentacoesDto } from './listar-movimentacoes.dto';
import {
  MovimentacaoEstoqueDto,
  MovimentacaoRegistradaDto,
  MovimentacoesPaginadasDto,
} from './movimentacao-estoque.dto';
import { RegistrarMovimentacaoDto } from './registrar-movimentacao.dto';
import { SaldoEmEstoqueDto, SaldosPaginadosDto } from './saldo-em-estoque.dto';

const UNIDADE_NAO_ENCONTRADA = {
  type: RespostaErroDto,
  description: 'Unidade não encontrada (UNIDADE_NAO_ENCONTRADA)',
};

@ApiTags('estoque')
@ApiUnprocessableEntityResponse({
  type: RespostaErroDto,
  description: 'Dados da requisição inválidos (VALIDATION_ERROR)',
})
@Controller('estoque')
export class EstoqueController {
  constructor(
    private readonly consultarSaldos: ConsultarSaldosUseCase,
    private readonly registrarMovimentacao: RegistrarMovimentacaoEstoqueUseCase,
    private readonly listarMovimentacoes: ListarMovimentacoesUseCase,
  ) {}

  @Get()
  @Autenticado(EnumPerfil.ADMIN, EnumPerfil.GERENTE, EnumPerfil.ATENDENTE, EnumPerfil.COZINHA)
  @ApiOperation({
    summary: 'Consulta o saldo dos produtos de uma unidade',
    description:
      'Paginado e ordenado pelo nome do produto. Traz todos os produtos vinculados à unidade, ativos ou não no cardápio. ADMIN consulta qualquer unidade; a equipe, só a própria (RN12).',
  })
  @ApiOkResponse({ type: SaldosPaginadosDto })
  @ApiNotFoundResponse(UNIDADE_NAO_ENCONTRADA)
  async consultar(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Query() consulta: ConsultarEstoqueDto,
  ): Promise<SaldosPaginadosDto> {
    const resultado = await this.consultarSaldos.executar(
      usuario,
      consulta.unidadeId,
      { produtoId: consulta.produtoId },
      consulta.paraPaginacao(),
    );

    return {
      ...resultado,
      itens: resultado.itens.map((saldo) => SaldoEmEstoqueDto.deSaldo(saldo)),
    };
  }

  @Post('movimentacoes')
  @Autenticado(EnumPerfil.ADMIN, EnumPerfil.GERENTE, EnumPerfil.ATENDENTE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registra uma entrada ou saída de estoque',
    description:
      'ADMIN movimenta qualquer unidade; GERENTE e ATENDENTE, só a própria (RN12). A entrada de um produto ainda sem vínculo com a unidade cria o vínculo inativo no cardápio. A saída nunca deixa o saldo negativo, mesmo com pedidos simultâneos (RNF07).',
  })
  @ApiCreatedResponse({ type: MovimentacaoRegistradaDto })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Unidade ou produto não encontrados (UNIDADE_NAO_ENCONTRADA, PRODUTO_NAO_ENCONTRADO)',
  })
  @ApiConflictResponse({
    type: RespostaErroDto,
    description: 'Saída maior que o saldo (ESTOQUE_INSUFICIENTE)',
  })
  async registrar(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Body() dados: RegistrarMovimentacaoDto,
  ): Promise<MovimentacaoRegistradaDto> {
    return MovimentacaoRegistradaDto.deRegistro(
      await this.registrarMovimentacao.executar(usuario, dados.paraDadosMovimentacao()),
    );
  }

  @Get('movimentacoes')
  @Autenticado(EnumPerfil.ADMIN, EnumPerfil.GERENTE, EnumPerfil.ATENDENTE, EnumPerfil.COZINHA)
  @ApiOperation({
    summary: 'Lista o histórico de movimentações de uma unidade',
    description:
      'Paginado, da mais recente para a mais antiga, com filtros opcionais por produto e tipo. ADMIN consulta qualquer unidade; a equipe, só a própria (RN12).',
  })
  @ApiOkResponse({ type: MovimentacoesPaginadasDto })
  @ApiNotFoundResponse(UNIDADE_NAO_ENCONTRADA)
  async listar(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Query() consulta: ListarMovimentacoesDto,
  ): Promise<MovimentacoesPaginadasDto> {
    const resultado = await this.listarMovimentacoes.executar(
      usuario,
      {
        unidadeId: consulta.unidadeId,
        produtoId: consulta.produtoId,
        tipo: consulta.tipo,
      },
      consulta.paraPaginacao(),
    );

    return {
      ...resultado,
      itens: resultado.itens.map((movimentacao) => MovimentacaoEstoqueDto.deMovimentacao(movimentacao)),
    };
  }
}
