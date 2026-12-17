import i18n from '../i18n';
import { buildWhatsAppLink } from '../config/site';
import {
  CalculoResultado,
  ServiceDefinition,
  formatarDataHoraPorIdioma,
  formatarHoraPorIdioma,
  formatarMoeda,
} from '../lib/calcularPreco';

export interface AgendamentoPayload {
  servico: ServiceDefinition;
  origem: string;
  destino: string;
  dataSaida: string;
  horaSaida: string;
  horaRetorno?: string;
  retornoOutroDia?: boolean;
  distanciaKm: number;
  calculo: CalculoResultado | null;
  nomeCliente: string;
  telefoneCliente: string;
  agendandoParaOutraPessoa: boolean;
  nomePassageiro?: string;
  telefonePassageiro?: string;
  observacoes?: string;
  origemFluxo?: 'site' | 'melhor_idade' | 'qr';
  lang: 'pt-BR' | 'en';
}

function fmtMoneyClean(val: number, lang: 'pt-BR' | 'en'): string {
  return formatarMoeda(val, lang).replace('R$\u00a0', 'R$ ');
}

function fmtKmClean(val: number, lang: 'pt-BR' | 'en'): string {
  return lang === 'pt-BR' ? `${val.toFixed(1).replace('.', ',').replace(',0', '')} km` : `${val.toFixed(1).replace('.0', '')} km`;
}

export function montarMensagemWhatsApp(payload: AgendamentoPayload): string {
  const {
    servico,
    origem,
    destino,
    dataSaida,
    horaSaida,
    horaRetorno,
    retornoOutroDia,
    distanciaKm,
    calculo,
    nomeCliente,
    telefoneCliente,
    agendandoParaOutraPessoa,
    nomePassageiro,
    telefonePassageiro,
    observacoes,
    lang,
  } = payload;

  const t = i18n.getFixedT(lang);
  const serviceName = t(`services.items.${servico.id}.nomeCurto`);
  const dataHoraTexto = formatarDataHoraPorIdioma(dataSaida, horaSaida, lang);

  const retornoTexto = retornoOutroDia
    ? t('whatsappMessages.returnOvernight')
    : servico.temRetorno
      ? horaRetorno
        ? formatarHoraPorIdioma(horaRetorno, lang)
        : t('whatsappMessages.returnToBeAgreed')
      : t('whatsappMessages.returnOneWay');

  const alertasTexto =
    calculo && calculo.alertas.length > 0
      ? `${t('whatsappMessages.alertPrefix')}: ${calculo.alertas
          .map((a) => t(`simulator.alerts.${a.tipo}`))
          .join(' ')}`
      : null;

  const passageiroTexto = agendandoParaOutraPessoa
    ? `${t('whatsappMessages.passenger')}: ${
        nomePassageiro?.trim() || t('whatsappMessages.passengerNotInformed')
      } (${telefonePassageiro?.trim() || t('whatsappMessages.passengerNoPhone')})`
    : `${t('whatsappMessages.passenger')}: ${t('whatsappMessages.passengerSelf')}`;

  const valorTexto =
    calculo && calculo.sucesso
      ? fmtMoneyClean(calculo.valorEstimado, lang)
      : calculo?.bloqueadoPernoite
        ? t('whatsappMessages.overnightPrice')
        : t('whatsappMessages.pricePending');

  const kmNum = calculo ? calculo.detalhamento.distanciaConsideradaKm : distanciaKm;
  const kmTexto = fmtKmClean(kmNum, lang);

  const linhasDetalhamento: string[] = [];
  if (calculo && !calculo.bloqueadoPernoite && !calculo.bloqueadoMadrugada && !calculo.bloqueadoTabelaIndisponivel) {
    const d = calculo.detalhamento;
    if (d.kmCobradosTrajeto > 0) {
      linhasDetalhamento.push(
        `- ${t('simulator.breakdown.routeLine', {
          km: fmtKmClean(d.kmCobradosTrajeto, lang),
          unit: fmtMoneyClean(d.valorKmUnitario, lang),
        })}: ${fmtMoneyClean(d.valorTrajetoKm, lang)}`
      );
    }
    if (d.valorPrimeiraHora > 0) {
      linhasDetalhamento.push(
        `- ${t(d.regraKey === 'passeio' || d.regraKey === 'viagem' ? 'simulator.breakdown.workTimePV' : 'simulator.breakdown.workTime', { tempo: `${Math.round(d.horasTotais * 60)} min` })}: ${fmtMoneyClean(d.valorPrimeiraHora, lang)}`
      );
    }
    if (d.blocosAdicionais30Min > 0) {
      linhasDetalhamento.push(
        `- ${t('simulator.breakdown.extraTime', { count: d.blocosAdicionais30Min })}: ${fmtMoneyClean(d.valorTempoAdicional, lang)}`
      );
    }
    linhasDetalhamento.push(
      `- ${t('simulator.breakdown.displacement', {
        km: fmtKmClean(d.deslocamentoBaseKm, lang),
      })}: ${fmtMoneyClean(d.valorDeslocamento, lang)}`
    );
    linhasDetalhamento.push(
      `- ${t('simulator.breakdown.nightSurcharge')}: ${fmtMoneyClean(d.valorAdicionalNoturno, lang)}`
    );
  }

  return [
    t('whatsappMessages.greeting'),
    `${t('whatsappMessages.service')}: ${serviceName}`,
    `${t('whatsappMessages.dateTime')}: ${dataHoraTexto} | ${t('whatsappMessages.returnTime')}: ${retornoTexto}`,
    `${t('whatsappMessages.origin')}: ${origem}`,
    `${t('whatsappMessages.destination')}: ${destino}`,
    `${t('whatsappMessages.distance')}: ${kmTexto}`,
    `${t('whatsappMessages.estimatedValue')}: ${valorTexto}`,
    ...linhasDetalhamento,
    alertasTexto,
    `${t('whatsappMessages.client')}: ${nomeCliente} | ${t('whatsappMessages.phone')}: ${telefoneCliente}`,
    passageiroTexto,
    `${t('whatsappMessages.notes')}: ${observacoes?.trim() || t('whatsappMessages.notesNone')}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function montarMensagemFallbackSemCalculo(params: {
  servicoNome: string;
  origem: string;
  destino: string;
  dataSaida: string;
  horaSaida: string;
  horaRetorno?: string;
  lang: 'pt-BR' | 'en';
}): string {
  const t = i18n.getFixedT(params.lang);
  const dataHoraTexto = formatarDataHoraPorIdioma(params.dataSaida, params.horaSaida, params.lang);
  const retornoTexto = params.horaRetorno
    ? ` | ${t('whatsappMessages.returnTime')}: ${formatarHoraPorIdioma(params.horaRetorno, params.lang)}`
    : '';

  return [
    t('whatsappMessages.fallbackGreeting'),
    `${t('whatsappMessages.service')}: ${params.servicoNome}`,
    `${t('whatsappMessages.dateTime')}: ${dataHoraTexto}${retornoTexto}`,
    `${t('whatsappMessages.origin')}: ${params.origem || t('whatsappMessages.toBeInformed')}`,
    `${t('whatsappMessages.destination')}: ${params.destino || t('whatsappMessages.toBeInformed')}`,
  ].join('\n');
}

export async function registrarEEnviarAgendamento(payload: AgendamentoPayload): Promise<{
  whatsappUrl: string;
  mensagemTexto: string;
}> {
  const mensagemTexto = montarMensagemWhatsApp(payload);
  const whatsappUrl = buildWhatsAppLink(mensagemTexto);

  return { whatsappUrl, mensagemTexto };
}

/* ===================== Agendamento direto na Google Agenda (Apps Script) ===================== */

const AGENDA_URL = (import.meta.env.VITE_AGENDA_URL as string | undefined) || '';
const AGENDA_TOKEN = (import.meta.env.VITE_AGENDA_TOKEN as string | undefined) || '';

export function isAgendaConfigurada(): boolean {
  return Boolean(AGENDA_URL && AGENDA_TOKEN);
}

export interface DadosAgenda {
  payload: AgendamentoPayload;
  origemLatLng?: { lat: number; lng: number };
  destinoLatLng?: { lat: number; lng: number };
  origemComplemento: string;
  emailCliente: string;
  consentimento: boolean;
  honeypot: string;
  duracaoTrajetoMin?: number;
  deslocamentoKm?: number;
  googleIdToken: string;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Data/hora local de Vila Velha (UTC-03:00, sem horário de verão) em ISO. */
function isoBrasil(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}:00-03:00`;
}

export function calcularJanelaEvento(
  p: AgendamentoPayload,
  duracaoTrajetoMin?: number
): { inicio: Date; fim: Date } {
  const [y, m, d] = p.dataSaida.split('-').map(Number);
  const [hh, mm] = p.horaSaida.split(':').map(Number);
  const inicio = new Date(y, m - 1, d, hh, mm, 0, 0);
  let fim: Date;

  if (!p.servico.temRetorno) {
    const dur = Math.max(15, Math.ceil((duracaoTrajetoMin || 30) / 15) * 15);
    fim = new Date(inicio.getTime() + dur * 60000);
  } else if (p.horaRetorno) {
    const [rh, rm] = p.horaRetorno.split(':').map(Number);
    fim = new Date(y, m - 1, d, rh, rm, 0, 0);
    if (fim <= inicio) fim = new Date(fim.getTime() + 24 * 3600000);
    if (fim.getTime() - inicio.getTime() > 23 * 3600000) fim = new Date(inicio.getTime() + 23 * 3600000);
  } else {
    fim = new Date(inicio.getTime() + 60 * 60000);
  }
  return { inicio, fim };
}

export function linkGoogleAgendaCliente(params: {
  titulo: string;
  inicio: Date;
  fim: Date;
  local: string;
  detalhes: string;
}): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: params.titulo,
    dates: `${fmt(params.inicio)}/${fmt(params.fim)}`,
    location: params.local,
    details: params.detalhes,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export async function enviarAgendamentoAgenda(
  dados: DadosAgenda
): Promise<{ ok: true; inicio: Date; fim: Date } | { ok: false; erro: string }> {
  if (!isAgendaConfigurada()) return { ok: false, erro: 'nao_configurado' };

  const p = dados.payload;
  const tPt = i18n.getFixedT('pt-BR');
  const { inicio, fim } = calcularJanelaEvento(p, dados.duracaoTrajetoMin);
  const calc = p.calculo;
  const ll = (v?: { lat: number; lng: number }) => (v ? `${v.lat},${v.lng}` : '');
  const rotaLink =
    dados.origemLatLng && dados.destinoLatLng
      ? `https://www.google.com/maps/dir/?api=1&origin=${ll(dados.origemLatLng)}&destination=${ll(
          dados.destinoLatLng
        )}`
      : '';

  const corpo = {
    token: AGENDA_TOKEN,
    site: dados.honeypot,
    servico: p.servico.id,
    servicoNome: tPt(`services.items.${p.servico.id}.nomeCurto`),
    inicio: isoBrasil(inicio),
    fim: isoBrasil(fim),
    origem: p.origem,
    origemComplemento: dados.origemComplemento,
    origemLatLng: ll(dados.origemLatLng),
    destino: p.destino,
    destinoComplemento: '',
    destinoLatLng: ll(dados.destinoLatLng),
    rotaLink,
    distanciaKm: calc ? Number(calc.detalhamento.distanciaConsideradaKm.toFixed(1)) : p.distanciaKm,
    kmDeslocamento: dados.deslocamentoKm ? Number(dados.deslocamentoKm.toFixed(1)) : 0,
    faixa: calc ? tPt(`simulator.bands.${calc.detalhamento.faixaKey}`) : '',
    valorEstimado: calc && calc.sucesso && calc.valorEstimado > 0 ? calc.valorEstimado : '',
    detalhamento: montarMensagemWhatsApp({ ...p, lang: 'pt-BR' }),
    alertas: calc ? calc.alertas.map((a) => tPt(`simulator.alerts.${a.tipo}`)) : [],
    nome: p.nomeCliente.trim(),
    telefone: p.telefoneCliente.trim(),
    email: dados.emailCliente.trim(),
    passageiroNome: p.agendandoParaOutraPessoa ? p.nomePassageiro?.trim() || '' : '',
    passageiroTelefone: p.agendandoParaOutraPessoa ? p.telefonePassageiro?.trim() || '' : '',
    observacoes: p.observacoes?.trim() || '',
    consentimento: dados.consentimento,
    googleIdToken: dados.googleIdToken,
  };

  try {
    const res = await fetch(AGENDA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(corpo),
      redirect: 'follow',
      credentials: 'omit', // evita erro com várias contas Google logadas
    });
    const json = (await res.json()) as { ok: boolean; erro?: string };
    if (json.ok) return { ok: true, inicio, fim };
    return { ok: false, erro: json.erro || 'generico' };
  } catch {
    return { ok: false, erro: 'generico' };
  }
}
