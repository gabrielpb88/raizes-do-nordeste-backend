import { randomUUID } from 'node:crypto';
import { SaldosPaginadosDto } from '../src/estoque/interfaces/saldo-em-estoque.dto';
import { GatewayPagamento, GatewayDePagamentoTimeout } from '../src/pagamentos/domain/gateway-pagamento';
import { CICLO_DE_RESULTADOS } from '../src/pagamento-mock/infra/gateway-pagamento-mock';
import { comTimeout } from '../src/pagamentos/app/com-timeout';
import { PagamentoDto } from '../src/pagamentos/interfaces/pagamento.dto';
import { PedidoDto } from '../src/pedidos/interfaces/pedido.dto';
import { CategoriaDto } from '../src/produtos/interfaces/categoria.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;

process.env.PAGAMENTO_TIMEOUT_MS = '200';

type ResultadoDoCiclo = (typeof CICLO_DE_RESULTADOS)[number];

describe('Pagamentos (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let atendente: UsuarioDeTeste;
  let cliente: UsuarioDeTeste;
  let outroCliente: UsuarioDeTeste;
  let categoria: CategoriaDto;
  let produto: ProdutoDto;

  function enviar(rota: string, dados: Record<string, unknown>, token?: string) {
    const requisicao = cenario.http().post(rota);

    return (token ? requisicao.auth(token, { type: 'bearer' }) : requisicao).send(dados);
  }

  async function criarPedido(canalPedido: string, token?: string): Promise<PedidoDto> {
    const resposta = await enviar(
      '/pedidos',
      { unidadeId: unidade.id, canalPedido, itens: [{ produtoId: produto.id, quantidade: 2 }] },
      token,
    ).expect(201);

    return resposta.body as PedidoDto;
  }

  async function pagar(pedidoId: number, token?: string): Promise<PagamentoDto> {
    const resposta = await enviar('/pagamentos', { pedidoId, formaPagamento: 'PIX' }, token).expect(201);

    return resposta.body as PagamentoDto;
  }

  async function cobrarDiretoNoGateway(): Promise<ResultadoDoCiclo> {
    const gateway = cenario.app.get(GatewayPagamento);

    try {
      const resposta = await comTimeout(
        gateway.cobrar({ chaveIdempotencia: randomUUID(), valorEmCentavos: 100, formaPagamento: 'PIX' }),
        Number(process.env.PAGAMENTO_TIMEOUT_MS),
      );

      return resposta.status;
    } catch (erro) {
      if (erro instanceof GatewayDePagamentoTimeout) {
        return 'SEM_RESPOSTA';
      }

      throw erro;
    }
  }

  async function prepararProximaCobranca(resultado: ResultadoDoCiclo): Promise<void> {
    const posicao = CICLO_DE_RESULTADOS.indexOf(resultado);
    const anterior = CICLO_DE_RESULTADOS[(posicao + CICLO_DE_RESULTADOS.length - 1) % CICLO_DE_RESULTADOS.length];

    while ((await cobrarDiretoNoGateway()) !== anterior);
  }

  async function consultarSaldo(): Promise<number> {
    const resposta = await cenario
      .http()
      .get(`/estoque?unidadeId=${unidade.id}&produtoId=${produto.id}`)
      .auth(admin.token, { type: 'bearer' })
      .expect(200);

    return (resposta.body as SaldosPaginadosDto).itens[0].saldo;
  }

  function buscarHistorico(pedidoId: number) {
    return cenario.prisma.client.pedidoStatusHistorico.findMany({ where: { pedidoId }, orderBy: { id: 'asc' } });
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidade = await cenario.criarUnidade(admin.token);
    await cenario.abrirUnidade(admin.token, unidade.id);
    atendente = await cenario.criarFuncionario(admin.token, 'ATENDENTE', unidade.id);
    cliente = await cenario.criarCliente();
    outroCliente = await cenario.criarCliente();
    categoria = await cenario.criarCategoria(admin.token);
    produto = await cenario.criarProduto(admin.token, categoria.id, { preco: 14.9 });
    await enviar(
      '/estoque/movimentacoes',
      { unidadeId: unidade.id, produtoId: produto.id, tipo: 'ENTRADA', quantidade: 100 },
      admin.token,
    ).expect(201);
    await cenario
      .http()
      .patch(`/unidades/${unidade.id}/produtos/${produto.id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo: true })
      .expect(200);
  });

  afterAll(() => cenario.encerrar());

  it('pagamento aprovado registra a transação, muda o pedido para PAGAMENTO_APROVADO e é auditado', async () => {
    await prepararProximaCobranca('APROVADO');
    const pedido = await criarPedido('APP', cliente.token);

    const pagamento = await pagar(pedido.id, cliente.token);

    expect(pagamento).toMatchObject({
      pedidoId: pedido.id,
      statusPedido: 'PAGAMENTO_APROVADO',
      tentativa: 1,
      formaPagamento: 'PIX',
      valor: 29.8,
      status: 'APROVADO',
      respostaGateway: { gateway: 'MOCK', status: 'APROVADO', codigo: '00' },
    });
    expect(await buscarHistorico(pedido.id)).toMatchObject([
      { statusAnterior: null, statusNovo: 'AGUARDANDO_PAGAMENTO' },
      { statusAnterior: 'AGUARDANDO_PAGAMENTO', statusNovo: 'PAGAMENTO_APROVADO', usuarioId: null },
    ]);
    expect(
      await cenario.prisma.client.logAuditoria.findMany({
        where: { entidade: 'pedido', entidadeId: String(pedido.id), acao: 'STATUS_PEDIDO_ALTERADO' },
      }),
    ).toMatchObject([
      {
        usuarioId: cliente.id,
        dados: { statusAnterior: 'AGUARDANDO_PAGAMENTO', statusNovo: 'PAGAMENTO_APROVADO', tentativa: 1 },
      },
    ]);

    const repetido = await enviar('/pagamentos', { pedidoId: pedido.id, formaPagamento: 'PIX' }, cliente.token).expect(
      409,
    );
    expect(repetido.body).toMatchObject({ error: 'PEDIDO_NAO_AGUARDA_PAGAMENTO' });
  });

  it('a recusa mantém o pedido aguardando pagamento, sem limite de tentativas', async () => {
    const pedido = await criarPedido('APP', cliente.token);
    const saldoAposPedido = await consultarSaldo();
    await cenario.prisma.client.pagamento.createMany({
      data: [1, 2, 3, 4, 5].map((tentativa) => ({
        pedidoId: pedido.id,
        tentativa,
        chaveIdempotencia: randomUUID(),
        formaPagamento: 'PIX' as const,
        valor: pedido.total,
        status: 'RECUSADO' as const,
      })),
    });

    await prepararProximaCobranca('RECUSADO');
    expect(await pagar(pedido.id, cliente.token)).toMatchObject({
      tentativa: 6,
      status: 'RECUSADO',
      statusPedido: 'AGUARDANDO_PAGAMENTO',
      mensagem: 'Pagamento recusado. O pedido continua aguardando pagamento: solicite uma nova tentativa.',
    });

    await prepararProximaCobranca('APROVADO');
    expect(await pagar(pedido.id, cliente.token)).toMatchObject({ tentativa: 7, statusPedido: 'PAGAMENTO_APROVADO' });
    expect(await consultarSaldo()).toBe(saldoAposPedido);
    expect(
      await cenario.prisma.client.movimentacaoEstoque.count({ where: { pedidoId: pedido.id, tipo: 'ESTORNO' } }),
    ).toBe(0);
  });

  it('sem resposta, o pagamento fica PENDENTE e a nova solicitação retoma a mesma transação (RN08)', async () => {
    const pedido = await criarPedido('APP', cliente.token);

    await prepararProximaCobranca('SEM_RESPOSTA');
    const pendente = await pagar(pedido.id, cliente.token);
    expect(pendente).toMatchObject({
      tentativa: 1,
      status: 'PENDENTE',
      statusPedido: 'AGUARDANDO_PAGAMENTO',
      respostaGateway: null,
    });

    await prepararProximaCobranca('RECUSADO');
    const retomado = await pagar(pedido.id, cliente.token);
    expect(retomado).toMatchObject({
      id: pendente.id,
      tentativa: 1,
      status: 'APROVADO',
      statusPedido: 'PAGAMENTO_APROVADO',
    });
  });

  it('duas solicitações simultâneas cobram uma única vez', async () => {
    await prepararProximaCobranca('APROVADO');
    const pedido = await criarPedido('APP', cliente.token);
    const dados = { pedidoId: pedido.id, formaPagamento: 'CARTAO_CREDITO' };

    const respostas = await Promise.all([
      enviar('/pagamentos', dados, cliente.token),
      enviar('/pagamentos', dados, cliente.token),
    ]);

    expect(respostas.some((resposta) => resposta.status === 201)).toBe(true);
    expect(respostas.every((resposta) => [201, 409].includes(resposta.status))).toBe(true);
    expect(await cenario.prisma.client.pagamento.count({ where: { pedidoId: pedido.id } })).toBe(1);
    expect(await buscarHistorico(pedido.id)).toHaveLength(2);
  });

  it('pedido de TOTEM sem cliente é pago sem login', async () => {
    await prepararProximaCobranca('APROVADO');
    const pedido = await criarPedido('TOTEM');

    expect(await pagar(pedido.id)).toMatchObject({ statusPedido: 'PAGAMENTO_APROVADO' });
  });

  it('pedido de BALCAO é pago pelo ATENDENTE da unidade, e não sem login', async () => {
    const pedido = await criarPedido('BALCAO', atendente.token);

    const semLogin = await enviar('/pagamentos', { pedidoId: pedido.id, formaPagamento: 'PIX' }).expect(401);
    expect(semLogin.body).toMatchObject({ error: 'LOGIN_OBRIGATORIO' });

    await prepararProximaCobranca('APROVADO');
    expect(await pagar(pedido.id, atendente.token)).toMatchObject({ status: 'APROVADO' });
  });

  it('pagar o pedido de outro cliente gera 403 e não registra pagamento', async () => {
    const pedido = await criarPedido('APP', cliente.token);

    const resposta = await enviar(
      '/pagamentos',
      { pedidoId: pedido.id, formaPagamento: 'PIX' },
      outroCliente.token,
    ).expect(403);

    expect(resposta.body).toMatchObject({ error: 'ACESSO_NEGADO' });
    expect(await cenario.prisma.client.pagamento.count({ where: { pedidoId: pedido.id } })).toBe(0);
  });

  it('pedido inexistente gera 404', async () => {
    const resposta = await enviar(
      '/pagamentos',
      { pedidoId: ID_INEXISTENTE, formaPagamento: 'PIX' },
      cliente.token,
    ).expect(404);

    expect(resposta.body).toMatchObject({ error: 'PEDIDO_NAO_ENCONTRADO' });
  });

  it('dados inválidos geram 422 com um detalhe por campo', async () => {
    const resposta = await enviar('/pagamentos', { formaPagamento: 'CHEQUE' }).expect(422);

    expect((resposta.body as RespostaErroDto).details).toEqual([
      { field: 'pedidoId', issue: 'pedidoId é obrigatório' },
      {
        field: 'formaPagamento',
        issue: 'formaPagamento deve ser PIX, CARTAO_CREDITO, CARTAO_DEBITO ou VOUCHER_PAT',
      },
    ]);
  });
});
