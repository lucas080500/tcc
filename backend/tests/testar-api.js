// backend/tests/testar-api.js
// Execute com: node tests/testar-api.js
// Certifique-se que o servidor está rodando (npm run dev)

const http = require('http');

const BASE = 'http://localhost:3000/api';

// Generate unique emails for each test run to avoid conflicts
const timestamp = Date.now();
const email1 = `ana_${timestamp}@email.com`;
const email2 = `beatriz_${timestamp}@email.com`;

let tokenCliente1 = '';
let tokenCliente2 = '';
let tokenAdmin    = '';
let servicoId1    = '';
let servicoId2    = '';
let agendamentoId1 = '';
let agendamentoId2 = '';

// ── Helpers ───────────────────────────────────────────────────────────────────

function req(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: `/api${path}`,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(payload && { 'Content-Length': Buffer.byteLength(payload) }),
      },
    };

    const request = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    request.on('error', reject);
    if (payload) request.write(payload);
    request.end();
  });
}

const verde   = (t) => `\x1b[32m${t}\x1b[0m`;
const vermelho = (t) => `\x1b[31m${t}\x1b[0m`;
const amarelo  = (t) => `\x1b[33m${t}\x1b[0m`;
const ciano    = (t) => `\x1b[36m${t}\x1b[0m`;
const negrito  = (t) => `\x1b[1m${t}\x1b[0m`;

let passou = 0;
let falhou = 0;

function titulo(txt) {
  console.log('\n' + negrito(ciano(`\n${'─'.repeat(55)}`)));
  console.log(negrito(ciano(`  ${txt}`)));
  console.log(negrito(ciano(`${'─'.repeat(55)}`)));
}

function check(nome, condicao, detalhes = '') {
  if (condicao) {
    console.log(`  ${verde('✔')}  ${nome}`);
    passou++;
  } else {
    console.log(`  ${vermelho('✘')}  ${nome}`);
    if (detalhes) console.log(`     ${amarelo('↳ ' + detalhes)}`);
    falhou++;
  }
}

function mostrarResposta(res) {
  console.log(`     ${amarelo('Status:')} ${res.status}`);
  console.log(`     ${amarelo('Body:')}   ${JSON.stringify(res.body, null, 2).split('\n').join('\n            ')}`);
}

// ── Testes ────────────────────────────────────────────────────────────────────

async function testarAuth() {
  titulo('1. AUTENTICAÇÃO — Registro e Login');

  // 1.1 Registrar cliente 1
  console.log('\n  ' + negrito('→ Registrando cliente 1 (Ana Lima)'));
  let r = await req('POST', '/auth/register', {
    name: 'Ana Lima',
    email: email1,
    password: 'senha123',
    phone: '(44) 98888-1111',
  });
  mostrarResposta(r);
  check('Status 201 - Conta criada', r.status === 201, `Recebeu ${r.status}`);
  check('Retornou token JWT', !!r.body.token, 'Token ausente');
  check('Nome correto', r.body.user?.name === 'Ana Lima');
  check('Role é client', r.body.user?.role === 'client');
  if (r.body.token) tokenCliente1 = r.body.token;

  // 1.2 Registrar cliente 2
  console.log('\n  ' + negrito('→ Registrando cliente 2 (Beatriz Costa)'));
  r = await req('POST', '/auth/register', {
    name: 'Beatriz Costa',
    email: email2,
    password: 'senha456',
    phone: '(44) 97777-2222',
  });
  mostrarResposta(r);
  check('Status 201 - Conta criada', r.status === 201, `Recebeu ${r.status}`);
  check('Retornou token JWT', !!r.body.token);
  check('Nome correto', r.body.user?.name === 'Beatriz Costa');
  if (r.body.token) tokenCliente2 = r.body.token;

  // 1.3 Tentar registrar e-mail duplicado
  console.log('\n  ' + negrito('→ Tentando e-mail duplicado (deve falhar)'));
  r = await req('POST', '/auth/register', {
    name: 'Ana Duplicada',
    email: email1,
    password: 'qualquer',
  });
  mostrarResposta(r);
  check('Status 409 - E-mail duplicado rejeitado', r.status === 409, `Recebeu ${r.status}`);

  // 1.4 Login admin
  console.log('\n  ' + negrito('→ Login como administradora'));
  r = await req('POST', '/auth/login', {
    email: 'admin@manicure.com',
    password: 'admin123',
  });
  mostrarResposta(r);
  check('Status 200 - Login OK', r.status === 200, `Recebeu ${r.status}`);
  check('Role é admin', r.body.user?.role === 'admin');
  if (r.body.token) tokenAdmin = r.body.token;

  // 1.5 Login com senha errada
  console.log('\n  ' + negrito('→ Login com senha errada (deve falhar)'));
  r = await req('POST', '/auth/login', {
    email: email1,
    password: 'errada',
  });
  mostrarResposta(r);
  check('Status 401 - Senha errada rejeitada', r.status === 401, `Recebeu ${r.status}`);

  // 1.6 Ver perfil autenticado
  console.log('\n  ' + negrito('→ Buscando perfil de Ana (GET /auth/me)'));
  r = await req('GET', '/auth/me', null, tokenCliente1);
  mostrarResposta(r);
  check('Status 200 - Perfil retornado', r.status === 200);
  check('E-mail correto no perfil', r.body.user?.email === email1);

  // 1.7 Perfil sem token
  console.log('\n  ' + negrito('→ GET /auth/me sem token (deve falhar)'));
  r = await req('GET', '/auth/me');
  mostrarResposta(r);
  check('Status 401 - Acesso negado sem token', r.status === 401);
}

async function testarServicos() {
  titulo('2. SERVIÇOS — CRUD');

  // 2.1 Listar serviços públicos (seed)
  console.log('\n  ' + negrito('→ Listando serviços disponíveis (público)'));
  let r = await req('GET', '/services');
  mostrarResposta(r);
  check('Status 200 - Lista retornada', r.status === 200);
  check('Array de serviços', Array.isArray(r.body.services));
  check('Tem serviços do seed', r.body.services?.length > 0);
  if (r.body.services?.length > 0) servicoId1 = r.body.services[0].id;

  // 2.2 Criar serviço 1 (admin)
  console.log('\n  ' + negrito('→ Admin criando serviço: "Blindagem de unhas"'));
  r = await req('POST', '/services', {
    name: 'Blindagem de unhas',
    description: 'Proteção completa com base em gel',
    price: 80.00,
    duration_minutes: 60,
  }, tokenAdmin);
  mostrarResposta(r);
  check('Status 201 - Serviço criado', r.status === 201, `Recebeu ${r.status}`);
  check('Nome correto', r.body.service?.name === 'Blindagem de unhas');
  check('Preço correto', parseFloat(r.body.service?.price) === 80);
  check('Duração correta', r.body.service?.duration_minutes === 60);
  if (r.body.service?.id) servicoId1 = r.body.service.id;

  // 2.3 Criar serviço 2 (admin)
  console.log('\n  ' + negrito('→ Admin criando serviço: "Manicure + Pedicure combo"'));
  r = await req('POST', '/services', {
    name: 'Manicure + Pedicure combo',
    description: 'Mãos e pés com esmaltação colorida',
    price: 95.00,
    duration_minutes: 90,
  }, tokenAdmin);
  mostrarResposta(r);
  check('Status 201 - Serviço criado', r.status === 201, `Recebeu ${r.status}`);
  check('Nome correto', r.body.service?.name === 'Manicure + Pedicure combo');
  check('Duração 90 min', r.body.service?.duration_minutes === 90);
  if (r.body.service?.id) servicoId2 = r.body.service.id;

  // 2.4 Editar serviço (admin)
  console.log('\n  ' + negrito(`→ Admin atualizando preço do serviço (ID: ${servicoId1})`));
  r = await req('PUT', `/services/${servicoId1}`, {
    price: 90.00,
    description: 'Proteção premium com base em gel UV',
  }, tokenAdmin);
  mostrarResposta(r);
  check('Status 200 - Atualizado', r.status === 200, `Recebeu ${r.status}`);
  check('Preço atualizado para 90', parseFloat(r.body.service?.price) === 90);

  // 2.5 Cliente tentando criar serviço (deve falhar)
  console.log('\n  ' + negrito('→ Cliente tentando criar serviço (deve falhar - 403)'));
  r = await req('POST', '/services', {
    name: 'Serviço Invasor',
    price: 10,
    duration_minutes: 10,
  }, tokenCliente1);
  mostrarResposta(r);
  check('Status 403 - Acesso negado ao cliente', r.status === 403, `Recebeu ${r.status}`);
}

async function testarAgendamentos() {
  titulo('3. AGENDAMENTOS — Reserva de horários');

  // 3.1 Ver horários disponíveis
  console.log('\n  ' + negrito('→ Consultando horários disponíveis para 2025-06-10'));
  let r = await req('GET', '/appointments/available?date=2025-06-10', null, tokenCliente1);
  mostrarResposta(r);
  check('Status 200 - Slots retornados', r.status === 200);
  check('Tem array de slots', Array.isArray(r.body.slots));
  check('Primeiro slot tem campo "available"', r.body.slots?.[0]?.hasOwnProperty('available'));

  // 3.2 Ana agenda serviço 1 às 09:00
  console.log('\n  ' + negrito(`→ Ana agendando "Blindagem de unhas" - 10/06 às 09:00`));
  r = await req('POST', '/appointments', {
    date: '2025-06-10',
    start_time: '09:00',
    service_ids: [servicoId1],
    payment_method: 'pix',
  }, tokenCliente1);
  mostrarResposta(r);
  check('Status 201 - Agendamento criado', r.status === 201, `Recebeu ${r.status}`);
  check('Data correta', r.body.appointment?.date === '2025-06-10');
  check('Horário de início correto', r.body.appointment?.start_time?.startsWith('09:00'));
  check('Status é scheduled', r.body.appointment?.status === 'scheduled');
  check('Pagamento via pix', r.body.appointment?.payment_method === 'pix');
  if (r.body.appointment?.id) agendamentoId1 = r.body.appointment.id;

  // 3.3 Beatriz agenda serviço 2 às 15:30 (bem à noite, sem conflitos)
  console.log('\n  ' + negrito(`→ Beatriz agendando "Manicure + Pedicure combo" - 10/06 às 15:30`));
  r = await req('POST', '/appointments', {
    date: '2025-06-10',
    start_time: '15:30',
    service_ids: [servicoId2],
    payment_method: 'credit_card',
  }, tokenCliente2);
  mostrarResposta(r);
  check('Status 201 - Agendamento criado', r.status === 201, `Recebeu ${r.status}`);
  check('Data correta', r.body.appointment?.date === '2025-06-10');
  check('Horário de início correto', r.body.appointment?.start_time?.startsWith('15:30'));
  check('Pagamento via cartão', r.body.appointment?.payment_method === 'credit_card');
  if (r.body.appointment?.id) agendamentoId2 = r.body.appointment.id;

  // 3.4 Tentar agendar em horário já ocupado (15:30 já está ocupado por Beatriz)
  console.log('\n  ' + negrito('→ Tentando agendar horário já ocupado (15:30 - deve retornar 409)'));
  r = await req('POST', '/appointments', {
    date: '2025-06-10',
    start_time: '15:30',
    service_ids: [servicoId1],
    payment_method: 'cash',
  }, tokenCliente1);
  mostrarResposta(r);
  check('Status 409 - Conflito de horário detectado', r.status === 409, `Recebeu ${r.status}`);

  // 3.5 Ver agendamentos de Ana (cliente vê só os próprios)
  console.log('\n  ' + negrito('→ Ana listando seus agendamentos'));
  r = await req('GET', '/appointments', null, tokenCliente1);
  mostrarResposta(r);
  check('Status 200', r.status === 200);
  check('Retornou agendamentos', r.body.appointments?.length > 0);

  // 3.6 Ver detalhe do agendamento 1
  console.log('\n  ' + negrito(`→ Buscando detalhes do agendamento de Ana (ID: ${agendamentoId1})`));
  r = await req('GET', `/appointments/${agendamentoId1}`, null, tokenCliente1);
  mostrarResposta(r);
  check('Status 200', r.status === 200);
  check('Tem lista de serviços', Array.isArray(r.body.appointment?.services));

  // 3.7 Beatriz tenta ver agendamento da Ana (deve falhar)
  console.log('\n  ' + negrito('→ Beatriz tentando ver agendamento da Ana (deve falhar - 403)'));
  r = await req('GET', `/appointments/${agendamentoId1}`, null, tokenCliente2);
  mostrarResposta(r);
  check('Status 403 - Acesso negado', r.status === 403, `Recebeu ${r.status}`);
}

async function testarAdminAgenda() {
  titulo('4. ADMIN — Gestão da agenda');

  // 4.1 Admin vê todos os agendamentos
  console.log('\n  ' + negrito('→ Admin listando todos os agendamentos do dia'));
  let r = await req('GET', '/appointments?date=2025-06-10', null, tokenAdmin);
  mostrarResposta(r);
  check('Status 200', r.status === 200);
  check('Vê os 2 agendamentos do dia', r.body.appointments?.length >= 2);

  // 4.2 Admin adiciona agendamento manual (cliente sem conta)
  console.log('\n  ' + negrito('→ Admin adicionando cliente manual "Carla Souza" - 10/06 às 08:00'));
  r = await req('POST', '/appointments', {
    client_name: 'Carla Souza',
    date: '2025-06-10',
    start_time: '08:00',
    service_ids: [servicoId1],
    payment_method: 'cash',
    notes: 'Indicação da Ana Lima',
  }, tokenAdmin);
  mostrarResposta(r);
  check('Status 201 - Agendamento manual criado', r.status === 201, `Recebeu ${r.status}`);
  check('Nome do cliente salvo', r.body.appointment?.client_name === 'Carla Souza');

  // 4.3 Admin bloqueia horário de almoço
  console.log('\n  ' + negrito('→ Admin bloqueando horário 13:00-14:00 (almo\u00e7o)'));
  r = await req('POST', '/appointments/block', {
    date: '2025-06-10',
    start_time: '13:00',
    end_time: '14:00',
    notes: 'Horário de almoço',
  }, tokenAdmin);
  mostrarResposta(r);
  check('Status 201 - Horário bloqueado', r.status === 201, `Recebeu ${r.status}`);
  check('Status é blocked', r.body.appointment?.status === 'blocked');

  // 4.4 Confirmar que horário bloqueado não aparece como disponível
  console.log('\n  ' + negrito('→ Verificando que 13:00 aparece bloqueado para clientes'));
  r = await req('GET', '/appointments/available?date=2025-06-10', null, tokenCliente1);
  const slot13 = r.body.slots?.find((s) => s.time === '13:00');
  mostrarResposta(r);
  check('Slot 13:00 está indisponível', slot13?.available === false, `available = ${slot13?.available}`);

  // 4.5 Admin marca pagamento como pago
  console.log('\n  ' + negrito(`→ Admin marcando agendamento de Ana como pago e concluído`));
  r = await req('PUT', `/appointments/${agendamentoId1}`, {
    payment_status: 'paid',
    status: 'completed',
    notes: 'Pix recebido',
  }, tokenAdmin);
  mostrarResposta(r);
  check('Status 200 - Atualizado', r.status === 200, `Recebeu ${r.status}`);
  check('payment_status = paid', r.body.appointment?.payment_status === 'paid');
  check('status = completed', r.body.appointment?.status === 'completed');

  // 4.6 Admin cancela agendamento de Beatriz
  console.log('\n  ' + negrito(`→ Admin cancelando agendamento de Beatriz`));
  r = await req('PATCH', `/appointments/${agendamentoId2}/cancel`, null, tokenAdmin);
  mostrarResposta(r);
  check('Status 200 - Cancelado', r.status === 200, `Recebeu ${r.status}`);
}

async function testarDashboard() {
  titulo('5. DASHBOARD — Relatórios financeiros');

  // 5.1 Semanal
  console.log('\n  ' + negrito('→ Relatório semanal (semana de 10/06/2025)'));
  let r = await req('GET', '/dashboard/weekly?date=2025-06-10', null, tokenAdmin);
  mostrarResposta(r);
  check('Status 200', r.status === 200, `Recebeu ${r.status}`);
  check('Tem total_revenue', r.body.hasOwnProperty('total_revenue'));
  check('Tem total_appointments', r.body.hasOwnProperty('total_appointments'));
  check('Tem top_services', Array.isArray(r.body.top_services));
  check('Tem by_day', Array.isArray(r.body.by_day));

  // 5.2 Mensal
  console.log('\n  ' + negrito('→ Relatório mensal (junho/2025)'));
  r = await req('GET', '/dashboard/monthly?year=2025&month=6', null, tokenAdmin);
  mostrarResposta(r);
  check('Status 200', r.status === 200);
  check('Period = monthly', r.body.period === 'monthly');
  check('startDate correto', r.body.startDate === '2025-06-01');
  check('endDate correto', r.body.endDate === '2025-06-30');

  // 5.3 Anual
  console.log('\n  ' + negrito('→ Relatório anual (2025)'));
  r = await req('GET', '/dashboard/yearly?year=2025', null, tokenAdmin);
  mostrarResposta(r);
  check('Status 200', r.status === 200);
  check('Tem 12 meses', r.body.by_month?.length === 12);

  // 5.4 Cliente tentando acessar dashboard (deve falhar)
  console.log('\n  ' + negrito('→ Cliente tentando acessar dashboard (deve falhar - 403)'));
  r = await req('GET', '/dashboard/weekly', null, tokenCliente1);
  mostrarResposta(r);
  check('Status 403 - Acesso negado ao cliente', r.status === 403, `Recebeu ${r.status}`);

  // 5.5 Sem token (deve falhar)
  console.log('\n  ' + negrito('→ Dashboard sem token (deve falhar - 401)'));
  r = await req('GET', '/dashboard/weekly');
  mostrarResposta(r);
  check('Status 401 - Sem autenticação', r.status === 401, `Recebeu ${r.status}`);
}

async function resumo() {
  const total = passou + falhou;
  console.log('\n' + negrito(ciano('═'.repeat(55))));
  console.log(negrito(ciano('  RESULTADO FINAL')));
  console.log(negrito(ciano('═'.repeat(55))));
  console.log(`  Total de testes : ${total}`);
  console.log(`  ${verde('Passou')}          : ${verde(passou)}`);
  console.log(`  ${vermelho('Falhou')}          : ${falhou > 0 ? vermelho(falhou) : verde(falhou)}`);
  console.log(negrito(ciano('═'.repeat(55))) + '\n');

  if (falhou === 0) {
    console.log(verde(negrito('  ✔  Todos os testes passaram! API funcionando corretamente.\n')));
  } else {
    console.log(vermelho(negrito(`  ✘  ${falhou} teste(s) falharam. Verifique os itens marcados com ✘.\n`)));
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log(negrito(ciano('\n╔══════════════════════════════════════════════════════╗')));
  console.log(negrito(ciano('║         SANDRA NAILS — TESTES DE API                ║')));
  console.log(negrito(ciano('╚══════════════════════════════════════════════════════╝')));
  console.log(amarelo('\n  Certifique-se que o servidor está rodando (npm run dev)'));
  console.log(amarelo('  e que o seed foi executado (npm run seed)\n'));

  try {
    await testarAuth();
    await testarServicos();
    await testarAgendamentos();
    await testarAdminAgenda();
    await testarDashboard();
    await resumo();
  } catch (err) {
    console.error(vermelho('\n  ERRO FATAL: Não foi possível conectar ao servidor.'));
    console.error(vermelho('  Verifique se o servidor está rodando em localhost:3000\n'));
    console.error(err.message);
    process.exit(1);
  }
}

main();