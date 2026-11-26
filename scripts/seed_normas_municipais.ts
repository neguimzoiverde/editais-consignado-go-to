import { getDb } from '../src/lib/db/database.ts';

const db = getDb();

console.log('--- CADASTRANDO NOVA MODALIDADE: LEIS & NORMAS MUNICIPAIS DE CONSIGNADO ---');

// 1. Cadastra estatísticas de folha de Luziânia / GO (Dados reais de bases.folha_luziania do Postgres srv01)
const luzianiaFolha = {
  codigo_ibge: '5212501',
  municipio: 'Luziânia',
  uf: 'GO',
  regiao: 'Centro-Oeste',
  competencia: '2026-08',
  total_servidores: 7089,
  total_efetivos: 2896,
  total_aposentados: 1380,
  total_pensionistas: 311,
  total_comissionados: 227,
  total_temporarios: 666,
  total_outros: 1609,
  elegiveis_consignado: 4601, // Efetivos + Aposentados + Pensionistas + Estatutários
  elegiveis_pct: 65,
  valor_folha_bruta: 29011189.95,
  valor_folha_liquida: 23965004.30,
  potencial_margem_35: 10153916.48,
  potencial_cartao_5: 1450559.50,
  fonte_dados: 'Folha Nominal Municipal (Postgres bases.folha_luziania)',
  sistema_transparencia: 'Prodata Informática (ProdataWeb SIG)',
  link_transparencia: 'https://luziania.prodataweb.inf.br',
  link_folha_pagamento: 'https://luziania.prodataweb.inf.br/sig/app.html#/transparencia/transparencia-folha-pagamento/',
  link_tce: 'https://www.tcm.go.gov.br/portal-transparencia/'
};

const insertFolhaStmt = db.prepare(`
  INSERT INTO prefeituras_folha_stats (
    codigo_ibge, municipio, uf, regiao, competencia,
    total_servidores, total_efetivos, total_aposentados, total_pensionistas,
    total_comissionados, total_temporarios, total_outros,
    elegiveis_consignado, elegiveis_pct, valor_folha_bruta, valor_folha_liquida,
    potencial_margem_35, potencial_cartao_5, fonte_dados,
    sistema_transparencia, link_transparencia, link_folha_pagamento, link_tce,
    updated_at
  ) VALUES (
    ?, ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?,
    ?, ?, ?, ?,
    ?
  )
  ON CONFLICT(codigo_ibge) DO UPDATE SET
    total_servidores = excluded.total_servidores,
    total_efetivos = excluded.total_efetivos,
    total_aposentados = excluded.total_aposentados,
    total_pensionistas = excluded.total_pensionistas,
    total_comissionados = excluded.total_comissionados,
    total_temporarios = excluded.total_temporarios,
    total_outros = excluded.total_outros,
    elegiveis_consignado = excluded.elegiveis_consignado,
    elegiveis_pct = excluded.elegiveis_pct,
    valor_folha_bruta = excluded.valor_folha_bruta,
    valor_folha_liquida = excluded.valor_folha_liquida,
    potencial_margem_35 = excluded.potencial_margem_35,
    potencial_cartao_5 = excluded.potencial_cartao_5,
    fonte_dados = excluded.fonte_dados,
    sistema_transparencia = excluded.sistema_transparencia,
    link_transparencia = excluded.link_transparencia,
    link_folha_pagamento = excluded.link_folha_pagamento,
    link_tce = excluded.link_tce,
    updated_at = excluded.updated_at
`);

const nowIso = new Date().toISOString();
insertFolhaStmt.run(
  luzianiaFolha.codigo_ibge, luzianiaFolha.municipio, luzianiaFolha.uf, luzianiaFolha.regiao, luzianiaFolha.competencia,
  luzianiaFolha.total_servidores, luzianiaFolha.total_efetivos, luzianiaFolha.total_aposentados, luzianiaFolha.total_pensionistas,
  luzianiaFolha.total_comissionados, luzianiaFolha.total_temporarios, luzianiaFolha.total_outros,
  luzianiaFolha.elegiveis_consignado, luzianiaFolha.elegiveis_pct, luzianiaFolha.valor_folha_bruta, luzianiaFolha.valor_folha_liquida,
  luzianiaFolha.potencial_margem_35, luzianiaFolha.potencial_cartao_5, luzianiaFolha.fonte_dados,
  luzianiaFolha.sistema_transparencia, luzianiaFolha.link_transparencia, luzianiaFolha.link_folha_pagamento, luzianiaFolha.link_tce,
  nowIso
);
console.log('✅ Folha de Luziânia / GO cadastrada com sucesso.');

// 2. Registros da Nova Modalidade (Leis, Decretos e Normas Regulamentadoras)
const normas = [
  {
    id: 'norma_luziania_lei_4837_2026',
    numero_edital: 'Lei nº 4.837/2026 (Alt. Lei 4.484/2022)',
    uf: 'GO',
    municipio: 'Luziânia',
    orgao: 'Prefeitura Municipal de Luziânia - Gabinete do Prefeito',
    objeto: 'Dispõe sobre consignações em folha de pagamento dos servidores municipais e autoriza cartão do servidor (Art. 1º, II, b e Art. 2º). Art. 10 determina expressamente chamamento público e credenciamento de instituições financeiras. Art. 7º estipula pagamento de contrapartida ao Município por linha averbada no contracheque. Margem 35% Empréstimo + 5% Cartão.',
    modalidade: 'Lei / Norma Municipal',
    data_publicacao: '2026-03-19',
    data_encerramento: 'Vigência Contínua',
    situacao: 'Vigente',
    link_fonte: 'https://www.luziania.go.gov.br',
    link_edital: 'https://sapl.luziania.go.leg.br',
    origem: 'Legislação Municipal / Diário Oficial',
    is_chamamento: 2, // 2 = Modalidade Norma / Lei
    ano: 2026,
    regiao: 'Centro-Oeste',
    tem_emprestimo: 'Sim',
    tipo_cartao: 'Cartão Benefício',
    prazo_credenciamento: 'Fluxo Contínuo / Conforme Regulamento',
    bancos_credenciados: 'Instituições financeiras e de crédito autorizadas pelo BACEN (Art. 10)',
    sistema_averbacao: 'Portal de Gerenciamento das Consignações (Art. 4º, § 3º)',
    margem_consignavel: '35% empréstimo + 5% cartão (Teto Global 70%)',
    prazo_maximo: '96 a 120 meses (Diferenciado para imóvel/veículos - Art. 8º)',
    taxa_limitacao: 'Teto BACEN / Fixado em regulamento municipal',
    documentacao_exigida: 'Habilitação Jurídica, Regularidade Fiscal e Qualificação Técnica',
    contato_orgao: 'Gabinete do Prefeito / Sec. Administração (61) 3906-3080',
    portal_prefeitura_url: 'https://www.luziania.go.gov.br',
    link_chamamento: 'https://www.luziania.go.gov.br/cidadao/legislacao'
  },
  {
    id: 'norma_goiania_dec_206_2026',
    numero_edital: 'Decreto nº 206/2026 (Alt. Dec. 1.587/2019)',
    uf: 'GO',
    municipio: 'Goiânia',
    orgao: 'Prefeitura de Goiânia - Secretaria Municipal de Administração',
    objeto: 'Regulamenta o sistema de consignações em folha de pagamento dos servidores públicos do Município de Goiânia. Fixa margem consignável de até 30% da remuneração líquida, Custo Efetivo Total (CET) limitado ao CDI + 1,5% ao mês e credenciamento de instituições financeiras com programa de compliance.',
    modalidade: 'Decreto Regulamentador',
    data_publicacao: '2026-01-15',
    data_encerramento: 'Vigência Contínua',
    situacao: 'Vigente',
    link_fonte: 'https://www.goiania.go.gov.br',
    link_edital: 'https://www.goiania.go.gov.br/legislacao/',
    origem: 'Legislação Municipal / Diário Oficial',
    is_chamamento: 2,
    ano: 2026,
    regiao: 'Centro-Oeste',
    tem_emprestimo: 'Sim',
    tipo_cartao: 'Não',
    prazo_credenciamento: 'Credenciamento Contínuo',
    bancos_credenciados: 'Bancos e financeiras autorizadas BACEN com integridade/compliance',
    sistema_averbacao: 'Sistema Eletrônico de Consignações de Goiânia',
    margem_consignavel: '30% da remuneração líquida',
    prazo_maximo: '96 a 120 meses',
    taxa_limitacao: 'CDI + 1,5% ao mês máximo',
    documentacao_exigida: 'Certidões Negativas, Licença BACEN e Programa de Compliance',
    contato_orgao: 'Secretaria de Administração de Goiânia',
    portal_prefeitura_url: 'https://www.goiania.go.gov.br',
    link_chamamento: 'https://transparencia.goiania.go.gov.br'
  },
  {
    id: 'norma_anapolis_lei_4328_2023',
    numero_edital: 'Lei nº 4.328/2023 (Alt. Lei 3.524/2010)',
    uf: 'GO',
    municipio: 'Anápolis',
    orgao: 'Prefeitura Municipal de Anápolis / ISSA',
    objeto: 'Dispõe sobre o regime de consignações em folha de pagamento dos servidores municipais de Anápolis, institutos de previdência e regras de averbação via sistema digital eConsig. Estabelece margem para empréstimos e cartão consignado.',
    modalidade: 'Lei / Norma Municipal',
    data_publicacao: '2023-10-18',
    data_encerramento: 'Vigência Contínua',
    situacao: 'Vigente',
    link_fonte: 'https://www.anapolis.go.gov.br',
    link_edital: 'https://www.anapolis.go.gov.br/legislacao/',
    origem: 'Legislação Municipal / Diário Oficial',
    is_chamamento: 2,
    ano: 2023,
    regiao: 'Centro-Oeste',
    tem_emprestimo: 'Sim',
    tipo_cartao: 'Cartão Consignado',
    prazo_credenciamento: 'Conforme Chamamento Público',
    bancos_credenciados: 'Instituições financeiras credenciadas no Município e no ISSA',
    sistema_averbacao: 'Sistema eConsig Anápolis / ISSA',
    margem_consignavel: '35% empréstimo + 5% cartão',
    prazo_maximo: '96 a 120 meses',
    taxa_limitacao: 'Teto BACEN',
    documentacao_exigida: 'Habilitação Jurídica e Regularidade Fiscal',
    contato_orgao: 'ISSA / Prefeitura de Anápolis',
    portal_prefeitura_url: 'https://www.anapolis.go.gov.br',
    link_chamamento: 'https://acessoainformacao.anapolis.go.gov.br'
  },
  {
    id: 'norma_itajuba_dec_11731_2026',
    numero_edital: 'Decreto nº 11.731/2026',
    uf: 'MG',
    municipio: 'Itajubá',
    orgao: 'Prefeitura Municipal de Itajubá - MG',
    objeto: 'Regulamenta as consignações em folha de pagamento dos servidores públicos municipais e institui a margem exclusiva de 5% destinada ao Cartão de Crédito Consignado e Cartão Benefício.',
    modalidade: 'Decreto Regulamentador',
    data_publicacao: '2026-02-10',
    data_encerramento: 'Vigência Contínua',
    situacao: 'Vigente',
    link_fonte: 'https://www.itajuba.mg.gov.br',
    link_edital: 'https://www.itajuba.mg.gov.br/diario-oficial/',
    origem: 'Legislação Municipal / Diário Oficial',
    is_chamamento: 2,
    ano: 2026,
    regiao: 'Sudeste',
    tem_emprestimo: 'Sim',
    tipo_cartao: 'Cartão Benefício',
    prazo_credenciamento: 'Credenciamento Contínuo',
    bancos_credenciados: 'Instituições autorizadas BACEN',
    sistema_averbacao: 'Sistema de Averbação Municipal de Itajubá',
    margem_consignavel: '35% empréstimo + 5% cartão benefício',
    prazo_maximo: '96 a 120 meses',
    taxa_limitacao: 'Teto BACEN',
    documentacao_exigida: 'Regularidade Fiscal e Certidões',
    contato_orgao: 'Setor de RH Prefeitura de Itajubá',
    portal_prefeitura_url: 'https://www.itajuba.mg.gov.br',
    link_chamamento: 'https://www.itajuba.mg.gov.br'
  },
  {
    id: 'norma_viamao_lei_5290_2024',
    numero_edital: 'Lei Municipal nº 5.290',
    uf: 'RS',
    municipio: 'Viamão',
    orgao: 'Prefeitura Municipal de Viamão - RS',
    objeto: 'Dispõe sobre as consignações em folha de pagamento dos servidores ativos, inativos e pensionistas do Poder Executivo de Viamão/RS. Autoriza convênios para empréstimos e implantação do Cartão Benefício consignado.',
    modalidade: 'Lei / Norma Municipal',
    data_publicacao: '2024-05-14',
    data_encerramento: 'Vigência Contínua',
    situacao: 'Vigente',
    link_fonte: 'https://www.viamao.rs.gov.br',
    link_edital: 'https://www.viamao.rs.gov.br/legislacao',
    origem: 'Legislação Municipal / Diário Oficial',
    is_chamamento: 2,
    ano: 2024,
    regiao: 'Sul',
    tem_emprestimo: 'Sim',
    tipo_cartao: 'Cartão Benefício',
    prazo_credenciamento: 'Credenciamento Contínuo',
    bancos_credenciados: 'Bancos e cooperativas credenciadas',
    sistema_averbacao: 'Portal IPM Atende.net Consignado',
    margem_consignavel: '35% empréstimo + 5% cartão benefício',
    prazo_maximo: '96 a 120 meses',
    taxa_limitacao: 'Teto BACEN',
    documentacao_exigida: 'Habilitação Jurídica e Regularidade Fiscal',
    contato_orgao: 'Secretaria de Administração de Viamão',
    portal_prefeitura_url: 'https://www.viamao.rs.gov.br',
    link_chamamento: 'https://viamao.atende.net'
  }
];

const insertEditalStmt = db.prepare(`
  INSERT INTO editais (
    id, numero_edital, uf, municipio, orgao, objeto, modalidade,
    data_publicacao, data_encerramento, situacao, link_fonte, link_edital,
    origem, historico, created_at, updated_at, is_new, is_chamamento, ano,
    regiao, tem_emprestimo, tipo_cartao, prazo_credenciamento,
    bancos_credenciados, sistema_averbacao, margem_consignavel, prazo_maximo,
    taxa_limitacao, documentacao_exigida, contato_orgao, portal_prefeitura_url,
    link_chamamento
  ) VALUES (
    ?, ?, ?, ?, ?, ?, ?,
    ?, ?, ?, ?, ?,
    ?, ?, ?, ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?
  )
  ON CONFLICT(id) DO UPDATE SET
    numero_edital = excluded.numero_edital,
    objeto = excluded.objeto,
    modalidade = excluded.modalidade,
    data_publicacao = excluded.data_publicacao,
    situacao = excluded.situacao,
    is_chamamento = excluded.is_chamamento,
    tem_emprestimo = excluded.tem_emprestimo,
    tipo_cartao = excluded.tipo_cartao,
    margem_consignavel = excluded.margem_consignavel,
    sistema_averbacao = excluded.sistema_averbacao,
    updated_at = excluded.updated_at
`);

for (const n of normas) {
  insertEditalStmt.run(
    n.id, n.numero_edital, n.uf, n.municipio, n.orgao, n.objeto, n.modalidade,
    n.data_publicacao, n.data_encerramento, n.situacao, n.link_fonte, n.link_edital,
    n.origem, JSON.stringify([{ data: nowIso, evento: 'Norma/Lei cadastrada no módulo de Legislação' }]),
    nowIso, nowIso, 1, n.is_chamamento, n.ano,
    n.regiao, n.tem_emprestimo, n.tipo_cartao, n.prazo_credenciamento,
    n.bancos_credenciados, n.sistema_averbacao, n.margem_consignavel, n.prazo_maximo,
    n.taxa_limitacao, n.documentacao_exigida, n.contato_orgao, n.portal_prefeitura_url,
    n.link_chamamento
  );
  console.log(`✅ ${n.modalidade} cadastrada: ${n.municipio}/${n.uf} - ${n.numero_edital}`);
}

console.log('--- CONCLUÍDO COM SUCESSO ---');
