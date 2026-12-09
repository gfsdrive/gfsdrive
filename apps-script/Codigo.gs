/**
 * GFS Drive Service: recebe os agendamentos do site e grava na Google Agenda
 * da conta gfsdriveservice@gmail.com.
 *
 * Onde colar: script.google.com (logado como gfsdriveservice@gmail.com) > Novo projeto.
 * Implantar como: App da Web | Executar como: Eu | Quem pode acessar: Qualquer pessoa.
 */

const CONFIG = {
  // Troque por um código longo e aleatório. O mesmo código vai no site (AGENDA_TOKEN).
  TOKEN: 'TROQUE-ESTE-CODIGO-POR-UM-CODIGO-LONGO',

  // 'primary' = agenda principal da conta gfsdriveservice@gmail.com
  CALENDAR_ID: 'primary',
  EMAIL_GIL: 'gfsdriveservice@gmail.com',
  FUSO: 'America/Sao_Paulo',
  // ID do cliente OAuth do login com Google (o mesmo do site)
  GOOGLE_CLIENT_ID: '539653124077-cv3k17j393s9e6nhttoep1enn1e6ei86.apps.googleusercontent.com',

  // Folga antes e depois de cada agendamento (deslocamento entre clientes), em minutos
  FOLGA_MIN: 30,
  ANTECEDENCIA_HORAS: 6,

  // Limite de pedidos por telefone em 10 minutos (proteção contra spam)
  LIMITE_PEDIDOS: 3,

  CORES: {
    transporte_agendado: CalendarApp.EventColor.BLUE,
    compromisso: CalendarApp.EventColor.GREEN,
    melhor_idade: CalendarApp.EventColor.MAUVE,
    corporativo: CalendarApp.EventColor.GRAY,
    passeios_viagens: CalendarApp.EventColor.ORANGE,
  },
};

/* ---------- GET: teste e disponibilidade ---------- */
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.token !== CONFIG.TOKEN) return json_({ ok: false, erro: 'nao_autorizado' });

    if (p.action === 'ping') return json_({ ok: true });

    if (p.action === 'disponibilidade') {
      // p.data no formato AAAA-MM-DD
      const inicio = new Date(p.data + 'T00:00:00-03:00');
      const fim = new Date(inicio.getTime() + 24 * 60 * 60 * 1000);
      const ocupado = agenda_()
        .getEvents(inicio, fim)
        .filter(ev => !ev.isAllDayEvent())
        .map(ev => ({
          inicio: new Date(ev.getStartTime().getTime() - CONFIG.FOLGA_MIN * 60000).toISOString(),
          fim: new Date(ev.getEndTime().getTime() + CONFIG.FOLGA_MIN * 60000).toISOString(),
        }));
      // Dia inteiro bloqueado (folga, viagem pessoal) marcado como evento de dia inteiro
      const diaBloqueado = agenda_().getEvents(inicio, fim).some(ev => ev.isAllDayEvent());
      return json_({ ok: true, diaBloqueado, ocupado });
    }

    return json_({ ok: false, erro: 'acao_invalida' });
  } catch (err) {
    return json_({ ok: false, erro: 'erro_interno', detalhe: String(err) });
  }
}

/* ---------- POST: criar agendamento ---------- */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);

    if (d.token !== CONFIG.TOKEN) return json_({ ok: false, erro: 'nao_autorizado' });
    if (d.site) return json_({ ok: true }); // campo isca (honeypot) preenchido = robô

    const obrig = ['servico', 'servicoNome', 'inicio', 'fim', 'origem', 'nome', 'telefone'];
    for (const c of obrig) {
      if (!d[c]) return json_({ ok: false, erro: 'campo_obrigatorio', campo: c });
    }
    if (!d.consentimento) return json_({ ok: false, erro: 'campo_obrigatorio', campo: 'consentimento' });

    // Login com Google obrigatório (segurança do motorista)
    const conta = verificarGoogle_(d.googleIdToken);
    if (!conta) return json_({ ok: false, erro: 'login_google' });

    const inicio = new Date(d.inicio);
    const fim = new Date(d.fim);
    if (isNaN(inicio) || isNaN(fim) || fim <= inicio) return json_({ ok: false, erro: 'campo_obrigatorio', campo: 'horario' });
    if (fim - inicio > 24 * 60 * 60 * 1000) return json_({ ok: false, erro: 'campo_obrigatorio', campo: 'duracao' });
    if (inicio.getTime() - Date.now() < CONFIG.ANTECEDENCIA_HORAS * 3600000) {
      return json_({ ok: false, erro: 'antecedencia' });
    }

    // Limite anti-spam por telefone
    const cache = CacheService.getScriptCache();
    const chave = 'tel_' + String(d.telefone).replace(/\D/g, '');
    const qtd = Number(cache.get(chave) || 0);
    if (qtd >= CONFIG.LIMITE_PEDIDOS) return json_({ ok: false, erro: 'muitas_tentativas' });

    lock.waitLock(20000);

    // Conflito com outro agendamento (considerando a folga)
    const janelaIni = new Date(inicio.getTime() - CONFIG.FOLGA_MIN * 60000);
    const janelaFim = new Date(fim.getTime() + CONFIG.FOLGA_MIN * 60000);
    const conflitos = agenda_().getEvents(janelaIni, janelaFim);
    if (conflitos.length > 0) return json_({ ok: false, erro: 'horario_ocupado' });

    const valorTxt = d.valorEstimado ? 'R$ ' + Number(d.valorEstimado).toFixed(2).replace('.', ',') : 'A CONFIRMAR';
    const titulo = '[A CONFIRMAR] ' + d.servicoNome + ' | ' + d.nome + ' | ' + valorTxt;

    const linhas = [
      'SERVIÇO: ' + d.servicoNome,
      'VALOR ESTIMADO: ' + valorTxt,
      d.alertas && d.alertas.length ? 'ALERTAS: ' + d.alertas.join(' / ') : '',
      '',
      'CLIENTE: ' + d.nome,
      'CONTA GOOGLE VERIFICADA: ' + conta.email + (conta.nome ? ' (' + conta.nome + ')' : ''),
      conta.foto ? 'FOTO DO CLIENTE: ' + conta.foto : '',
      'TELEFONE: ' + d.telefone + '  (WhatsApp: https://wa.me/55' + String(d.telefone).replace(/\D/g, '').replace(/^55/, '') + ')',
      d.email ? 'E-MAIL: ' + d.email : '',
      d.passageiroNome ? 'PASSAGEIRO: ' + d.passageiroNome + ' ' + (d.passageiroTelefone || '') : '',
      '',
      'EMBARQUE: ' + d.origem,
      d.origemComplemento ? 'COMPLEMENTO/REFERÊNCIA: ' + d.origemComplemento : '',
      d.origemLatLng ? 'MAPA EMBARQUE: https://www.google.com/maps/search/?api=1&query=' + d.origemLatLng : '',
      d.destino ? 'DESTINO: ' + d.destino : '',
      d.destinoComplemento ? 'COMPLEMENTO DESTINO: ' + d.destinoComplemento : '',
      d.destinoLatLng ? 'MAPA DESTINO: https://www.google.com/maps/search/?api=1&query=' + d.destinoLatLng : '',
      d.rotaLink ? 'ROTA: ' + d.rotaLink : '',
      '',
      d.distanciaKm ? 'DISTÂNCIA DO TRAJETO: ' + d.distanciaKm + ' km' : '',
      d.kmDeslocamento ? 'DESLOCAMENTO ATÉ O EMBARQUE: ' + d.kmDeslocamento + ' km' : '',
      d.faixa ? 'FAIXA DE PREÇO: ' + d.faixa : '',
      d.detalhamento ? '\nDETALHAMENTO:\n' + d.detalhamento : '',
      d.observacoes ? '\nOBSERVAÇÕES DO CLIENTE:\n' + d.observacoes : '',
      '',
      'Pedido feito pelo site em ' + Utilities.formatDate(new Date(), CONFIG.FUSO, 'dd/MM/yyyy HH:mm'),
      'Ao confirmar com o cliente, apague "[A CONFIRMAR]" do título.',
    ].filter(l => l !== '');

    const opcoes = { description: linhas.join('\n'), location: d.origem };
    if (d.email) { opcoes.guests = d.email; opcoes.sendInvites = true; }

    const evento = agenda_().createEvent(titulo, inicio, fim, opcoes);
    if (CONFIG.CORES[d.servico]) evento.setColor(CONFIG.CORES[d.servico]);
    evento.addPopupReminder(120);
    evento.addPopupReminder(30);

    cache.put(chave, String(qtd + 1), 600);

    // Aviso por e-mail para o Gil, com link pronto para confirmar no WhatsApp do cliente
    let tel = String(d.telefone).replace(/\D/g, '');
    if (tel.length <= 11) tel = '55' + tel;
    const quando = Utilities.formatDate(inicio, CONFIG.FUSO, 'dd/MM/yyyy') + ' às ' +
      Utilities.formatDate(inicio, CONFIG.FUSO, 'HH:mm');
    const msgCliente = 'Olá, ' + d.nome + '! Aqui é o Gil, da GFS Drive Service. ' +
      'Confirmo o seu agendamento de ' + d.servicoNome + ' no dia ' + quando +
      ', embarque em ' + d.origem + '. Valor estimado: ' + valorTxt + '. Qualquer dúvida, é só chamar por aqui.';
    const linkWhats = 'https://wa.me/' + tel + '?text=' + encodeURIComponent(msgCliente);
    MailApp.sendEmail({
      to: CONFIG.EMAIL_GIL,
      subject: 'Novo agendamento: ' + d.servicoNome + ' | ' +
        Utilities.formatDate(inicio, CONFIG.FUSO, 'dd/MM HH:mm') + ' | ' + d.nome,
      body: 'DATA: ' + quando + '\n\nCONFIRMAR COM O CLIENTE NO WHATSAPP:\n' + linkWhats +
        '\n\n' + linhas.join('\n'),
      htmlBody: (conta.foto ? '<p><img src="' + conta.foto + '" width="96" height="96" style="border-radius:48px" alt="Foto do cliente"></p>' : '') +
        '<p style="font-size:18px"><b>' + quando + '</b> | ' + d.servicoNome + ' | ' + d.nome + '</p>' +
        '<p><a href="' + linkWhats + '" style="display:inline-block;padding:14px 22px;background:#25D366;color:#fff;' +
        'font-size:18px;font-weight:bold;border-radius:8px;text-decoration:none">Confirmar com o cliente no WhatsApp</a></p>' +
        '<pre style="font-family:Arial,sans-serif;font-size:15px;white-space:pre-wrap">' +
        linhas.join('\n').replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</pre>',
    });

    return json_({ ok: true, id: evento.getId() });
  } catch (err) {
    return json_({ ok: false, erro: 'erro_interno', detalhe: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* ---------- utilitários ---------- */
function verificarGoogle_(token) {
  if (!token) return null;
  try {
    const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), {
      muteHttpExceptions: true,
    });
    if (r.getResponseCode() !== 200) return null;
    const p = JSON.parse(r.getContentText());
    const okEmissor = p.iss === 'accounts.google.com' || p.iss === 'https://accounts.google.com';
    if (p.aud !== CONFIG.GOOGLE_CLIENT_ID || !okEmissor) return null;
    if (String(p.email_verified) !== 'true') return null;
    if (Number(p.exp) * 1000 < Date.now()) return null;
    return { email: p.email, nome: p.name || '', foto: p.picture || '' };
  } catch (err) {
    return null;
  }
}

function agenda_() {
  return CONFIG.CALENDAR_ID === 'primary'
    ? CalendarApp.getDefaultCalendar()
    : CalendarApp.getCalendarById(CONFIG.CALENDAR_ID);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Rode esta função uma vez pelo editor para autorizar o acesso à Agenda e ao Gmail. */
function autorizar() {
  agenda_().getName();
  MailApp.getRemainingDailyQuota();
  UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=teste', { muteHttpExceptions: true });
}
