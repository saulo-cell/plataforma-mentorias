import "server-only";
import { Resend } from "resend";
import { urlBase } from "./acesso";

type Mensagem = { para: string; assunto: string; titulo: string; paragrafos: string[]; botao?: { texto: string; url: string } };

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

/** E-mail com a identidade da marca: fundo preto, logo dourada, títulos em serifa. */
function montarHtml(m: Mensagem) {
  const logo = `${urlBase()}/marca/logo-h-dourado.png`;
  const corpo = m.paragrafos
    .map((p) => `<p style="margin:0 0 16px;font:15px/1.6 Helvetica,Arial,sans-serif;color:#1C1C1E">${esc(p)}</p>`)
    .join("");
  const botao = m.botao
    ? `<p style="margin:28px 0"><a href="${esc(m.botao.url)}" style="background:#BA9147;color:#000;text-decoration:none;padding:13px 26px;border-radius:8px;font:15px Helvetica,Arial,sans-serif;display:inline-block">${esc(m.botao.texto)}</a></p>
       <p style="margin:0 0 16px;font:12px/1.5 Helvetica,Arial,sans-serif;color:#5A5D63">Se o botão não abrir, copie este endereço no navegador:<br>${esc(m.botao.url)}</p>`
    : "";
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#F5F5F5">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F5F5;padding:32px 12px"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;overflow:hidden">
    <tr><td style="background:#000;padding:26px 32px"><img src="${logo}" alt="Saulo Boccanera" width="180" style="display:block"></td></tr>
    <tr><td style="padding:32px">
      <h1 style="margin:0 0 20px;font:400 24px/1.25 Georgia,'Times New Roman',serif;color:#1C1C1E">${esc(m.titulo)}</h1>
      ${corpo}${botao}
    </td></tr>
    <tr><td style="padding:18px 32px;border-top:1px solid #ECECEE;font:12px Helvetica,Arial,sans-serif;color:#A7A9AC">Saulo Boccanera · Performance Consciente</td></tr>
  </table></td></tr></table></body></html>`;
}

/** Envia pelo Resend. Sem chave configurada, mostra o e-mail no terminal (modo de teste). */
export async function enviarEmail(m: Mensagem): Promise<{ enviado: boolean }> {
  const chave = process.env.RESEND_API_KEY;
  if (!chave) {
    console.log(`\n[e-mail de teste] Para: ${m.para}\nAssunto: ${m.assunto}\n${m.botao ? `Link: ${m.botao.url}\n` : ""}`);
    return { enviado: false };
  }
  const resend = new Resend(chave);
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_REMETENTE ?? "Saulo Boccanera <mentoria@sauloboccanera.com.br>",
    to: m.para,
    subject: m.assunto,
    html: montarHtml(m),
  });
  if (error) {
    console.error("Falha ao enviar e-mail:", error);
    return { enviado: false };
  }
  return { enviado: true };
}

export function emailBoasVindas(nome: string, link: string, mentorias: string[]): Mensagem & { para: "" } {
  const primeiro = nome.split(" ")[0];
  return {
    para: "",
    assunto: "Seu acesso à mentoria está pronto",
    titulo: `${primeiro}, seja bem-vinda.`,
    paragrafos: [
      `Seu acesso à plataforma de mentoria de Saulo Boccanera está liberado${mentorias.length ? ` para: ${mentorias.join(", ")}` : ""}.`,
      "No primeiro acesso você cria a sua senha. Depois, é só entrar com o seu e-mail.",
      "Este link vale por 14 dias.",
    ],
    botao: { texto: "Criar minha senha", url: link },
  };
}

export function emailNovaSenha(nome: string, link: string): Mensagem & { para: "" } {
  return {
    para: "",
    assunto: "Crie uma nova senha",
    titulo: "Nova senha",
    paragrafos: [
      `Olá, ${nome.split(" ")[0]}. Recebemos um pedido para criar uma nova senha.`,
      "Se não foi você, pode ignorar este e-mail. O link vale por 24 horas.",
    ],
    botao: { texto: "Criar nova senha", url: link },
  };
}
