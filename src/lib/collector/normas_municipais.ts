import { upsertEdital } from '../db/database.js';
import { analyzeEdital, getRegionFromUf } from './edital_analyzer.js';
import { getDefaultPrefeituraUrls } from './prefeituras_catalog.js';

interface QueridoDiarioGazette {
  territory_id: string;
  date: string;
  url: string;
  territory_name: string;
  state_code: string;
  excerpts?: string[];
  edition?: string;
  is_extra_edition?: boolean;
}

interface QueridoDiarioResponse {
  total_gazettes: number;
  gazettes: QueridoDiarioGazette[];
}

interface ExtractedNorma {
  tipo: 'Lei Municipal' | 'Decreto Regulamentador' | 'Norma / Portaria Municipal';
  numero: string;
  ano: number;
  ementa: string;
}

const NORMA_QUERIES = [
  '"dispõe sobre as consignações em folha de pagamento"',
  '"regulamenta as consignações em folha de pagamento"',
  '"dispõe sobre consignações em folha de pagamento"',
  '"regulamenta as consignações facultativas"',
  '"cartão do servidor" "consignações"',
  '"cartão benefício" "consignações em folha"',
  '"margem consignável" "cartão de crédito consignado"',
];

function cleanExcerpt(raw: string): string {
  return (raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDateBR(isoDate: string): string {
  const m = (isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate || 'não informado';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function extractNormaInfo(text: string, dateIso: string): ExtractedNorma | null {
  const clean = cleanExcerpt(text);
  const lower = clean.toLowerCase();

  // Deve tratar efetivamente de consignação / margem / cartão consignado/servidor
  const isConsignadoTheme =
    lower.includes('consignaç') ||
    lower.includes('consignac') ||
    lower.includes('margem consign') ||
    lower.includes('cartão consignado') ||
    lower.includes('cartao consignado') ||
    lower.includes('cartão benefício') ||
    lower.includes('cartao beneficio') ||
    lower.includes('cartão do servidor') ||
    lower.includes('cartao do servidor') ||
    lower.includes('consignatária') ||
    lower.includes('consignataria');

  if (!isConsignadoTheme) return null;

  // Rejeita falsos positivos comuns em diários (balancetes, extratos de pagamento bancário, atas)
  const noisePatterns = [
    'balancete financeiro',
    'empenho nº',
    'nota de liquidação',
    'ordem bancária',
    'extrato de conta',
    'consignado em ata',
    'fica consignado que',
  ];
  for (const noise of noisePatterns) {
    if (lower.includes(noise)) return null;
  }

  const fallbackYear = parseInt((dateIso || '').slice(0, 4), 10) || new Date().getFullYear();

  // Tenta extrair Lei Municipal / Lei Complementar / Decreto / Portaria com número
  const leiMatch = clean.match(
    /\b(LEI\s+(?:COMPLEMENTAR\s+|MUNICIPAL\s+)?N[º°o\.]*\s*[0-9\.]+(?:\/[0-9]{2,4})?(?:,\s*DE\s+[0-9]{1,2}\s+DE\s+[A-ZÇÃÕÉÍÓÚ]+\s+DE\s+[0-9]{4})?)/i
  );
  const decMatch = clean.match(
    /\b(DECRETO\s+(?:MUNICIPAL\s+|EXECUTIVO\s+)?N[º°o\.:]*\s*[0-9\.]+(?:\/[0-9]{2,4})?(?:-[A-Z]{1,4})?(?:,\s*DE\s+[0-9]{1,2}\s+DE\s+[A-ZÇÃÕÉÍÓÚ]+\s+DE\s+[0-9]{4})?)/i
  );
  const portMatch = clean.match(
    /\b((?:PORTARIA|INSTRU[ÇC][ÃA]O\s+NORMATIVA|RESOLU[ÇC][ÃA]O)\s+(?:MUNICIPAL\s+)?N[º°o\.]*\s*[0-9\.]+(?:\/[0-9]{2,4})?)/i
  );

  let tipo: ExtractedNorma['tipo'] = 'Lei Municipal';
  let rawNum = '';

  if (leiMatch) {
    tipo = 'Lei Municipal';
    rawNum = leiMatch[1].trim();
  } else if (decMatch) {
    tipo = 'Decreto Regulamentador';
    rawNum = decMatch[1].trim();
  } else if (portMatch) {
    tipo = 'Norma / Portaria Municipal';
    rawNum = portMatch[1].trim();
  } else {
    // Exige pelo menos menção clara a ementa normativa ("dispõe sobre" / "regulamenta")
    if (!lower.includes('dispõe sobre') && !lower.includes('dispoe sobre') && !lower.includes('regulamenta')) {
      return null;
    }
    tipo = lower.includes('decreto') ? 'Decreto Regulamentador' : 'Lei Municipal';
    rawNum = `${tipo === 'Decreto Regulamentador' ? 'Decreto' : 'Lei'} Municipal (${formatDateBR(dateIso)})`;
  }

  // Normaliza formatação do número (remove data longa se vier no final, mantendo número e ano sem duplicar)
  const shortNum = rawNum
    .replace(/,\s*DE\s+[0-9]{1,2}\s+DE\s+[A-ZÇÃÕÉÍÓÚ]+\s+DE\s+([0-9]{4})/i, (_m, yr) =>
      rawNum.includes(`/${yr}`) ? '' : `/${yr}`
    )
    .replace(/\s+/g, ' ')
    .trim();

  const yearMatch = shortNum.match(/\b(202[0-9])\b/) || rawNum.match(/\b(202[0-9])\b/);
  const ano = yearMatch ? parseInt(yearMatch[1], 10) : fallbackYear;

  // Extrai trecho mais informativo da ementa
  let ementa = clean;
  const ementaMatch = clean.match(/((?:EMENTA\s*:?\s*)?(?:DISP[ÕO]E\s+SOBRE|REGULAMENTA|ALTERA|INSTITUI|AUTORIZA)[\s\S]{25,380})/i);
  if (ementaMatch) {
    ementa = ementaMatch[1].trim();
  } else if (ementa.length > 420) {
    ementa = ementa.slice(0, 417) + '...';
  }

  return {
    tipo,
    numero: shortNum.slice(0, 70),
    ano,
    ementa,
  };
}

function slugify(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

/**
 * Coletor Nacional de Leis, Decretos e Normas Municipais de Consignado
 * via API Pública do Querido Diário (Open Knowledge Brasil).
 *
 * Opera de forma estritamente aditiva/idempotente (upsert por ID determinístico),
 * sem nunca remover ou sobrescrever chamamentos públicos existentes.
 */
export async function runNormasMunicipaisSync(targetUfs?: string[]): Promise<{
  totalFound: number;
  newItems: number;
  updatedItems: number;
}> {
  let totalFound = 0;
  let newItems = 0;
  let updatedItems = 0;

  const processedIds = new Set<string>();
  const ufFilterSet = targetUfs && targetUfs.length > 0 ? new Set(targetUfs.map(u => u.toUpperCase())) : null;

  console.log('[Normas Collector] Iniciando varredura nacional de Leis e Decretos de Consignado (Querido Diário)...');

  for (const query of NORMA_QUERIES) {
    try {
      const apiUrl = `https://queridodiario.ok.org.br/api/gazettes?querystring=${encodeURIComponent(query)}&published_since=2024-01-01&size=25&excerpt_size=600&number_of_excerpts=2`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 28000);

      const res = await fetch(apiUrl, {
        headers: {
          'User-Agent': 'ConsignadoMonitor/2.9 (Monitor Nacional de Consignado)',
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        console.warn(`[Normas Collector] HTTP ${res.status} para consulta ${query}`);
        continue;
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        console.warn(`[Normas Collector] Resposta não-JSON para consulta ${query}`);
        continue;
      }

      const data = (await res.json()) as QueridoDiarioResponse;
      const gazettes = Array.isArray(data?.gazettes) ? data.gazettes : [];

      for (const g of gazettes) {
        if (!g.territory_name || !g.state_code || !g.url) continue;
        const uf = g.state_code.toUpperCase();
        if (ufFilterSet && !ufFilterSet.has(uf)) continue;

        const combinedExcerpt = (g.excerpts || []).join(' ... ');
        const extracted = extractNormaInfo(combinedExcerpt, g.date);
        if (!extracted) continue;

        const normSlug = slugify(extracted.numero) || slugify(g.date);
        const id = `norma_qd_${g.territory_id}_${normSlug}`;
        if (processedIds.has(id)) continue;
        processedIds.add(id);

        totalFound++;

        const municipio = g.territory_name.trim();
        const orgao = `Prefeitura Municipal de ${municipio} (${uf})`;
        const dataPubBR = formatDateBR(g.date);

        const analysis = analyzeEdital({
          objeto: extracted.ementa,
          numero_edital: extracted.numero,
          modalidade: extracted.tipo,
          uf,
          orgao,
          data_publicacao: dataPubBR,
          data_encerramento: 'Vigência Contínua',
        });

        const defaultPortal = getDefaultPrefeituraUrls(municipio, uf);

        const result = upsertEdital({
          id,
          numero_edital: extracted.numero,
          ano: extracted.ano,
          uf,
          regiao: getRegionFromUf(uf),
          municipio,
          orgao,
          objeto: extracted.ementa,
          modalidade: extracted.tipo,
          is_chamamento: 2, // 2 = Lei / Norma Municipal
          tem_emprestimo: analysis.tem_emprestimo === 'Sim' ? 'Sim' : 'Sim',
          tipo_cartao: analysis.tipo_cartao,
          data_publicacao: dataPubBR,
          data_encerramento: 'Vigência Contínua',
          prazo_credenciamento: 'Fluxo Contínuo / Conforme Norma',
          bancos_credenciados: 'Instituições financeiras e consignatárias autorizadas pelo BACEN',
          sistema_averbacao: analysis.sistema_averbacao,
          margem_consignavel: analysis.margem_consignavel,
          prazo_maximo: analysis.prazo_maximo,
          taxa_limitacao: analysis.taxa_limitacao,
          documentacao_exigida: analysis.documentacao_exigida,
          contato_orgao: `Secretaria de Administração / RH - ${municipio}/${uf}`,
          situacao: 'Vigente',
          link_chamamento: g.url,
          link_portal_compras: defaultPortal.portal_url || null,
          link_edital: g.url,
          link_fonte: g.url,
          portal_prefeitura_url: defaultPortal.portal_url || undefined,
          origem: 'Diário Oficial / Legislação (Querido Diário)',
        });

        if (result.isNew) newItems++;
        if (result.isUpdated) updatedItems++;
      }

      // Pausa curta entre consultas para respeitar rate-limit da API pública
      await new Promise(resolve => setTimeout(resolve, 450));
    } catch (err: any) {
      console.warn(`[Normas Collector] Erro na consulta ${query}:`, err?.message || err);
    }
  }

  console.log(
    `[Normas Collector] Concluído: ${totalFound} leis/normas identificadas (${newItems} novas, ${updatedItems} atualizadas).`
  );
  return { totalFound, newItems, updatedItems };
}
