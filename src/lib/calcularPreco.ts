import { FERIADOS } from '../config/feriados';
import { PRECOS } from '../config/precos';

export type ServiceId =
  | 'transporte_agendado'
  | 'compromisso'
  | 'melhor_idade'
  | 'corporativo'
  | 'passeios_viagens';

export type DinamicaCode = 'D1' | 'D2' | 'D3' | 'D4';
export type HdCode = 'HD1' | 'HD2' | 'HD3' | 'HD4';

export interface ServiceDefinition {
  id: ServiceId;
  temRetorno: boolean;
  idaEVolta: boolean;
}

export const SERVICOS: ServiceDefinition[] = [
  { id: 'transporte_agendado', temRetorno: false, idaEVolta: false },
  { id: 'compromisso', temRetorno: true, idaEVolta: true },
  { id: 'melhor_idade', temRetorno: true, idaEVolta: true },
  { id: 'corporativo', temRetorno: true, idaEVolta: true },
  { id: 'passeios_viagens', temRetorno: true, idaEVolta: true },
];

export interface CalculoInput {
  servicoId: ServiceId;
  distanciaTrechoKm: number;
  distanciaIdaVoltaKm?: number;
  deslocamentoKm?: number;
  dataSaida: string;
  horaSaida: string;
  horaRetorno?: string;
  retornoOutroDia?: boolean;
  duracaoDeslocamentoMin?: number;
  /** Tempo (Maps) da base do Gil até o embarque */
  duracaoBaseMin?: number;
  aplicarMargemPasseio?: boolean;
  agora?: Date;
}

export type AlertaTipo =
  | 'antecedencia'
  | 'madrugada'
  | 'tabela_indisponivel'
  | 'pernoite'
  | 'mudanca_faixa'
  | 'viagem_longa'
  | 'noturno';

export interface AlertaSimulacao {
  tipo: AlertaTipo;
  bloqueante: boolean;
}

export type RegraKey =
  | 'pernoite'
  | 'madrugada'
  | 'tabela_indisponivel'
  | 'transporte_agendado'
  | 'passeio'
  | 'viagem'
  | 'compromisso';

export type FaixaKey =
  | 'dia_util_baixa'
  | 'dia_util_alta'
  | 'especial_baixa'
  | 'especial_alta'
  | 'dia_util_madrugada'
  | 'especial_madrugada';

export interface DetalhamentoCalculo {
  regraKey: RegraKey;
  distanciaBaseKm: number;
  distanciaConsideradaKm: number;
  margemSegurancaKm: number;
  kmCobradosTrajeto: number;
  valorKmUnitario: number;
  valorTrajetoKm: number;
  horasTotais: number;
  valorPrimeiraHora: number;
  blocosAdicionais30Min: number;
  valorTempoAdicional: number;
  valorAcrescimoTempoTransporte: number;
  deslocamentoBaseKm: number;
  deslocamentoExcedenteKm: number;
  valorDeslocamento: number;
  percentualNoturnoAplicado: number;
  valorAdicionalNoturno: number;
  minimoAplicado: boolean;
  dinamicaPrincipal: DinamicaCode;
  faixaKey: FaixaKey;
  temNoturno: boolean;
  feriadoNome?: string;
}

export interface CalculoResultado {
  sucesso: boolean;
  valorEstimado: number;
  valorFormatado: string;
  bloqueadoAntecedencia: boolean;
  bloqueadoMadrugada: boolean;
  bloqueadoTabelaIndisponivel: boolean;
  bloqueadoPernoite: boolean;
  cruzouFaixas: boolean;
  alertas: AlertaSimulacao[];
  detalhamento: DetalhamentoCalculo;
}

export function timeStringToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function parseLocalDateTime(dateStr: string, timeStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
}

export function isFeriado(dateStr: string): { isFeriado: boolean; nome?: string } {
  const found = FERIADOS.find((f) => f.date === dateStr);
  return found ? { isFeriado: true, nome: found.name } : { isFeriado: false };
}

export function isFimDeSemanaOuFeriado(dateStr: string): {
  especial: boolean;
  feriadoNome?: string;
} {
  const [y, m, d] = dateStr.split('-').map(Number);
  const localDate = new Date(y, (m || 1) - 1, d || 1);
  const day = localDate.getDay();
  const feriado = isFeriado(dateStr);
  if (PRECOS.diasDeGreve.includes(dateStr)) {
    return { especial: true, feriadoNome: 'Greve' };
  }

  if (feriado.isFeriado) {
    return { especial: true, feriadoNome: feriado.nome };
  }
  if (day === 0 || day === 6) {
    return { especial: true };
  }
  return { especial: false };
}

export type BandKind = 'sem_atendimento' | 'madrugada' | 'baixa' | 'alta' | 'alta_noturna';

function dentroDe(normalized: number, faixas: readonly (readonly [string, string])[]): boolean {
  return faixas.some(([ini, fim]) => {
    const start = timeStringToMinutes(ini);
    const end = timeStringToMinutes(fim);
    return normalized >= start && normalized <= end;
  });
}

export function getBandAtMinute(minuteOfDay: number): BandKind {
  const normalized = ((minuteOfDay % 1440) + 1440) % 1440;
  if (dentroDe(normalized, PRECOS.faixas.semAtendimentoSimulador)) return 'sem_atendimento';
  if (dentroDe(normalized, PRECOS.faixas.madrugada)) return 'madrugada';
  const nightStart = timeStringToMinutes(PRECOS.faixas.noturno.inicio);
  const nightEnd = timeStringToMinutes(PRECOS.faixas.noturno.fim);
  if (normalized >= nightStart && normalized <= nightEnd) return 'alta_noturna';
  if (dentroDe(normalized, PRECOS.faixas.baixa)) return 'baixa';
  return 'alta';
}

export function isAltaDemandaMinuto(minuteOfDay: number): boolean {
  const band = getBandAtMinute(minuteOfDay);
  return band === 'alta' || band === 'alta_noturna';
}

export function isNoturnoMinuto(minuteOfDay: number): boolean {
  return getBandAtMinute(minuteOfDay) === 'alta_noturna';
}

export function getDinamicaMomento(
  dateStr: string,
  minuteOfDay: number
): {
  dinamica: DinamicaCode;
  hd: HdCode;
  band: BandKind;
  isAltaDemanda: boolean;
  isNoturno: boolean;
  isSemAtendimento: boolean;
  isEspecial: boolean;
  feriadoNome?: string;
} {
  const { especial, feriadoNome } = isFimDeSemanaOuFeriado(dateStr);
  const band = getBandAtMinute(minuteOfDay);
  const alta = band === 'alta' || band === 'alta_noturna';
  const dinamica: DinamicaCode = especial ? (alta ? 'D4' : 'D3') : alta ? 'D2' : 'D1';
  const hd: HdCode = especial ? (alta ? 'HD4' : 'HD3') : alta ? 'HD2' : 'HD1';
  return {
    dinamica,
    hd,
    band,
    isAltaDemanda: alta,
    isNoturno: band === 'alta_noturna',
    isSemAtendimento: band === 'sem_atendimento',
    isEspecial: especial,
    feriadoNome,
  };
}

function resolverFaixaKey(params: {
  isEspecial: boolean;
  isAltaDemanda: boolean;
  isMadrugada: boolean;
}): FaixaKey {
  if (params.isMadrugada) return params.isEspecial ? 'especial_madrugada' : 'dia_util_madrugada';
  if (params.isEspecial) {
    return params.isAltaDemanda ? 'especial_alta' : 'especial_baixa';
  }
  return params.isAltaDemanda ? 'dia_util_alta' : 'dia_util_baixa';
}

export function arredondarValorFinalParaCima(valor: number): number {
  const passo = PRECOS.arredondamentoValorFinalPara;
  if (valor <= 0) return 0;
  return Math.ceil((valor - 1e-9) / passo) * passo;
}

export function formatarMoeda(valor: number, lang: 'pt-BR' | 'en' = 'pt-BR'): string {
  if (lang === 'en') {
    const formatted = valor.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `R$ ${formatted} (BRL)`;
  }
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatarDataHoraPorIdioma(
  dateStr: string,
  timeStr: string,
  lang: 'pt-BR' | 'en'
): string {
  if (!dateStr || !timeStr) return `${dateStr} ${timeStr}`.trim();
  const dateObj = parseLocalDateTime(dateStr, timeStr);
  if (Number.isNaN(dateObj.getTime())) return `${dateStr} ${timeStr}`;

  if (lang === 'en') {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(dateObj);
  }

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(dateObj)
    .replace(',', '');
}

export function formatarHoraPorIdioma(timeStr: string, lang: 'pt-BR' | 'en'): string {
  if (!timeStr) return '';
  const [hh, mm] = timeStr.split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return timeStr;
  const d = new Date(2026, 0, 1, hh, mm, 0);
  if (lang === 'en') {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  }
  return timeStr;
}

export function isEnderecoBaseConfigurado(): boolean {
  const base = PRECOS.deslocamento.enderecoBase.trim().toUpperCase();
  return Boolean(base) && !base.startsWith('A DEFINIR');
}

export function calcularPreco(input: CalculoInput): CalculoResultado {
  const agora = input.agora ?? new Date();
  const saidaDate = parseLocalDateTime(input.dataSaida, input.horaSaida);
  const horasAntecedencia = (saidaDate.getTime() - agora.getTime()) / (1000 * 60 * 60);

  const startMin = timeStringToMinutes(input.horaSaida);
  const infoInicio = getDinamicaMomento(input.dataSaida, startMin);

  const tipoDia: 'util' | 'especial' = infoInicio.isEspecial ? 'especial' : 'util';
  const faixa: 'baixa' | 'alta' | 'madrugada' =
    infoInicio.band === 'madrugada' ? 'madrugada' : infoInicio.isAltaDemanda ? 'alta' : 'baixa';
  const noturno = infoInicio.isNoturno;

  // Valores base da dinâmica (o acréscimo noturno é somado à parte)
  const kmBase = PRECOS.km[tipoDia][faixa];
  const horaBase = PRECOS.hora[tipoDia];
  const pctNoturno = noturno ? PRECOS.noturno.acrescimo[tipoDia] : 0;

  const alertas: AlertaSimulacao[] = [];
  let bloqueadoAntecedencia = false;
  let bloqueadoMadrugada = false;
  let bloqueadoPernoite = false;

  if (horasAntecedencia < PRECOS.antecedenciaMinimaHoras) {
    bloqueadoAntecedencia = true;
    alertas.push({ tipo: 'antecedencia', bloqueante: true });
  }
  if (infoInicio.isSemAtendimento) {
    bloqueadoMadrugada = true;
    alertas.push({ tipo: 'madrugada', bloqueante: true });
  }
  if (input.retornoOutroDia) {
    bloqueadoPernoite = true;
    alertas.push({ tipo: 'pernoite', bloqueante: true });
  }

  const faixaKey = resolverFaixaKey({
    isEspecial: infoInicio.isEspecial,
    isAltaDemanda: infoInicio.isAltaDemanda,
    isMadrugada: infoInicio.band === 'madrugada',
  });

  const deslocamentoBaseKm = Math.max(0, input.deslocamentoKm ?? 0);
  const deslocamentoExcedenteKm = Math.max(
    0,
    Number((deslocamentoBaseKm - PRECOS.deslocamento.franquiaKm).toFixed(2))
  );

  const detalhamentoVazio = (regraKey: RegraKey): DetalhamentoCalculo => ({
    regraKey,
    distanciaBaseKm: input.distanciaTrechoKm,
    distanciaConsideradaKm: input.distanciaIdaVoltaKm ?? input.distanciaTrechoKm,
    margemSegurancaKm: 0,
    kmCobradosTrajeto: 0,
    valorKmUnitario: kmBase,
    valorTrajetoKm: 0,
    horasTotais: 0,
    valorPrimeiraHora: 0,
    blocosAdicionais30Min: 0,
    valorTempoAdicional: 0,
    valorAcrescimoTempoTransporte: 0,
    deslocamentoBaseKm,
    deslocamentoExcedenteKm,
    valorDeslocamento: 0,
    percentualNoturnoAplicado: 0,
    valorAdicionalNoturno: 0,
    minimoAplicado: false,
    dinamicaPrincipal: infoInicio.dinamica,
    faixaKey,
    temNoturno: noturno,
    feriadoNome: infoInicio.feriadoNome,
  });

  const resultado = (
    valorEstimado: number,
    detalhamento: DetalhamentoCalculo,
    cruzouFaixas: boolean,
    sucesso: boolean
  ): CalculoResultado => ({
    sucesso,
    valorEstimado,
    valorFormatado: formatarMoeda(valorEstimado),
    bloqueadoAntecedencia,
    bloqueadoMadrugada,
    bloqueadoTabelaIndisponivel: false,
    bloqueadoPernoite,
    cruzouFaixas,
    alertas,
    detalhamento,
  });

  if (bloqueadoPernoite) return resultado(0, detalhamentoVazio('pernoite'), false, false);
  if (bloqueadoMadrugada) return resultado(0, detalhamentoVazio('madrugada'), false, false);

  // Duração do serviço (para alerta de mudança de faixa e regras de tempo)
  let duracaoMin: number;
  if (input.servicoId === 'transporte_agendado') {
    const km = Math.max(0, input.distanciaTrechoKm);
    duracaoMin = Math.max(1, Math.round(input.duracaoDeslocamentoMin ?? Math.max(10, km * 2)));
  } else {
    const endMinRaw = input.horaRetorno ? timeStringToMinutes(input.horaRetorno) : startMin + 60;
    duracaoMin =
      endMinRaw > startMin ? endMinRaw - startMin : Math.max(60, 1440 - startMin + endMinRaw);
  }

  const bandasPresentes = new Set<BandKind>();
  for (let i = 0; i < duracaoMin; i++) {
    bandasPresentes.add(getBandAtMinute(startMin + i));
  }
  const cruzouFaixas = bandasPresentes.size > 1;
  if (cruzouFaixas) alertas.push({ tipo: 'mudanca_faixa', bloqueante: false });
  if (noturno) alertas.push({ tipo: 'noturno', bloqueante: false });

  const sucesso = !bloqueadoAntecedencia;
  const valorDeslocamento = Number((deslocamentoExcedenteKm * kmBase).toFixed(2));
  const pctNoturnoExibicao = Math.round(pctNoturno * 100);

  // Tempo trabalhado em quartos de hora (arredonda para o quarto mais próximo)
  const fr = PRECOS.fracaoMinutos;
  const minutosCobrados = Math.round(duracaoMin / fr) * fr;
  const horasTotais = Number((minutosCobrados / 60).toFixed(2));

  // 1) TRANSPORTE AGENDADO: km do trajeto + hora trabalhada + deslocamento, com valor mínimo
  if (input.servicoId === 'transporte_agendado') {
    const km = Math.max(0, input.distanciaTrechoKm);
    const valorTrajetoKm = Number((km * kmBase).toFixed(2));
    const valorTempo = Number(((minutosCobrados / 60) * horaBase).toFixed(2));
    const valorAdicionalNoturno = Number(
      ((valorTrajetoKm + valorTempo + valorDeslocamento) * pctNoturno).toFixed(2)
    );
    const subtotal = valorTrajetoKm + valorTempo + valorDeslocamento + valorAdicionalNoturno;
    const minimo =
      faixa === 'madrugada'
        ? PRECOS.minimo.madrugada
        : Number(
            ((infoInicio.isEspecial ? PRECOS.minimo.especial : PRECOS.minimo.util) * (1 + pctNoturno)).toFixed(2)
          );
    const minimoAplicado = subtotal < minimo;
    const valorEstimado = arredondarValorFinalParaCima(Math.max(minimo, subtotal));

    return resultado(
      valorEstimado,
      {
        ...detalhamentoVazio('transporte_agendado'),
        distanciaBaseKm: km,
        distanciaConsideradaKm: km,
        kmCobradosTrajeto: km,
        valorKmUnitario: kmBase,
        valorTrajetoKm,
        horasTotais,
        valorPrimeiraHora: valorTempo,
        valorDeslocamento,
        percentualNoturnoAplicado: pctNoturnoExibicao,
        valorAdicionalNoturno,
        minimoAplicado,
      },
      cruzouFaixas,
      sucesso
    );
  }

  // 5) PASSEIOS E VIAGENS: km da tabela + 40% da hora por hora trabalhada; acréscimo fora das 06h às 18h
  if (input.servicoId === 'passeios_viagens') {
    const pv = PRECOS.passeiosViagens;
    const kmIdaVoltaBase = Math.max(0, input.distanciaIdaVoltaKm ?? input.distanciaTrechoKm * 2);
    const aplicarMargem = input.aplicarMargemPasseio !== false;
    const kmComMargem = aplicarMargem
      ? Number((kmIdaVoltaBase * (1 + PRECOS.arredondamentoDistanciaPasseioViagem)).toFixed(1))
      : kmIdaVoltaBase;
    const margemKm = Number(Math.max(0, kmComMargem - kmIdaVoltaBase).toFixed(1));
    const isPasseio = kmComMargem <= PRECOS.passeio.limiteKm;

    if (!isPasseio && duracaoMin / 60 > PRECOS.viagem.alertaAcimaDeHoras) {
      alertas.push({ tipo: 'viagem_longa', bloqueante: false });
    }

    const valorTempo = Number(((minutosCobrados / 60) * horaBase * pv.percentualDaHora).toFixed(2));
    const valorTrajetoKm = Number((kmComMargem * kmBase).toFixed(2));
    // Deslocamento em Passeios e Viagens: km + 40% da hora pelo tempo do deslocamento cobrado (após a carência)
    const minDeslocCobrado =
      deslocamentoBaseKm > 0 && deslocamentoExcedenteKm > 0
        ? Math.round(((input.duracaoBaseMin ?? 0) * (deslocamentoExcedenteKm / deslocamentoBaseKm)) / fr) * fr
        : 0;
    const valorDeslocamentoPV = Number(
      (valorDeslocamento + (minDeslocCobrado / 60) * horaBase * pv.percentualDaHora).toFixed(2)
    );
    const subtotal = valorTempo + valorTrajetoKm + valorDeslocamentoPV;

    const inicioHorario = timeStringToMinutes(pv.horario.inicio);
    const fimHorario = timeStringToMinutes(pv.horario.fim);
    const foraDoHorario = startMin < inicioHorario || startMin + duracaoMin > fimHorario;
    const pctFora = foraDoHorario ? pv.acrescimoForaHorario[tipoDia] : 0;
    const valorAcrescimoFora = Number((subtotal * pctFora).toFixed(2));
    const valorEstimado = arredondarValorFinalParaCima(subtotal + valorAcrescimoFora);

    // Passeios e Viagens usam o acréscimo fora do horário (06h às 18h) no lugar do noturno das 20h
    const alertasPV = alertas.filter((al) => al.tipo !== 'noturno');
    alertas.length = 0;
    alertas.push(...alertasPV);

    return resultado(
      valorEstimado,
      {
        ...detalhamentoVazio(isPasseio ? 'passeio' : 'viagem'),
        distanciaBaseKm: kmIdaVoltaBase,
        distanciaConsideradaKm: kmComMargem,
        margemSegurancaKm: margemKm,
        kmCobradosTrajeto: kmComMargem,
        valorKmUnitario: kmBase,
        valorTrajetoKm,
        horasTotais,
        valorPrimeiraHora: valorTempo,
        valorDeslocamento: valorDeslocamentoPV,
        percentualNoturnoAplicado: Math.round(pctFora * 100),
        valorAdicionalNoturno: valorAcrescimoFora,
        temNoturno: false,
      },
      cruzouFaixas,
      sucesso
    );
  }

  // 2, 3 e 4) COMPROMISSO, MELHOR IDADE, CORPORATIVO: km percorrido + hora trabalhada + deslocamento
  const kmIdaVolta = Math.max(0, input.distanciaIdaVoltaKm ?? input.distanciaTrechoKm * 2);
  const valorTrajetoKm = Number((kmIdaVolta * kmBase).toFixed(2));
  const valorTempo = Number(((minutosCobrados / 60) * horaBase).toFixed(2));
  const valorAdicionalNoturno = Number(
    ((valorTrajetoKm + valorTempo + valorDeslocamento) * pctNoturno).toFixed(2)
  );
  const valorEstimado = arredondarValorFinalParaCima(
    valorTempo + valorTrajetoKm + valorDeslocamento + valorAdicionalNoturno
  );

  return resultado(
    valorEstimado,
    {
      ...detalhamentoVazio('compromisso'),
      distanciaBaseKm: input.distanciaTrechoKm,
      distanciaConsideradaKm: kmIdaVolta,
      kmCobradosTrajeto: kmIdaVolta,
      valorKmUnitario: kmBase,
      valorTrajetoKm,
      horasTotais,
      valorPrimeiraHora: valorTempo,
      valorDeslocamento,
      percentualNoturnoAplicado: pctNoturnoExibicao,
      valorAdicionalNoturno,
    },
    cruzouFaixas,
    sucesso
  );
}
