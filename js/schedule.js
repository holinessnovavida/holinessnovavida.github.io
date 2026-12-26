// Programação: funções puras, sem tocar na página. Testes em testes/schedule.test.mjs
const DIA = 86400000;

/** Data e hora de um instante no fuso da igreja, seja qual for o fuso do aparelho. */
export function noFuso(instante, fuso) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: fuso, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(instante).map((x) => [x.type, x.value])
  );
  return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}:${p.second}` };
}

/** Transforma "2027-01-03" + "09:30" (hora da igreja) em um instante real. */
export function instante(data, hora, fuso) {
  const alvo = Date.parse(`${data}T${hora}:00Z`);
  const visto = noFuso(new Date(alvo), fuso);
  return new Date(alvo + (alvo - Date.parse(`${visto.data}T${visto.hora}Z`)));
}

const somaDias = (data, n) => new Date(Date.parse(`${data}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
export const diaDaSemana = (data) => new Date(`${data}T12:00:00Z`).getUTCDay();
/** 1 a 5: qual domingo (ou outro dia) do mês é essa data. */
export const ordemNoMes = (data) => Math.ceil(Number(data.slice(8)) / 7);

/** Encontros de uma data. Uma exceção substitui o dia inteiro; lista vazia cancela o dia. */
export function encontrosDoDia(data, c) {
  const dia = diaDaSemana(data);
  const excecao = c.excecoes.find((e) => e.data === data && e.status === "confirmed");
  const base = excecao ? excecao.encontros : c.programacao.filter((e) => e.dia === dia && e.status === "confirmed");
  const tema = dia === 0 && !excecao ? c.domingos.find((d) => d.ordem === ordemNoMes(data)) : null;
  return base
    .map((e) => ({ ...e, nome: tema ? tema.culto : e.nome, cor: tema?.cor ?? null, data, dia, inicio: instante(data, e.hora, c.fuso) }))
    .sort((a, b) => a.inicio - b.inicio);
}

/** Próximo início futuro. No horário exato de início, já passa para o seguinte. */
export function proximoEncontro(agora, c, limite = 60) {
  const hoje = noFuso(agora, c.fuso).data;
  for (let i = 0; i <= limite; i++) {
    const achado = encontrosDoDia(somaDias(hoje, i), c).find((e) => e.inicio > agora);
    if (achado) return achado;
  }
  return null;
}

/** Próxima data de cada domingo temático, pulando domingos com programação especial. */
export function proximosDomingos(agora, c) {
  const hoje = noFuso(agora, c.fuso).data;
  return c.domingos.map((tema) => {
    for (let i = 0; i < 200; i++) {
      const data = somaDias(hoje, i);
      if (diaDaSemana(data) !== 0 || ordemNoMes(data) !== tema.ordem) continue;
      const e = encontrosDoDia(data, c).find((x) => x.nome === tema.culto && x.inicio > agora);
      if (e) return { ...tema, data };
    }
    return { ...tema, data: null };
  });
}
