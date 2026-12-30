import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { EnumPerfil } from '../../shared/domain/perfil';
import { Autenticado } from '../../shared/interfaces/auth/autenticado.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { ConsultarVendasPorCanalUseCase } from '../app/consultar-vendas-por-canal.use-case';
import { ConsultarVendasPorProdutoUseCase } from '../app/consultar-vendas-por-produto.use-case';
import { ConsultarVendasPorUnidadeUseCase } from '../app/consultar-vendas-por-unidade.use-case';
import { ConsultarVendasDto } from './consultar-vendas.dto';
import { VendasPorCanalDto, VendasPorProdutoDto, VendasPorUnidadeDto } from './relatorio-vendas.dto';

const REGRAS_DO_RELATORIO =
  'Só para ADMIN (RF14). Conta como venda o pedido com pagamento aprovado (PAGAMENTO_APROVADO, EM_PREPARO, PRONTO ou ENTREGUE), pela data de criação; cancelados e pedidos aguardando pagamento ficam de fora. Período padrão: do dia 1 do mês atual até hoje, no horário de Brasília. Filtros opcionais de unidade e canal.';

const PERIODO_INVALIDO = {
  type: RespostaErroDto,
  description: 'Filtros inválidos (VALIDATION_ERROR) ou data inicial posterior à final (PERIODO_INVALIDO)',
};

const UNIDADE_NAO_ENCONTRADA = {
  type: RespostaErroDto,
  description: 'Unidade do filtro não encontrada (UNIDADE_NAO_ENCONTRADA)',
};

@ApiTags('relatorios')
@Controller('relatorios/vendas')
export class RelatoriosController {
  constructor(
    private readonly vendasPorUnidade: ConsultarVendasPorUnidadeUseCase,
    private readonly vendasPorCanal: ConsultarVendasPorCanalUseCase,
    private readonly vendasPorProduto: ConsultarVendasPorProdutoUseCase,
  ) {}

  @Get('unidades')
  @Autenticado(EnumPerfil.ADMIN)
  @ApiOperation({
    summary: 'Vendas consolidadas por unidade',
    description: `${REGRAS_DO_RELATORIO} Traz pedidos, subtotal, desconto de pontos e total pago por unidade.`,
  })
  @ApiOkResponse({ type: VendasPorUnidadeDto })
  @ApiUnprocessableEntityResponse(PERIODO_INVALIDO)
  @ApiNotFoundResponse(UNIDADE_NAO_ENCONTRADA)
  async porUnidade(@Query() consulta: ConsultarVendasDto): Promise<VendasPorUnidadeDto> {
    return VendasPorUnidadeDto.deRelatorio(await this.vendasPorUnidade.executar(consulta.paraConsulta()));
  }

  @Get('canais')
  @Autenticado(EnumPerfil.ADMIN)
  @ApiOperation({
    summary: 'Vendas consolidadas por canal',
    description: `${REGRAS_DO_RELATORIO} Traz pedidos, subtotal, desconto de pontos e total pago por canal de venda.`,
  })
  @ApiOkResponse({ type: VendasPorCanalDto })
  @ApiUnprocessableEntityResponse(PERIODO_INVALIDO)
  @ApiNotFoundResponse(UNIDADE_NAO_ENCONTRADA)
  async porCanal(@Query() consulta: ConsultarVendasDto): Promise<VendasPorCanalDto> {
    return VendasPorCanalDto.deRelatorio(await this.vendasPorCanal.executar(consulta.paraConsulta()));
  }

  @Get('produtos')
  @Autenticado(EnumPerfil.ADMIN)
  @ApiOperation({
    summary: 'Vendas consolidadas por produto',
    description: `${REGRAS_DO_RELATORIO} Traz a quantidade vendida e a receita de cada produto, pelo preço do momento da venda e sem o desconto de pontos, do mais vendido para o menos vendido.`,
  })
  @ApiOkResponse({ type: VendasPorProdutoDto })
  @ApiUnprocessableEntityResponse(PERIODO_INVALIDO)
  @ApiNotFoundResponse(UNIDADE_NAO_ENCONTRADA)
  async porProduto(@Query() consulta: ConsultarVendasDto): Promise<VendasPorProdutoDto> {
    return VendasPorProdutoDto.deRelatorio(await this.vendasPorProduto.executar(consulta.paraConsulta()));
  }
}
