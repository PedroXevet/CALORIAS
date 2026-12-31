// Função "ia": guarda a chave do Gemini no servidor (ela nunca vai dentro do app).
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-api-version, x-region, traceparent, tracestate, baggage",
};
const responder = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    // só quem está logado no seu projeto pode usar
    const login = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, {
      headers: { Authorization: req.headers.get("Authorization") ?? "", apikey: Deno.env.get("SUPABASE_ANON_KEY")! },
    });
    if (!login.ok) return responder({ erro: "faça login" }, 401);

    const { tipo, texto, alimentos, agora, imagem } = await req.json();
    let partes: unknown[];
    if (tipo === "rotulo") {
      partes = [
        { text: 'Leia a tabela nutricional da foto e converta para 100 g (ou 100 ml). Responda só JSON: {"legivel":boolean,"nome":string,"kcal":number,"p":number,"c":number,"g":number}' },
        { inline_data: { mime_type: "image/jpeg", data: imagem } },
      ];
    } else if (tipo === "prato") {
      partes = [
        { text: 'Foto de um prato de comida brasileira. Estime cada alimento visível e o peso em gramas. Responda só JSON: {"itens":[{"nome":string,"gramas":number,"por100":{"kcal":number,"p":number,"c":number,"g":number}}]}. Se não houver comida, itens vazio.' },
        { inline_data: { mime_type: "image/jpeg", data: imagem } },
      ];
    } else {
      partes = [{ text:
`Você registra um diário alimentar brasileiro. Refeição do horário atual: ${agora}.
Base (id|nome):
${alimentos}

Fala do usuário: ${JSON.stringify(texto)}

Responda só JSON: {"itens":[{"id":string|null,"nome":string,"gramas":number,"estimado":boolean,"dia":0 ou -1 etc,"refeicao":"café da manhã"|"almoço"|"lanche"|"jantar"|null,"por100":null|{"kcal":number,"p":number,"c":number,"g":number}}],"resposta":string}
Regras: use o id só se for realmente o mesmo alimento; se não estiver na base, id null e preencha por100. Converta medidas caseiras em gramas e marque estimado true. Arroz e feijão sem preparo dito são cozidos. Raciocine sobre medidas caseiras (xícara 200 ml, meia xícara 100 ml, copo 200 ml, colher de sopa 15 g, gole 30 ml) e quantidades vagas ("um pouco" é uma estimativa pequena). Nomes de marca (ex.: Matte Leão) não são outro alimento. Se uma frase só detalha a anterior ("tomei um pouco de chá, meia xícara de chá de camomila, do Leão"), é UM item só. Use a base mais próxima ou por100, inclusive para bebidas com quase zero caloria. Se não houver comida na fala, itens vazio e responda em "resposta" em uma ou duas frases.` }];
    }

    const modelo = Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": Deno.env.get("GEMINI_API_KEY") ?? "" },
      body: JSON.stringify({ contents: [{ parts: partes }], generationConfig: { responseMimeType: "application/json" } }),
    });
    if (!r.ok) {
      const texto = await r.text();
      console.error(r.status, texto);
      let msg = texto;
      try { msg = JSON.parse(texto).error.message; } catch { /* texto puro */ }
      return responder({ erro: "IA indisponível", detalhe: `${r.status} ${msg}`.slice(0, 300) }, 502);
    }
    const saida = await r.json();
    return responder(JSON.parse(saida.candidates[0].content.parts.map((p: { text?: string }) => p.text ?? "").join("")));
  } catch (e) {
    console.error(e);
    return responder({ erro: "falha na função" }, 500);
  }
});
