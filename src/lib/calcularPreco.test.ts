import assert from 'node:assert/strict';
import { calcularPreco, getBandAtMinute, timeStringToMinutes } from './calcularPreco';

// Referência fixa: segunda-feira 23/11/2026 às 08:00 (semana sem feriados)
const AGORA_REF = new Date(2026, 10, 23, 8, 0, 0);
const band = (h: string) => getBandAtMinute(timeStringToMinutes(h));

// Faixas
assert.equal(band('04:59'), 'sem_atendimento');
assert.equal(band('05:00'), 'alta');
assert.equal(band('09:30'), 'alta');
assert.equal(band('09:31'), 'baixa');
assert.equal(band('11:30'), 'alta');
assert.equal(band('14:50'), 'alta');
assert.equal(band('14:51'), 'baixa');
assert.equal(band('17:00'), 'alta');
assert.equal(band('20:00'), 'alta_noturna');

// 1. Transporte, terça 10:00 (útil, baixa, R$ 2,00/km), trajeto 8 km, base a 4 km, 20 min: 16 + 5 = R$ 21,00
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 8, deslocamentoKm: 4, duracaoDeslocamentoMin: 20, dataSaida: '2026-11-24', horaSaida: '10:00', agora: AGORA_REF });
  assert.equal(r.sucesso, true);
  assert.equal(r.detalhamento.valorDeslocamento, 5);
  assert.equal(r.valorEstimado, 21);
}
// 2. Transporte, terça 10:00, trajeto 3 km, base a 1 km: 6,00 -> mínimo R$ 15,00
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 3, deslocamentoKm: 1, duracaoDeslocamentoMin: 10, dataSaida: '2026-11-24', horaSaida: '10:00', agora: AGORA_REF });
  assert.equal(r.detalhamento.minimoAplicado, true);
  assert.equal(r.valorEstimado, 15);
}
// 3. Transporte, sábado 18:00 (especial, alta, R$ 5,00/km), trajeto 10 km, base a 2 km: 50 + 2,50 = R$ 52,50
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 10, deslocamentoKm: 2, duracaoDeslocamentoMin: 25, dataSaida: '2026-11-28', horaSaida: '18:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 52.5);
}
// 4. Transporte, quarta 21:00 (noturno: 3,50 x 1,40), trajeto 5 km, base a 1,5 km: R$ 24,50
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 5, deslocamentoKm: 1.5, duracaoDeslocamentoMin: 15, dataSaida: '2026-11-25', horaSaida: '21:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 24.5);
}
// 5. Transporte, terça 08:00 do dia seguinte (útil, alta), 70 km em 75 min, base a 1 km: 245 + 24 = R$ 269,00
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 70, deslocamentoKm: 1, duracaoDeslocamentoMin: 75, dataSaida: '2026-11-24', horaSaida: '08:00', agora: AGORA_REF });
  assert.equal(r.detalhamento.valorAcrescimoTempoTransporte, 24);
  assert.equal(r.valorEstimado, 269);
}
// 6. Compromisso, quarta 09:40 às 11:10 (útil, baixa), 12 km, base a 1 km: 1h30 = 2 horas -> 90,00 + 28,80 = 118,80 -> R$ 119,00
{
  const r = calcularPreco({ servicoId: 'compromisso', distanciaTrechoKm: 6, distanciaIdaVoltaKm: 12, deslocamentoKm: 1, dataSaida: '2026-11-25', horaSaida: '09:40', horaRetorno: '11:10', agora: AGORA_REF });
  assert.equal(r.detalhamento.valorTrajetoKm, 28.8);
  assert.equal(r.valorEstimado, 119);
}
// 7. Compromisso, sábado 12:00 às 14:00 (especial, alta), 10 km: 160 + 70 = R$ 230,00
{
  const r = calcularPreco({ servicoId: 'compromisso', distanciaTrechoKm: 5, distanciaIdaVoltaKm: 10, dataSaida: '2026-11-28', horaSaida: '12:00', horaRetorno: '14:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 230);
}
// 8. Compromisso, quinta 20:30 às 21:30 (noturno útil), 8 km: 138,88 -> R$ 139,00
{
  const r = calcularPreco({ servicoId: 'compromisso', distanciaTrechoKm: 4, distanciaIdaVoltaKm: 8, dataSaida: '2026-11-26', horaSaida: '20:30', horaRetorno: '21:30', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 139);
}
// 9. Pedido para daqui a 3 horas: bloqueado pela antecedência
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 8, dataSaida: '2026-11-23', horaSaida: '11:00', agora: AGORA_REF });
  assert.equal(r.bloqueadoAntecedencia, true);
  assert.equal(r.sucesso, false);
}
// 10. Pedido às 02:00: sem valor (valor a confirmar)
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 8, dataSaida: '2026-11-25', horaSaida: '02:00', agora: AGORA_REF });
  assert.equal(r.bloqueadoMadrugada, true);
  assert.equal(r.valorEstimado, 0);
}
// 11. Passeio, terça 10:00 às 16:00, 80 km (88 km com +10%): 60 + 5 x 60 = 360; km 88 x 3,00 = 264 -> R$ 624,00
{
  const r = calcularPreco({ servicoId: 'passeios_viagens', distanciaTrechoKm: 40, distanciaIdaVoltaKm: 80, dataSaida: '2026-11-24', horaSaida: '10:00', horaRetorno: '16:00', agora: AGORA_REF });
  assert.equal(r.detalhamento.regraKey, 'passeio');
  assert.equal(r.detalhamento.valorAdicionalNoturno, 0);
  assert.equal(r.valorEstimado, 624);
}
// 12. Viagem, sábado 08:00 às 19:00 (fora do horário: +40%), 202 km (222,2 km): 80 + 10 x 80 = 880; km 222,2 x 4 = 888,80; 1768,80 x 1,40 = 2476,32 -> R$ 2.476,50
{
  const r = calcularPreco({ servicoId: 'passeios_viagens', distanciaTrechoKm: 101, distanciaIdaVoltaKm: 202, dataSaida: '2026-11-28', horaSaida: '08:00', horaRetorno: '19:00', agora: AGORA_REF });
  assert.equal(r.detalhamento.regraKey, 'viagem');
  assert.equal(r.valorEstimado, 2476.5);
}
// 13. Viagem, quarta 07:00 às 19:00 (dia útil, fora do horário: +30%), 200 km (220 km): 60 + 11 x 60 = 720; km 660; 1380 x 1,30 = R$ 1.794,00
{
  const r = calcularPreco({ servicoId: 'passeios_viagens', distanciaTrechoKm: 100, distanciaIdaVoltaKm: 200, dataSaida: '2026-11-25', horaSaida: '07:00', horaRetorno: '19:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 1794);
}
// 14. Compromisso, sábado 10:00 às 11:00 (fim de semana, horário tranquilo): hora 60; km 10 x 3,50 x 1,30 = 45,50 -> R$ 105,50
{
  const r = calcularPreco({ servicoId: 'compromisso', distanciaTrechoKm: 5, distanciaIdaVoltaKm: 10, dataSaida: '2026-11-28', horaSaida: '10:00', horaRetorno: '11:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 105.5);
}

console.log('Todos os testes de preço passaram.');
