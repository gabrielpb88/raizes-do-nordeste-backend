import { PedidoDto } from '../src/pedidos/interfaces/pedido.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import {
  VendasPorCanalDto,
  VendasPorProdutoDto,
  VendasPorUnidadeDto,
} from '../src/relatorios/interfaces/relatorio-vendas.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';
import { gerarCpf } from './apoio/gerar-cpf';

const TRES_HORAS = 3 * 60 * 60 * 1000;
const UM_DIA = 24 * 60 * 60 * 1000;

function dataEmBrasilia(deslocamento = 0): string {
  return new Date(Date.now() - TRES_HORAS + deslocamento).toISOString().slice(0, 10);
}

describe('Relatórios de vendas (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let gerente: UsuarioDeTeste;
  let unidadeA: UnidadeDto;
  let unidadeB: UnidadeDto;
  let cuscuz: ProdutoDto;
  let tapioca: ProdutoDto;

  function consultar(visao: string, consulta: Record<string, string | number> = {}, token = admin.token) {
    return cenario.http().get(`/relatorios/vendas/${visao}`).query(consulta).auth(token, { type: 'bearer' });
  }

  async function criarPedido(dados: Record<string, unknown>, token?: string): Promise<PedidoDto> {
    const requisicao = cenario.http().post('/pedidos');
    const resposta = await (token ? requisicao.auth(token, { type: 'bearer' }) : requisicao).send(dados).expect(201);

    return resposta.body as PedidoDto;
  }

  async function mudarStatus(pedido: PedidoDto, status: 'PAGAMENTO_APROVADO' | 'ENTREGUE' | 'CANCELADO') {
    await cenario.prisma.client.pedido.update({ where: { id: pedido.id }, data: { status } });
  }

  function codigoDoErro(resposta: { body: unknown }): string {
    return (resposta.body as RespostaErroDto).error;
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidadeA = await cenario.criarUnidade(admin.token);
    unidadeB = await cenario.criarUnidade(admin.token);
    gerente = await cenario.criarFuncionario(admin.token, 'GERENTE', unidadeA.id);
    const categoria = await cenario.criarCategoria(admin.token);
    cuscuz = await cenario.criarProduto(admin.token, categoria.id, { nome: 'Cuscuz do relatório', preco: 10 });
    tapioca = await cenario.criarProduto(admin.token, categoria.id, { nome: 'Tapioca do relatório', preco: 15 });

    for (const unidade of [unidadeA, unidadeB]) {
      await cenario.abrirUnidade(admin.token, unidade.id);

      for (const produto of [cuscuz, tapioca]) {
        await cenario
          .http()
          .post('/estoque/movimentacoes')
          .auth(admin.token, { type: 'bearer' })
          .send({ unidadeId: unidade.id, produtoId: produto.id, tipo: 'ENTRADA', quantidade: 50 })
          .expect(201);
        await cenario
          .http()
          .patch(`/unidades/${unidade.id}/produtos/${produto.id}/ativo`)
          .auth(admin.token, { type: 'bearer' })
          .send({ ativo: true })
          .expect(200);
      }
    }

    const cliente = await cenario.criarCliente();
    await cenario
      .http()
      .post('/fidelidade/adesao')
      .auth(cliente.token, { type: 'bearer' })
      .send({ cpf: gerarCpf(), aceiteFidelidade: true })
      .expect(201);
    await cenario.prisma.client.contaFidelidade.update({ where: { usuarioId: cliente.id }, data: { saldoPontos: 50 } });

    const noApp = (itens: { produtoId: number; quantidade: number }[], extra: Record<string, unknown> = {}) =>
      criarPedido({ unidadeId: unidadeA.id, canalPedido: 'APP', itens, ...extra }, cliente.token);

    await mudarStatus(await noApp([{ produtoId: cuscuz.id, quantidade: 2 }]), 'PAGAMENTO_APROVADO');
    await mudarStatus(
      await criarPedido({
        unidadeId: unidadeA.id,
        canalPedido: 'TOTEM',
        itens: [{ produtoId: tapioca.id, quantidade: 1 }],
      }),
      'ENTREGUE',
    );
    await mudarStatus(
      await noApp(
        [
          { produtoId: cuscuz.id, quantidade: 1 },
          { produtoId: tapioca.id, quantidade: 1 },
        ],
        { pontosResgatados: 50 },
      ),
      'PAGAMENTO_APROVADO',
    );
    await noApp([{ produtoId: cuscuz.id, quantidade: 3 }]);
    await mudarStatus(await noApp([{ produtoId: tapioca.id, quantidade: 2 }]), 'CANCELADO');
    await mudarStatus(
      await criarPedido(
        { unidadeId: unidadeB.id, canalPedido: 'BALCAO', itens: [{ produtoId: cuscuz.id, quantidade: 1 }] },
        admin.token,
      ),
      'PAGAMENTO_APROVADO',
    );
  });

  afterAll(() => cenario.encerrar());

  it('consolida por unidade só os pedidos com pagamento aprovado, com o desconto dos pontos', async () => {
    const relatorio = (await consultar('unidades').expect(200)).body as VendasPorUnidadeDto;

    expect(relatorio.periodo).toEqual({ de: `${dataEmBrasilia().slice(0, 8)}01`, ate: dataEmBrasilia() });
    expect(relatorio.itens.find((item) => item.unidadeId === unidadeA.id)).toEqual({
      unidadeId: unidadeA.id,
      unidade: unidadeA.nome,
      pedidos: 3,
      subtotal: 60,
      desconto: 5,
      totalVendido: 55,
    });
    expect(relatorio.itens.find((item) => item.unidadeId === unidadeB.id)).toMatchObject({
      pedidos: 1,
      subtotal: 10,
      desconto: 0,
      totalVendido: 10,
    });

    const daUnidade = (await consultar('unidades', { unidadeId: unidadeA.id }).expect(200)).body as VendasPorUnidadeDto;
    expect(daUnidade.itens).toHaveLength(1);
    expect(daUnidade.totais).toEqual({ pedidos: 3, subtotal: 60, desconto: 5, totalVendido: 55 });
  });

  it('consolida por canal e por produto, com os filtros de unidade e de canal', async () => {
    const porCanal = (await consultar('canais', { unidadeId: unidadeA.id }).expect(200)).body as VendasPorCanalDto;
    expect(porCanal.itens).toEqual([
      { canalPedido: 'APP', pedidos: 2, subtotal: 45, desconto: 5, totalVendido: 40 },
      { canalPedido: 'TOTEM', pedidos: 1, subtotal: 15, desconto: 0, totalVendido: 15 },
    ]);
    expect(porCanal.totais).toEqual({ pedidos: 3, subtotal: 60, desconto: 5, totalVendido: 55 });

    const porProduto = (await consultar('produtos', { unidadeId: unidadeA.id }).expect(200))
      .body as VendasPorProdutoDto;
    expect(porProduto.itens).toEqual([
      { produtoId: cuscuz.id, produto: cuscuz.nome, quantidade: 3, receita: 30 },
      { produtoId: tapioca.id, produto: tapioca.nome, quantidade: 2, receita: 30 },
    ]);
    expect(porProduto.totais).toEqual({ quantidade: 5, receita: 60 });

    const noTotem = (await consultar('produtos', { unidadeId: unidadeA.id, canalPedido: 'TOTEM' }).expect(200))
      .body as VendasPorProdutoDto;
    expect(noTotem.itens).toEqual([{ produtoId: tapioca.id, produto: tapioca.nome, quantidade: 1, receita: 15 }]);
  });

  it('respeita o período informado e devolve listas vazias fora dele', async () => {
    const hoje = dataEmBrasilia();
    const deHoje = (await consultar('canais', { unidadeId: unidadeA.id, de: hoje, ate: hoje }).expect(200))
      .body as VendasPorCanalDto;
    expect(deHoje.periodo).toEqual({ de: hoje, ate: hoje });
    expect(deHoje.totais.pedidos).toBe(3);

    const amanha = dataEmBrasilia(UM_DIA);
    const futuro = (await consultar('produtos', { unidadeId: unidadeA.id, de: amanha, ate: amanha }).expect(200))
      .body as VendasPorProdutoDto;
    expect(futuro).toEqual({ periodo: { de: amanha, ate: amanha }, itens: [], totais: { quantidade: 0, receita: 0 } });
  });

  it('recusa outros perfis, filtros inválidos, período invertido e unidade inexistente', async () => {
    const casos: {
      visao: string;
      consulta: Record<string, string | number>;
      token?: string;
      status: number;
      erro: string;
    }[] = [
      { visao: 'unidades', consulta: {}, token: gerente.token, status: 403, erro: 'FORBIDDEN' },
      { visao: 'canais', consulta: { de: '2026-02-30' }, status: 422, erro: 'VALIDATION_ERROR' },
      { visao: 'canais', consulta: { ate: '28/12/2026' }, status: 422, erro: 'VALIDATION_ERROR' },
      { visao: 'produtos', consulta: { canalPedido: 'DRIVE' }, status: 422, erro: 'VALIDATION_ERROR' },
      { visao: 'produtos', consulta: { de: '2026-12-10', ate: '2026-12-01' }, status: 422, erro: 'PERIODO_INVALIDO' },
      { visao: 'unidades', consulta: { unidadeId: 2147483647 }, status: 404, erro: 'UNIDADE_NAO_ENCONTRADA' },
    ];

    for (const caso of casos) {
      const resposta = await consultar(caso.visao, caso.consulta, caso.token).expect(caso.status);
      expect(codigoDoErro(resposta)).toBe(caso.erro);
    }

    const dataInvalida = await consultar('canais', { de: '2026-02-30' }).expect(422);
    expect((dataInvalida.body as RespostaErroDto).details).toEqual([
      { field: 'de', issue: 'de deve ser uma data válida no formato AAAA-MM-DD' },
    ]);

    const semToken = await cenario.http().get('/relatorios/vendas/unidades').expect(401);
    expect(codigoDoErro(semToken)).toBe('UNAUTHORIZED');
  });
});
