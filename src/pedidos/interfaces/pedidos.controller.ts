import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { EnumPerfil } from '../../shared/domain/perfil';
import type { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { AutenticacaoOpcional } from '../../shared/interfaces/auth/autenticacao-opcional.decorator';
import { Autenticado } from '../../shared/interfaces/auth/autenticado.decorator';
import { UsuarioLogado } from '../../shared/interfaces/auth/usuario-logado.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { ParseIdPipe } from '../../shared/interfaces/validacao/parse-id.pipe';
import { AlterarStatusPedidoUseCase } from '../app/alterar-status-pedido.use-case';
import { BuscarPedidoUseCase } from '../app/buscar-pedido.use-case';
import { CancelarPedidoUseCase } from '../app/cancelar-pedido.use-case';
import { CriarPedidoUseCase } from '../app/criar-pedido.use-case';
import { ListarFilaDaCozinhaUseCase } from '../app/listar-fila-da-cozinha.use-case';
import { ListarPedidosUseCase } from '../app/listar-pedidos.use-case';
import { AlterarStatusPedidoDto } from './alterar-status-pedido.dto';
import { CancelarPedidoDto } from './cancelar-pedido.dto';
import { CriarPedidoDto } from './criar-pedido.dto';
import { ConsultarFilaDto, ListarPedidosDto } from './listar-pedidos.dto';
import { FilaPaginadaDto, PedidoDetalhadoDto, PedidoDto, PedidoNaFilaDto, PedidosPaginadosDto } from './pedido.dto';

const UNIDADE_NAO_ENCONTRADA = {
  type: RespostaErroDto,
  description: 'Unidade do filtro não encontrada (UNIDADE_NAO_ENCONTRADA)',
};

const DADOS_INVALIDOS = {
  type: RespostaErroDto,
  description: 'Parâmetros inválidos (VALIDATION_ERROR)',
};

@ApiTags('pedidos')
@Controller('pedidos')
export class PedidosController {
  constructor(
    private readonly criarPedido: CriarPedidoUseCase,
    private readonly listarPedidos: ListarPedidosUseCase,
    private readonly listarFilaDaCozinha: ListarFilaDaCozinhaUseCase,
    private readonly buscarPedido: BuscarPedidoUseCase,
    private readonly alterarStatusPedido: AlterarStatusPedidoUseCase,
    private readonly cancelarPedido: CancelarPedidoUseCase,
  ) {}

  @Post()
  @AutenticacaoOpcional()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registra um pedido',
    description:
      'O token é opcional só para o TOTEM sem cadastro. CLIENTE logado pede para si pelos canais APP, WEB, PICKUP ou TOTEM. ATENDENTE e GERENTE registram pedidos no BALCAO da própria unidade, e ADMIN no de qualquer unidade, sempre sem cliente. Preços e total são calculados pelo servidor (RN02). O estoque é baixado na mesma transação que registra o pedido (RN04), que nasce em AGUARDANDO_PAGAMENTO.',
  })
  @ApiCreatedResponse({ type: PedidoDto })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiForbiddenResponse({
    type: RespostaErroDto,
    description:
      'Perfil ou canal sem permissão, ou unidade fora do escopo do funcionário (ACESSO_NEGADO). CLIENTE não usa o BALCAO; a equipe usa só o BALCAO; COZINHA não registra pedidos',
  })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Unidade ou produto não encontrados (UNIDADE_NAO_ENCONTRADA, PRODUTO_NAO_ENCONTRADO)',
  })
  @ApiConflictResponse({
    type: RespostaErroDto,
    description:
      'Unidade fechada (UNIDADE_FECHADA), produto fora do cardápio da unidade (PRODUTO_INDISPONIVEL) ou saldo menor que a quantidade (ESTOQUE_INSUFICIENTE)',
  })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Dados inválidos, como canalPedido ausente ou fora da lista (VALIDATION_ERROR)',
  })
  async criar(
    @UsuarioLogado() usuario: UsuarioAutenticado | undefined,
    @Body() dados: CriarPedidoDto,
  ): Promise<PedidoDto> {
    return PedidoDto.dePedido(await this.criarPedido.executar(usuario ?? null, dados.paraDadosPedido()));
  }

  @Get()
  @Autenticado()
  @ApiOperation({
    summary: 'Lista pedidos',
    description:
      'Paginado, do mais recente para o mais antigo, com filtros opcionais por unidade, canalPedido e status. CLIENTE vê só os próprios pedidos; ATENDENTE, COZINHA e GERENTE, os da própria unidade; ADMIN, os da rede toda (RN12).',
  })
  @ApiOkResponse({ type: PedidosPaginadosDto })
  @ApiForbiddenResponse({
    type: RespostaErroDto,
    description: 'Funcionário filtrando outra unidade (ACESSO_NEGADO)',
  })
  @ApiNotFoundResponse(UNIDADE_NAO_ENCONTRADA)
  @ApiUnprocessableEntityResponse(DADOS_INVALIDOS)
  async listar(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Query() consulta: ListarPedidosDto,
  ): Promise<PedidosPaginadosDto> {
    const resultado = await this.listarPedidos.executar(usuario, consulta.paraConsulta(), consulta.paraPaginacao());

    return { ...resultado, itens: resultado.itens.map((pedido) => PedidoDto.dePedido(pedido)) };
  }

  @Get('fila')
  @Autenticado(EnumPerfil.ADMIN, EnumPerfil.GERENTE, EnumPerfil.ATENDENTE, EnumPerfil.COZINHA)
  @ApiOperation({
    summary: 'Consulta a fila da cozinha',
    description:
      'Pedidos em PAGAMENTO_APROVADO e EM_PREPARO, do mais antigo para o mais novo, com itens e quantidades, sem valores nem cliente. A equipe vê a fila da própria unidade; ADMIN, de qualquer unidade (RN12).',
  })
  @ApiOkResponse({ type: FilaPaginadaDto })
  @ApiNotFoundResponse(UNIDADE_NAO_ENCONTRADA)
  @ApiUnprocessableEntityResponse(DADOS_INVALIDOS)
  async consultarFila(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Query() consulta: ConsultarFilaDto,
  ): Promise<FilaPaginadaDto> {
    const resultado = await this.listarFilaDaCozinha.executar(usuario, consulta.unidadeId, consulta.paraPaginacao());

    return { ...resultado, itens: resultado.itens.map((pedido) => PedidoNaFilaDto.dePedido(pedido)) };
  }

  @Get(':id')
  @Autenticado()
  @ApiOperation({
    summary: 'Consulta um pedido com o histórico de status',
    description:
      'CLIENTE consulta só os próprios pedidos; ATENDENTE, COZINHA e GERENTE, os da própria unidade; ADMIN, qualquer pedido (RN12). Pedidos feitos sem login no TOTEM são consultados pela equipe da unidade.',
  })
  @ApiOkResponse({ type: PedidoDetalhadoDto })
  @ApiForbiddenResponse({
    type: RespostaErroDto,
    description: 'Pedido de outro cliente ou de outra unidade (ACESSO_NEGADO)',
  })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Pedido não encontrado (PEDIDO_NAO_ENCONTRADO)',
  })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Id inválido (VALIDATION_ERROR)',
  })
  async buscar(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<PedidoDetalhadoDto> {
    return PedidoDetalhadoDto.dePedidoComHistorico(await this.buscarPedido.executar(usuario, id));
  }

  @Patch(':id/status')
  @Autenticado(EnumPerfil.ADMIN, EnumPerfil.GERENTE, EnumPerfil.ATENDENTE, EnumPerfil.COZINHA)
  @ApiOperation({
    summary: 'Avança o status do pedido',
    description:
      'Segue a ordem PAGAMENTO_APROVADO → EM_PREPARO → PRONTO → ENTREGUE (RN05), um passo por vez. COZINHA muda para EM_PREPARO e PRONTO; ATENDENTE, para ENTREGUE; GERENTE e ADMIN fazem qualquer uma dessas transições. A equipe altera só pedidos da própria unidade, e o ADMIN, de qualquer unidade (RN12). PAGAMENTO_APROVADO é definido pelo pagamento, e o cancelamento tem rota própria.',
  })
  @ApiOkResponse({ type: PedidoDto })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiForbiddenResponse({
    type: RespostaErroDto,
    description: 'Perfil sem permissão para esse status, ou pedido de outra unidade (ACESSO_NEGADO)',
  })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Pedido não encontrado (PEDIDO_NAO_ENCONTRADO)',
  })
  @ApiConflictResponse({
    type: RespostaErroDto,
    description: 'Status fora da ordem, como pular uma etapa ou voltar (TRANSICAO_DE_STATUS_INVALIDA)',
  })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Id inválido, ou status ausente ou diferente de EM_PREPARO, PRONTO e ENTREGUE (VALIDATION_ERROR)',
  })
  async alterarStatus(
    @UsuarioLogado() usuario: UsuarioAutenticado,
    @Param('id', ParseIdPipe) id: number,
    @Body() dados: AlterarStatusPedidoDto,
  ): Promise<PedidoDto> {
    return PedidoDto.dePedido(await this.alterarStatusPedido.executar(usuario, id, dados.status));
  }

  @Post(':id/cancelamento')
  @AutenticacaoOpcional()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancela um pedido',
    description:
      'O motivo é opcional. Antes da aprovação do pagamento, o pedido com cliente só é cancelado pelo próprio cliente; o pedido sem cliente (BALCAO e TOTEM sem login), pelo ATENDENTE e pelo GERENTE da unidade e pelo ADMIN, e o do TOTEM também sem token. Depois da aprovação, até antes de ENTREGUE, cancelam o cliente dono do pedido, o ATENDENTE e o GERENTE da unidade e o ADMIN (RN06, RN15). COZINHA não cancela. Os itens voltam ao estoque (movimentação ESTORNO), e o pagamento aprovado, ou a tentativa ainda pendente, é estornado no gateway (ESTORNADO). O token é opcional só para o pedido do TOTEM sem cliente.',
  })
  @ApiOkResponse({ type: PedidoDto })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiForbiddenResponse({
    type: RespostaErroDto,
    description:
      'Pedido de outro cliente, equipe cancelando pedido com cliente antes da aprovação, COZINHA, ou pedido de outra unidade (ACESSO_NEGADO)',
  })
  @ApiNotFoundResponse({
    type: RespostaErroDto,
    description: 'Pedido não encontrado (PEDIDO_NAO_ENCONTRADO)',
  })
  @ApiConflictResponse({
    type: RespostaErroDto,
    description:
      'Pedido entregue ou já cancelado (PEDIDO_NAO_CANCELAVEL) ou estorno sem resposta do gateway (ESTORNO_NAO_CONFIRMADO); nada é alterado',
  })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Id inválido, ou motivo vazio ou com mais de 500 caracteres (VALIDATION_ERROR)',
  })
  async cancelar(
    @UsuarioLogado() usuario: UsuarioAutenticado | undefined,
    @Param('id', ParseIdPipe) id: number,
    @Body() dados: CancelarPedidoDto,
  ): Promise<PedidoDto> {
    return PedidoDto.dePedido(await this.cancelarPedido.executar(usuario ?? null, id, dados.motivo ?? null));
  }
}
