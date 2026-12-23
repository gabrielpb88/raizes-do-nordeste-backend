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
import { SolicitarPagamentoUseCase } from '../app/solicitar-pagamento.use-case';
import { PagamentoDto } from './pagamento.dto';
import { SolicitarPagamentoDto } from './solicitar-pagamento.dto';

@ApiTags('pagamentos')
@Controller('pagamentos')
export class PagamentosController {
  constructor(private readonly solicitarPagamento: SolicitarPagamentoUseCase) {}

  @Post()
  @AutenticacaoOpcional()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Solicita o pagamento de um pedido ao gateway simulado',
    description:
      'Aprovação, recusa e falta de resposta devolvem 201, com o resultado em status. APROVADO muda o pedido para PAGAMENTO_APROVADO. RECUSADO mantém o pedido em AGUARDANDO_PAGAMENTO, e não há limite de tentativas. Sem resposta, o pagamento fica PENDENTE e não conta como recusa: a próxima solicitação retoma a mesma tentativa, com a mesma chave de idempotência e a forma de pagamento original, e consulta a transação antes de cobrar de novo (RN08). O gateway simulado (mock) alterna as respostas a cada cobrança: aprovada, recusada, sem resposta, e recomeça. O pedido com cliente só é pago pelo próprio cliente; o de BALCAO, por ATENDENTE ou GERENTE da unidade ou ADMIN; o de TOTEM sem cliente, por eles ou sem token.',
  })
  @ApiCreatedResponse({ type: PagamentoDto })
  @ApiBadRequestResponse({
    type: RespostaErroDto,
    description: 'Corpo da requisição não é um JSON válido (BAD_REQUEST)',
  })
  @ApiForbiddenResponse({
    type: RespostaErroDto,
    description: 'Pedido de outro cliente, perfil sem permissão ou unidade fora do escopo (ACESSO_NEGADO)',
  })
  @ApiNotFoundResponse({ type: RespostaErroDto, description: 'Pedido não encontrado (PEDIDO_NAO_ENCONTRADO)' })
  @ApiConflictResponse({
    type: RespostaErroDto,
    description: 'Pedido já pago, recusado ou cancelado (PEDIDO_NAO_AGUARDA_PAGAMENTO)',
  })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Dados inválidos, como formaPagamento ausente ou fora da lista (VALIDATION_ERROR)',
  })
  async solicitar(
    @UsuarioLogado() usuario: UsuarioAutenticado | undefined,
    @Body() dados: SolicitarPagamentoDto,
  ): Promise<PagamentoDto> {
    return PagamentoDto.dePagamentoSolicitado(
      await this.solicitarPagamento.executar(usuario ?? null, dados.paraDadosSolicitacao()),
    );
  }
}
