const TZ = "America/Sao_Paulo";
export const dataHora = (d: Date) => d.toLocaleString("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const data = (iso: string) => { const [a, m, d] = iso.split("-"); return `${d}/${m}/${a}`; };
