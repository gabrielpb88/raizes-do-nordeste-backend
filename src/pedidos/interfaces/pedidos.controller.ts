import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { AutenticacaoOpcional } from '../../shared/interfaces/auth/autenticacao-opcional.decorator';
import { UsuarioLogado } from '../../shared/interfaces/auth/usuario-logado.decorator';
import { RespostaErroDto } from '../../shared/interfaces/erros/resposta-erro.dto';
import { CriarPedidoUseCase } from '../app/criar-pedido.use-case';
import { CriarPedidoDto } from './criar-pedido.dto';
import { PedidoDto } from './pedido.dto';

@ApiTags('pedidos')
@Controller('pedidos')
export class PedidosController {
  constructor(private readonly criarPedido: CriarPedidoUseCase) {}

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
}
