# Instruções para qualquer IA ou pessoa que mexer neste projeto

O dono é o Pedro. Fale com ele em português simples.

**Antes de mexer**, leia: `docs/DIARIO.md` (o que já foi feito), `docs/PEDIDOS.md` (o que ele pediu) e `LEIA-ME.md`.

**Depois de cada alteração** (ele pediu isso): acrescente uma entrada no topo do `docs/DIARIO.md`
com o que ele pediu, o que foi feito, o que foi testado ou não, e o próximo passo.
Atualize as marcas em `docs/PEDIDOS.md`.

## Mapa
- App: Capacitor 9 (Android) + JavaScript puro, montado com esbuild (`npm run build`).
- `src/app.js` telas · `src/core.js` alimentos, leitura de texto e cálculo de meta
- `src/store.js` dados no celular e Supabase · `src/native.js` voz e leitor · `src/log.js` registro
- `supabase/banco.sql` tabelas com RLS (gerado; contém a TACO) · `supabase/functions/ia` chama o Gemini
- `configuracao.js` URL e chave publishable. Nunca coloque chave secret no repositório.
- Compilar: `compilar.bat` (Windows) ou o workflow `.github/workflows/apk.yml`. Precisa de Node 24.
- Mudou o banco? Escreva uma migração nova; não dependa de o dono apagar dados.
