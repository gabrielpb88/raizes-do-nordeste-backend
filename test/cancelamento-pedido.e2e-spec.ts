import { randomUUID } from 'node:crypto';
import { GatewayPagamento, RespostaEstorno } from '../src/pagamentos/domain/gateway-pagamento';
import { EnumStatusPagamento } from '../src/pagamentos/domain/pagamento';
import { EnumStatusPedido } from '../src/pedidos/domain/pedido';
import { PedidoDetalhadoDto, PedidoDto } from '../src/pedidos/interfaces/pedido.dto';
import { CategoriaDto } from '../src/produtos/interfaces/categoria.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;

process.env.PAGAMENTO_TIMEOUT_MS = '200';

describe('Cancelamento do pedido (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let outraUnidade: UnidadeDto;
  let gerente: UsuarioDeTeste;
  let gerenteDeOutraUnidade: UsuarioDeTeste;
  let atendente: UsuarioDeTeste;
  let cozinha: UsuarioDeTeste;
  let cliente: UsuarioDeTeste;
  let outroCliente: UsuarioDeTeste;
  let categoria: CategoriaDto;
  let produto: ProdutoDto;

  function cancelar(pedidoId: number | string, dados?: Record<string, unknown>, token?: string) {
    const requisicao = cenario.http().post(`/pedidos/${pedidoId}/cancelamento`);
    const autenticada = token ? requisicao.auth(token, { type: 'bearer' }) : requisicao;

    return dados ? autenticada.send(dados) : autenticada;
  }

  async function novoPedido(canalPedido: 'APP' | 'TOTEM' | 'BALCAO', token?: string): Promise<PedidoDto> {
    const requisicao = cenario.http().post('/pedidos');
    const resposta = await (token ? requisicao.auth(token, { type: 'bearer' }) : requisicao)
      .send({ unidadeId: unidade.id, canalPedido, itens: [{ produtoId: produto.id, quantidade: 2 }] })
      .expect(201);

    return resposta.body as PedidoDto;
  }

  async function registrarPagamento(pedido: PedidoDto, status: EnumStatusPagamento, statusPedido?: EnumStatusPedido) {
    if (statusPedido) {
      await cenario.prisma.client.pedido.update({ where: { id: pedido.id }, data: { status: statusPedido } });
    }

    return cenario.prisma.client.pagamento.create({
      data: {
        pedidoId: pedido.id,
        tentativa: 1,
        chaveIdempotencia: randomUUID(),
        formaPagamento: 'PIX',
        valor: pedido.total,
        status,
        idTransacaoExterna: status === 'PENDENTE' ? null : `mock_${randomUUID()}`,
      },
    });
  }

  async function saldo(): Promise<number> {
    const vinculo = await cenario.prisma.client.produtoUnidade.findUniqueOrThrow({
      where: { unidadeId_produtoId: { unidadeId: unidade.id, produtoId: produto.id } },
    });

    return vinculo.saldo;
  }

  function estornosDoPedido(pedidoId: number) {
    return cenario.prisma.client.movimentacaoEstoque.findMany({ where: { pedidoId, tipo: 'ESTORNO' } });
  }

  function auditoriaDoCancelamento(pedidoId: number) {
    return cenario.prisma.client.logAuditoria.findMany({
      where: { entidade: 'pedido', entidadeId: String(pedidoId), acao: 'PEDIDO_CANCELADO' },
    });
  }

  async function statusDoPedido(pedidoId: number): Promise<EnumStatusPedido> {
    const pedido = await cenario.prisma.client.pedido.findUniqueOrThrow({ where: { id: pedidoId } });

    return pedido.status;
  }

  function codigoDoErro(resposta: { body: unknown }): string {
    return (resposta.body as RespostaErroDto).error;
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidade = await cenario.criarUnidade(admin.token);
    outraUnidade = await cenario.criarUnidade(admin.token);
    await cenario.abrirUnidade(admin.token, unidade.id);
    gerente = await cenario.criarFuncionario(admin.token, 'GERENTE', unidade.id);
    gerenteDeOutraUnidade = await cenario.criarFuncionario(admin.token, 'GERENTE', outraUnidade.id);
    atendente = await cenario.criarFuncionario(admin.token, 'ATENDENTE', unidade.id);
    cozinha = await cenario.criarFuncionario(admin.token, 'COZINHA', unidade.id);
    cliente = await cenario.criarCliente();
    outroCliente = await cenario.criarCliente();
    categoria = await cenario.criarCategoria(admin.token);
    produto = await cenario.criarProduto(admin.token, categoria.id, { preco: 10 });

    await cenario
      .http()
      .post('/estoque/movimentacoes')
      .auth(admin.token, { type: 'bearer' })
      .send({ unidadeId: unidade.id, produtoId: produto.id, tipo: 'ENTRADA', quantidade: 100 })
      .expect(201);
    await cenario
      .http()
      .patch(`/unidades/${unidade.id}/produtos/${produto.id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo: true })
      .expect(200);
  });

  afterAll(() => cenario.encerrar());

  it('o cliente cancela o próprio pedido aguardando pagamento: o estoque volta e tudo fica registrado', async () => {
    const saldoInicial = await saldo();
    const pedido = await novoPedido('APP', cliente.token);
    expect(await saldo()).toBe(saldoInicial - 2);

    const resposta = await cancelar(pedido.id, { motivo: '  Pedi o produto errado  ' }, cliente.token).expect(200);
    const cancelado = resposta.body as PedidoDto;
    expect(cancelado).toMatchObject({
      id: pedido.id,
      status: 'CANCELADO',
      motivoCancelamento: 'Pedi o produto errado',
    });
    expect(Date.parse(cancelado.canceladoEm!)).not.toBeNaN();
    expect(await saldo()).toBe(saldoInicial);

    const estornos = await estornosDoPedido(pedido.id);
    expect(
      estornos.map((movimentacao) => [movimentacao.produtoId, movimentacao.quantidade, movimentacao.usuarioId]),
    ).toEqual([[produto.id, 2, cliente.id]]);

    const detalhe = await cenario
      .http()
      .get(`/pedidos/${pedido.id}`)
      .auth(cliente.token, { type: 'bearer' })
      .expect(200);
    expect((detalhe.body as PedidoDetalhadoDto).historicoStatus.at(-1)).toMatchObject({
      statusAnterior: 'AGUARDANDO_PAGAMENTO',
      statusNovo: 'CANCELADO',
    });

    const auditoria = await auditoriaDoCancelamento(pedido.id);
    expect(auditoria.map((registro) => [registro.usuarioId, registro.dados])).toEqual([
      [
        cliente.id,
        {
          statusAnterior: 'AGUARDANDO_PAGAMENTO',
          itens: [{ produtoId: produto.id, quantidade: 2 }],
          pagamentoEstornadoId: null,
          pontosEstornados: 0,
        },
      ],
    ]);
  });

  it('a equipe cancela o pedido pago em preparo, e o pagamento aprovado ou pendente é estornado no gateway', async () => {
    const pedido = await novoPedido('APP', cliente.token);
    const pagamento = await registrarPagamento(pedido, 'APROVADO', 'EM_PREPARO');

    const resposta = await cancelar(pedido.id, undefined, atendente.token).expect(200);
    expect(resposta.body).toMatchObject({ status: 'CANCELADO', motivoCancelamento: null });

    const estornado = await cenario.prisma.client.pagamento.findUniqueOrThrow({ where: { id: pagamento.id } });
    expect(estornado.status).toBe('ESTORNADO');
    expect(estornado.payloadResposta).toMatchObject({ status: 'ESTORNADO', idTransacao: pagamento.idTransacaoExterna });

    const [registro] = await auditoriaDoCancelamento(pedido.id);
    expect(registro.usuarioId).toBe(atendente.id);
    expect(registro.dados).toMatchObject({ statusAnterior: 'EM_PREPARO', pagamentoEstornadoId: pagamento.id });

    const aguardando = await novoPedido('APP', cliente.token);
    const pendente = await registrarPagamento(aguardando, 'PENDENTE');
    await cancelar(aguardando.id, {}, cliente.token).expect(200);

    const pendenteEstornado = await cenario.prisma.client.pagamento.findUniqueOrThrow({ where: { id: pendente.id } });
    expect(pendenteEstornado.status).toBe('ESTORNADO');
    expect((await auditoriaDoCancelamento(aguardando.id))[0].dados).toMatchObject({
      pagamentoEstornadoId: pendente.id,
    });
  });

  it('o pedido do TOTEM sem cliente é cancelado sem token, e o do BALCAO pela equipe, antes do pagamento', async () => {
    const totem = await novoPedido('TOTEM');
    await cancelar(totem.id, {}).expect(200);
    expect((await auditoriaDoCancelamento(totem.id)).map((registro) => registro.usuarioId)).toEqual([null]);

    const balcao = await novoPedido('BALCAO', atendente.token);
    await cancelar(balcao.id, { motivo: 'Cliente desistiu' }, gerente.token).expect(200);

    const outroBalcao = await novoPedido('BALCAO', atendente.token);
    await cancelar(outroBalcao.id, {}, admin.token).expect(200);
  });

  it('recusa quem não pode cancelar o pedido, sem alterar nada', async () => {
    const doCliente = await novoPedido('APP', cliente.token);
    const totemPago = await novoPedido('TOTEM');
    await registrarPagamento(totemPago, 'APROVADO', 'PAGAMENTO_APROVADO');

    const casos: { pedido: PedidoDto; token?: string; status: number; erro: string }[] = [
      { pedido: doCliente, token: atendente.token, status: 403, erro: 'ACESSO_NEGADO' },
      { pedido: doCliente, token: outroCliente.token, status: 403, erro: 'ACESSO_NEGADO' },
      { pedido: doCliente, status: 401, erro: 'LOGIN_OBRIGATORIO' },
      { pedido: totemPago, status: 401, erro: 'LOGIN_OBRIGATORIO' },
      { pedido: totemPago, token: cozinha.token, status: 403, erro: 'ACESSO_NEGADO' },
      { pedido: totemPago, token: gerenteDeOutraUnidade.token, status: 403, erro: 'ACESSO_NEGADO' },
    ];

    for (const caso of casos) {
      const resposta = await cancelar(caso.pedido.id, {}, caso.token).expect(caso.status);
      expect(codigoDoErro(resposta)).toBe(caso.erro);
    }

    await cancelar(doCliente.id, {}, 'token-invalido').expect(401);
    expect(await statusDoPedido(doCliente.id)).toBe('AGUARDANDO_PAGAMENTO');
    expect(await statusDoPedido(totemPago.id)).toBe('PAGAMENTO_APROVADO');
    expect(await estornosDoPedido(doCliente.id)).toEqual([]);
  });

  it('recusa pedido entregue ou já cancelado, e o pedido cancelado não aceita pagamento', async () => {
    const entregue = await novoPedido('APP', cliente.token);
    await registrarPagamento(entregue, 'APROVADO', 'ENTREGUE');
    const naoCancelavel = await cancelar(entregue.id, {}, cliente.token).expect(409);
    expect(codigoDoErro(naoCancelavel)).toBe('PEDIDO_NAO_CANCELAVEL');

    const cancelado = await novoPedido('APP', cliente.token);
    await cancelar(cancelado.id, {}, cliente.token).expect(200);
    const novamente = await cancelar(cancelado.id, {}, cliente.token).expect(409);
    expect(codigoDoErro(novamente)).toBe('PEDIDO_NAO_CANCELAVEL');

    const pagamento = await cenario
      .http()
      .post('/pagamentos')
      .auth(cliente.token, { type: 'bearer' })
      .send({ pedidoId: cancelado.id, formaPagamento: 'PIX' })
      .expect(409);
    expect(codigoDoErro(pagamento)).toBe('PEDIDO_NAO_AGUARDA_PAGAMENTO');
  });

  it('estorno sem resposta do gateway recusa o cancelamento e nada muda', async () => {
    const pedido = await novoPedido('APP', cliente.token);
    const pagamento = await registrarPagamento(pedido, 'APROVADO', 'PAGAMENTO_APROVADO');
    const saldoAntes = await saldo();
    const gateway = cenario.app.get(GatewayPagamento);
    const espiao = jest.spyOn(gateway, 'estornar').mockReturnValueOnce(new Promise<RespostaEstorno>(() => {}));

    const resposta = await cancelar(pedido.id, {}, cliente.token).expect(409);
    espiao.mockRestore();

    expect(codigoDoErro(resposta)).toBe('ESTORNO_NAO_CONFIRMADO');
    expect(await statusDoPedido(pedido.id)).toBe('PAGAMENTO_APROVADO');
    expect(await saldo()).toBe(saldoAntes);
    expect((await cenario.prisma.client.pagamento.findUniqueOrThrow({ where: { id: pagamento.id } })).status).toBe(
      'APROVADO',
    );
    expect(await estornosDoPedido(pedido.id)).toEqual([]);

    await cancelar(pedido.id, {}, cliente.token).expect(200);
  });

  it('só um de dois cancelamentos simultâneos é aceito, e o estoque volta uma vez', async () => {
    const saldoInicial = await saldo();
    const pedido = await novoPedido('APP', cliente.token);

    const respostas = await Promise.all([
      cancelar(pedido.id, {}, cliente.token),
      cancelar(pedido.id, {}, cliente.token),
    ]);

    expect(respostas.map((resposta) => resposta.status).sort()).toEqual([200, 409]);
    expect(await saldo()).toBe(saldoInicial);
    expect(await estornosDoPedido(pedido.id)).toHaveLength(1);
  });

  it('valida o motivo e o id e recusa pedido inexistente', async () => {
    const pedido = await novoPedido('APP', cliente.token);

    const casos: { motivo: unknown; issue: string }[] = [
      { motivo: '', issue: 'motivo não pode ser vazio' },
      { motivo: '   ', issue: 'motivo não pode ser vazio' },
      { motivo: 'a'.repeat(501), issue: 'motivo deve ter no máximo 500 caracteres' },
      { motivo: 10, issue: 'motivo deve ser um texto' },
    ];

    for (const caso of casos) {
      const resposta = await cancelar(pedido.id, { motivo: caso.motivo }, cliente.token).expect(422);
      expect((resposta.body as RespostaErroDto).details).toEqual([{ field: 'motivo', issue: caso.issue }]);
    }

    const inexistente = await cancelar(ID_INEXISTENTE, {}, admin.token).expect(404);
    expect(codigoDoErro(inexistente)).toBe('PEDIDO_NAO_ENCONTRADO');

    await cancelar('abc', {}, admin.token).expect(422);
    expect(await statusDoPedido(pedido.id)).toBe('AGUARDANDO_PAGAMENTO');
  });
});
