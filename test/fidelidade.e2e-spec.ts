import { randomUUID } from 'node:crypto';
import { ConsentimentoDto } from '../src/fidelidade/interfaces/consentimento.dto';
import { ContaFidelidadeDto, MovimentosPontosPaginadosDto } from '../src/fidelidade/interfaces/conta-fidelidade.dto';
import { GatewayDePagamentoTimeout, GatewayPagamento } from '../src/pagamentos/domain/gateway-pagamento';
import { comTimeout } from '../src/pagamentos/app/com-timeout';
import { CICLO_DE_RESULTADOS } from '../src/pagamento-mock/infra/gateway-pagamento-mock';
import { PagamentoDto } from '../src/pagamentos/interfaces/pagamento.dto';
import { PedidoDto } from '../src/pedidos/interfaces/pedido.dto';
import { CategoriaDto } from '../src/produtos/interfaces/categoria.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

process.env.PAGAMENTO_TIMEOUT_MS = '200';

type ResultadoDoCiclo = (typeof CICLO_DE_RESULTADOS)[number];

function digitoDoCpf(digitos: string, pesoInicial: number): number {
  const soma = [...digitos].reduce((total, digito, indice) => total + Number(digito) * (pesoInicial - indice), 0);
  const resto = (soma * 10) % 11;

  return resto === 10 ? 0 : resto;
}

function gerarCpf(): string {
  const base = String(Math.floor(100000000 + Math.random() * 899999999));
  const comPrimeiro = base + String(digitoDoCpf(base, 10));
  const cpf = comPrimeiro + String(digitoDoCpf(comPrimeiro, 11));

  return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
}

describe('Fidelidade (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let atendente: UsuarioDeTeste;
  let cozinha: UsuarioDeTeste;
  let categoria: CategoriaDto;
  let produto: ProdutoDto;

  function enviar(rota: string, dados: Record<string, unknown>, token?: string) {
    const requisicao = cenario.http().post(rota);

    return (token ? requisicao.auth(token, { type: 'bearer' }) : requisicao).send(dados);
  }

  function consultar(rota: string, token: string) {
    return cenario.http().get(rota).auth(token, { type: 'bearer' });
  }

  function codigoDoErro(resposta: { body: unknown }): string {
    return (resposta.body as RespostaErroDto).error;
  }

  async function clienteComConta(saldoPontos = 0): Promise<UsuarioDeTeste & { cpf: string }> {
    const cliente = await cenario.criarCliente();
    const cpf = gerarCpf();
    await enviar('/fidelidade/adesao', { cpf, aceiteFidelidade: true }, cliente.token).expect(201);

    if (saldoPontos > 0) {
      await cenario.prisma.client.contaFidelidade.update({ where: { usuarioId: cliente.id }, data: { saldoPontos } });
    }

    return { ...cliente, cpf };
  }

  function pedir(dados: Record<string, unknown>, token?: string, quantidade = 1) {
    return enviar(
      '/pedidos',
      { unidadeId: unidade.id, itens: [{ produtoId: produto.id, quantidade }], ...dados },
      token,
    );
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

  async function pagarAprovado(pedidoId: number, token: string): Promise<void> {
    const anterior = CICLO_DE_RESULTADOS[CICLO_DE_RESULTADOS.length - 1];

    while ((await cobrarDiretoNoGateway()) !== anterior);

    const resposta = await enviar('/pagamentos', { pedidoId, formaPagamento: 'PIX' }, token).expect(201);
    expect((resposta.body as PagamentoDto).status).toBe('APROVADO');
  }

  async function saldoDePontos(usuarioId: number): Promise<number> {
    const conta = await cenario.prisma.client.contaFidelidade.findUniqueOrThrow({ where: { usuarioId } });

    return conta.saldoPontos;
  }

  function movimentosDoPedido(pedidoId: number) {
    return cenario.prisma.client.movimentoPontos.findMany({ where: { pedidoId }, orderBy: { id: 'asc' } });
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidade = await cenario.criarUnidade(admin.token);
    await cenario.abrirUnidade(admin.token, unidade.id);
    atendente = await cenario.criarFuncionario(admin.token, 'ATENDENTE', unidade.id);
    cozinha = await cenario.criarFuncionario(admin.token, 'COZINHA', unidade.id);
    categoria = await cenario.criarCategoria(admin.token);
    produto = await cenario.criarProduto(admin.token, categoria.id, { preco: 10.9 });

    await enviar(
      '/estoque/movimentacoes',
      { unidadeId: unidade.id, produtoId: produto.id, tipo: 'ENTRADA', quantidade: 500 },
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

  it('o cliente adere com CPF e aceite, o consentimento fica registrado e o CPF volta mascarado', async () => {
    const cliente = await cenario.criarCliente();
    const semConta = await consultar('/fidelidade', cliente.token).expect(404);
    expect(codigoDoErro(semConta)).toBe('CONTA_FIDELIDADE_NAO_ENCONTRADA');

    const cpf = gerarCpf();
    const resposta = await enviar('/fidelidade/adesao', { cpf, aceiteFidelidade: true }, cliente.token).expect(201);
    expect(resposta.body).toMatchObject({
      cpf: `***.${cpf.slice(4, 7)}.${cpf.slice(8, 11)}-**`,
      saldoPontos: 0,
      saldoEmReais: 0,
      ativa: true,
    });

    const consentimentos = await cenario.prisma.client.consentimento.findMany({ where: { usuarioId: cliente.id } });
    expect(consentimentos).toMatchObject([{ finalidade: 'FIDELIDADE', revogadoEm: null }]);
    expect(
      (await cenario.prisma.client.contaFidelidade.findUniqueOrThrow({ where: { usuarioId: cliente.id } })).cpf,
    ).toBe(cpf.replace(/\D/g, ''));

    const repetida = await enviar('/fidelidade/adesao', { cpf, aceiteFidelidade: true }, cliente.token).expect(409);
    expect(codigoDoErro(repetida)).toBe('ADESAO_JA_REALIZADA');

    const outroCliente = await cenario.criarCliente();
    const cpfRepetido = await enviar(
      '/fidelidade/adesao',
      { cpf: cpf.replace(/\D/g, ''), aceiteFidelidade: true },
      outroCliente.token,
    ).expect(409);
    expect(codigoDoErro(cpfRepetido)).toBe('CPF_JA_CADASTRADO');

    await enviar('/fidelidade/adesao', { cpf: gerarCpf(), aceiteFidelidade: true }, atendente.token).expect(403);
    await enviar('/fidelidade/adesao', { cpf: gerarCpf(), aceiteFidelidade: true }).expect(401);
  });

  it('valida o CPF e o aceite na adesão', async () => {
    const cliente = await cenario.criarCliente();
    const casos: { dados: Record<string, unknown>; details: { field: string; issue: string }[] }[] = [
      {
        dados: {},
        details: [
          { field: 'cpf', issue: 'cpf é obrigatório' },
          { field: 'aceiteFidelidade', issue: 'aceiteFidelidade é obrigatório' },
        ],
      },
      {
        dados: { cpf: '111.111.111-11', aceiteFidelidade: true },
        details: [{ field: 'cpf', issue: 'cpf deve ser um CPF válido, com 11 dígitos' }],
      },
      {
        dados: { cpf: gerarCpf(), aceiteFidelidade: false },
        details: [{ field: 'aceiteFidelidade', issue: 'aceiteFidelidade deve ser true para aderir ao programa' }],
      },
    ];

    for (const caso of casos) {
      const resposta = await enviar('/fidelidade/adesao', caso.dados, cliente.token).expect(422);
      expect((resposta.body as RespostaErroDto).details).toEqual(caso.details);
    }

    expect(await cenario.prisma.client.contaFidelidade.count({ where: { usuarioId: cliente.id } })).toBe(0);
  });

  it('credita 1 ponto por real pago só depois da aprovação, e o histórico mostra o crédito', async () => {
    const cliente = await clienteComConta();
    const resposta = await pedir({ canalPedido: 'APP' }, cliente.token, 3).expect(201);
    const pedido = resposta.body as PedidoDto;
    expect(pedido.total).toBe(32.7);
    expect(await saldoDePontos(cliente.id)).toBe(0);

    await pagarAprovado(pedido.id, cliente.token);

    const conta = await consultar('/fidelidade', cliente.token).expect(200);
    expect(conta.body).toMatchObject({ saldoPontos: 32, saldoEmReais: 3.2 });

    const historico = await consultar('/fidelidade/movimentos?limit=10', cliente.token).expect(200);
    expect((historico.body as MovimentosPontosPaginadosDto).itens).toMatchObject([
      { tipo: 'CREDITO', pontos: 32, pedidoId: pedido.id },
    ]);

    const semConta = await cenario.criarCliente();
    const pedidoSemConta = (await pedir({ canalPedido: 'APP' }, semConta.token).expect(201)).body as PedidoDto;
    await pagarAprovado(pedidoSemConta.id, semConta.token);
    expect(await movimentosDoPedido(pedidoSemConta.id)).toEqual([]);
  });

  it('resgata pontos no pedido com desconto de R$ 0,10 por ponto, e o resgate é auditado', async () => {
    const cliente = await clienteComConta(100);

    const resposta = await pedir({ canalPedido: 'APP', pontosResgatados: 20 }, cliente.token).expect(201);
    const pedido = resposta.body as PedidoDto;
    expect(pedido).toMatchObject({
      subtotal: 10.9,
      desconto: 2,
      total: 8.9,
      pontosResgatados: 20,
      status: 'AGUARDANDO_PAGAMENTO',
    });
    expect(await saldoDePontos(cliente.id)).toBe(80);

    const [resgate] = await movimentosDoPedido(pedido.id);
    expect(resgate).toMatchObject({ tipo: 'RESGATE', pontos: -20, usuarioId: cliente.id });
    const auditoria = await cenario.prisma.client.logAuditoria.findMany({
      where: { acao: 'PONTOS_RESGATADOS', entidadeId: String(resgate.id) },
    });
    expect(auditoria).toMatchObject([
      {
        usuarioId: cliente.id,
        entidade: 'movimento_pontos',
        dados: { pedidoId: pedido.id, pontos: 20, descontoEmCentavos: 200 },
      },
    ]);

    await pagarAprovado(pedido.id, cliente.token);
    expect(await saldoDePontos(cliente.id)).toBe(88);
  });

  it('recusa resgate maior que o saldo ou que o total, sem conta, sem login ou com valor inválido', async () => {
    const cliente = await clienteComConta(50);
    const semConta = await cenario.criarCliente();
    const pedidosAntes = await cenario.prisma.client.pedido.count({ where: { clienteId: cliente.id } });

    const casos: {
      dados: Record<string, unknown>;
      token?: string;
      quantidade?: number;
      status: number;
      erro: string;
    }[] = [
      {
        dados: { canalPedido: 'APP', pontosResgatados: 60 },
        token: cliente.token,
        quantidade: 2,
        status: 409,
        erro: 'PONTOS_INSUFICIENTES',
      },
      {
        dados: { canalPedido: 'APP', pontosResgatados: 110 },
        token: cliente.token,
        status: 422,
        erro: 'RESGATE_MAIOR_QUE_O_TOTAL',
      },
      {
        dados: { canalPedido: 'APP', pontosResgatados: 1 },
        token: semConta.token,
        status: 404,
        erro: 'CONTA_FIDELIDADE_NAO_ENCONTRADA',
      },
      { dados: { canalPedido: 'TOTEM', pontosResgatados: 1 }, status: 401, erro: 'LOGIN_OBRIGATORIO' },
      {
        dados: { canalPedido: 'APP', pontosResgatados: 0 },
        token: cliente.token,
        status: 422,
        erro: 'VALIDATION_ERROR',
      },
    ];

    for (const caso of casos) {
      const resposta = await pedir(caso.dados, caso.token, caso.quantidade).expect(caso.status);
      expect(codigoDoErro(resposta)).toBe(caso.erro);
    }

    expect(await saldoDePontos(cliente.id)).toBe(50);
    expect(await cenario.prisma.client.pedido.count({ where: { clienteId: cliente.id } })).toBe(pedidosAntes);
  });

  it('resgate que cobre o total aprova o pedido sem cobrança e sem crédito de pontos', async () => {
    const cliente = await clienteComConta(200);

    const resposta = await pedir({ canalPedido: 'PICKUP', pontosResgatados: 109 }, cliente.token).expect(201);
    const pedido = resposta.body as PedidoDto;
    expect(pedido).toMatchObject({ total: 0, desconto: 10.9, status: 'PAGAMENTO_APROVADO' });
    expect(await saldoDePontos(cliente.id)).toBe(91);

    const historico = await cenario.prisma.client.pedidoStatusHistorico.findMany({
      where: { pedidoId: pedido.id },
      orderBy: { id: 'asc' },
    });
    expect(historico.map((mudanca) => [mudanca.statusNovo, mudanca.usuarioId])).toEqual([
      ['AGUARDANDO_PAGAMENTO', cliente.id],
      ['PAGAMENTO_APROVADO', null],
    ]);

    const pagamento = await enviar('/pagamentos', { pedidoId: pedido.id, formaPagamento: 'PIX' }, cliente.token).expect(
      409,
    );
    expect(codigoDoErro(pagamento)).toBe('PEDIDO_NAO_AGUARDA_PAGAMENTO');
    expect((await movimentosDoPedido(pedido.id)).map((movimento) => movimento.tipo)).toEqual(['RESGATE']);
  });

  it('no BALCAO, a equipe consulta o saldo pelo CPF, identifica o cliente e resgata os pontos dele', async () => {
    const cliente = await clienteComConta(40);

    const consulta = await enviar('/fidelidade/consulta', { cpf: cliente.cpf }, atendente.token).expect(200);
    expect((consulta.body as ContaFidelidadeDto).saldoPontos).toBe(40);
    expect(
      await cenario.prisma.client.logAuditoria.findMany({
        where: { acao: 'CONTA_FIDELIDADE_CONSULTADA', entidadeId: String(cliente.id) },
      }),
    ).toMatchObject([{ usuarioId: atendente.id, entidade: 'conta_fidelidade', dados: {} }]);

    await enviar('/fidelidade/consulta', { cpf: cliente.cpf }, cliente.token).expect(403);
    await enviar('/fidelidade/consulta', { cpf: cliente.cpf }, cozinha.token).expect(403);
    const desconhecido = await enviar('/fidelidade/consulta', { cpf: gerarCpf() }, atendente.token).expect(404);
    expect(codigoDoErro(desconhecido)).toBe('CONTA_FIDELIDADE_NAO_ENCONTRADA');

    const resposta = await pedir(
      { canalPedido: 'BALCAO', cpfCliente: cliente.cpf, pontosResgatados: 10 },
      atendente.token,
      2,
    ).expect(201);
    const pedido = resposta.body as PedidoDto;
    expect(pedido).toMatchObject({ clienteId: cliente.id, desconto: 1, total: 20.8 });
    expect(await saldoDePontos(cliente.id)).toBe(30);

    await pagarAprovado(pedido.id, atendente.token);
    expect(await saldoDePontos(cliente.id)).toBe(50);

    const casos: { dados: Record<string, unknown>; token: string; status: number; erro: string }[] = [
      {
        dados: { canalPedido: 'BALCAO', pontosResgatados: 5 },
        token: atendente.token,
        status: 422,
        erro: 'CPF_CLIENTE_INVALIDO_NO_PEDIDO',
      },
      {
        dados: { canalPedido: 'APP', cpfCliente: cliente.cpf },
        token: cliente.token,
        status: 422,
        erro: 'CPF_CLIENTE_INVALIDO_NO_PEDIDO',
      },
      {
        dados: { canalPedido: 'BALCAO', cpfCliente: gerarCpf() },
        token: atendente.token,
        status: 404,
        erro: 'CONTA_FIDELIDADE_NAO_ENCONTRADA',
      },
    ];

    for (const caso of casos) {
      const recusado = await pedir(caso.dados, caso.token).expect(caso.status);
      expect(codigoDoErro(recusado)).toBe(caso.erro);
    }

    const identificado = (await pedir({ canalPedido: 'BALCAO', cpfCliente: cliente.cpf }, atendente.token).expect(201))
      .body as PedidoDto;
    await enviar(`/pedidos/${identificado.id}/cancelamento`, {}, atendente.token).expect(200);
  });

  it('o cancelamento devolve os pontos resgatados e retira os creditados, e é recusado se o saldo não cobre', async () => {
    const cliente = await clienteComConta(100);

    const comResgate = (await pedir({ canalPedido: 'APP', pontosResgatados: 30 }, cliente.token).expect(201))
      .body as PedidoDto;
    await pagarAprovado(comResgate.id, cliente.token);
    expect(await saldoDePontos(cliente.id)).toBe(77);

    await enviar(`/pedidos/${comResgate.id}/cancelamento`, {}, cliente.token).expect(200);
    expect(await saldoDePontos(cliente.id)).toBe(100);
    expect((await movimentosDoPedido(comResgate.id)).map((movimento) => [movimento.tipo, movimento.pontos])).toEqual([
      ['RESGATE', -30],
      ['CREDITO', 7],
      ['ESTORNO', 23],
    ]);
    const [cancelamento] = await cenario.prisma.client.logAuditoria.findMany({
      where: { acao: 'PEDIDO_CANCELADO', entidadeId: String(comResgate.id) },
    });
    expect(cancelamento.dados).toMatchObject({ pontosEstornados: 23 });

    const pago = (await pedir({ canalPedido: 'APP' }, cliente.token, 3).expect(201)).body as PedidoDto;
    await pagarAprovado(pago.id, cliente.token);
    await cenario.prisma.client.contaFidelidade.update({ where: { usuarioId: cliente.id }, data: { saldoPontos: 10 } });

    const semSaldo = await enviar(`/pedidos/${pago.id}/cancelamento`, {}, cliente.token).expect(409);
    expect(codigoDoErro(semSaldo)).toBe('PONTOS_INSUFICIENTES');
    expect(await saldoDePontos(cliente.id)).toBe(10);
    expect((await cenario.prisma.client.pedido.findUniqueOrThrow({ where: { id: pago.id } })).status).toBe(
      'PAGAMENTO_APROVADO',
    );
    expect((await cenario.prisma.client.pagamento.findFirstOrThrow({ where: { pedidoId: pago.id } })).status).toBe(
      'APROVADO',
    );
  });

  it('a revogação congela a conta: guarda o saldo, suspende créditos e resgates, e a nova adesão com o mesmo CPF reativa', async () => {
    const cliente = await clienteComConta(60);
    const comResgate = (await pedir({ canalPedido: 'APP', pontosResgatados: 10 }, cliente.token).expect(201))
      .body as PedidoDto;
    const aPagar = (await pedir({ canalPedido: 'APP' }, cliente.token, 2).expect(201)).body as PedidoDto;

    const resposta = await enviar('/fidelidade/revogacao', {}, cliente.token).expect(200);
    const revogacao = resposta.body as ConsentimentoDto;
    expect(revogacao.finalidade).toBe('FIDELIDADE');
    expect(new Date(revogacao.revogadoEm!).getTime()).toBeGreaterThanOrEqual(new Date(revogacao.concedidoEm).getTime());

    const [consentimento] = await cenario.prisma.client.consentimento.findMany({ where: { usuarioId: cliente.id } });
    expect(consentimento.revogadoEm).not.toBeNull();
    expect(
      await cenario.prisma.client.logAuditoria.findMany({
        where: { acao: 'CONSENTIMENTO_REVOGADO', entidadeId: String(consentimento.id) },
      }),
    ).toMatchObject([{ usuarioId: cliente.id, entidade: 'consentimento', dados: { finalidade: 'FIDELIDADE' } }]);

    const repetida = await enviar('/fidelidade/revogacao', {}, cliente.token).expect(409);
    expect(codigoDoErro(repetida)).toBe('CONSENTIMENTO_JA_REVOGADO');

    const conta = await consultar('/fidelidade', cliente.token).expect(200);
    expect(conta.body).toMatchObject({ saldoPontos: 50, ativa: false });
    await consultar('/fidelidade/movimentos', cliente.token).expect(200);

    const recusas = [
      await enviar('/fidelidade/consulta', { cpf: cliente.cpf }, atendente.token).expect(404),
      await pedir({ canalPedido: 'APP', pontosResgatados: 5 }, cliente.token).expect(404),
      await pedir({ canalPedido: 'BALCAO', cpfCliente: cliente.cpf }, atendente.token).expect(404),
    ];
    for (const recusa of recusas) {
      expect(codigoDoErro(recusa)).toBe('CONTA_FIDELIDADE_NAO_ENCONTRADA');
    }

    await pagarAprovado(aPagar.id, cliente.token);
    expect(await movimentosDoPedido(aPagar.id)).toEqual([]);

    await enviar(`/pedidos/${comResgate.id}/cancelamento`, {}, cliente.token).expect(200);
    expect(await saldoDePontos(cliente.id)).toBe(60);

    const outroCpf = await enviar(
      '/fidelidade/adesao',
      { cpf: gerarCpf(), aceiteFidelidade: true },
      cliente.token,
    ).expect(409);
    expect(codigoDoErro(outroCpf)).toBe('CPF_DIFERENTE_DA_CONTA');

    const readesao = await enviar(
      '/fidelidade/adesao',
      { cpf: cliente.cpf, aceiteFidelidade: true },
      cliente.token,
    ).expect(201);
    expect(readesao.body).toMatchObject({ saldoPontos: 60, ativa: true });
    const consentimentos = await cenario.prisma.client.consentimento.findMany({
      where: { usuarioId: cliente.id },
      orderBy: { id: 'asc' },
    });
    expect(consentimentos.map((registro) => registro.revogadoEm === null)).toEqual([false, true]);

    const semConta = await cenario.criarCliente();
    const semAdesao = await enviar('/fidelidade/revogacao', {}, semConta.token).expect(404);
    expect(codigoDoErro(semAdesao)).toBe('CONTA_FIDELIDADE_NAO_ENCONTRADA');
    await enviar('/fidelidade/revogacao', {}, atendente.token).expect(403);
    await enviar('/fidelidade/revogacao', {}).expect(401);
  });
});
