# Diário do projeto (mais novo em cima)

## 2026-12-30: IA, base de produtos e pendências
**Pedido:** foto com IA não funciona; código de barras acha poucos alimentos; aumentar muito a base; resolver as pendências.
**Registro do celular:** login e sincronização ok; a chamada da função `ia` falhava antes de chegar
("Failed to send a request"). Causa provável: função não publicada (não confirmado).

**Feito**
- IA chamada pela rede nativa, com o erro real na tela; PERFIL > TESTAR A IA; CORS da função completo.
  **Precisa publicar a função `ia` de novo** (também ganhou a foto do prato).
- Base de produtos brasileiros do Open Food Facts (ODbL): `scripts/baixar-produtos.py` e workflow `Base de produtos`.
- Água, copiar ontem, favoritos e combos, recentes, receitas, medidas caseiras na porção, foto do prato,
  refeições extras, ciclagem de calorias, check-in semanal, medidas do corpo, média semanal, sequência, lembretes.
- Tudo novo é salvo na tabela `perfil`: não precisa rodar SQL.

**Base gerada:** 31.722 produtos. Os 7 códigos não achados no registro também não estão nela
(para esses, fotografar o rótulo).
**Testado:** telas num navegador, sem Supabase e com um produto de exemplo. O APK compilou no GitHub.
**Não testado:** celular, IA, foto, lembretes.
**Falta:** Health Connect, TBCA (depende de licença), % de macros, medidas específicas por alimento da TACO.

## 2026-12-29 (4): projeto no GitHub
**Pedido:** subir o projeto e trabalhar por pull request.
**Feito:** envio inicial direto na `main` (o repositório estava vazio). Daqui em diante, pull requests.
**Testado:** o workflow `APK` compilou com sucesso no GitHub; o APK fica em Actions > execução > Artifacts.
**Atenção:** em 29/12 o repositório estava **público**; o Pedro quer privado.
O APK do GitHub é assinado com outra chave de teste que a do PC dele, e pode exigir desinstalar antes.
**Próximo:** ver o registro (logs) do celular; água, alimentos recentes e "copiar ontem".

## 2026-12-29 (3): registro, cadastro e medidas caseiras
**Pedido:** página de logs para enviar quando der erro; cadastro por código de barras só pedia peso
(ele quer informar kcal por grama); não entendia "meia xícara de chá de camomila do Mate Leão";
repositório no GitHub com diário para outra IA continuar.

**Feito**
- PERFIL > VER REGISTRO (LOGS): compartilhar, copiar, limpar (`src/log.js`).
- Cadastro: valores por 100 g, por 1 g ou por porção; "só guardar" sem pedir quanto comeu;
  botão para corrigir um produto encontrado.
- Medidas caseiras (xícara, copo, colher, gole, "um pouco"), chás, café, água, refrigerante, açúcar.
- O app agora diz POR QUE a IA não foi usada (antes, sem login, falhava calado).
- Prompt da função `ia` melhorado: **precisa publicar a função de novo no Supabase**.
- Workflow do GitHub para compilar o APK.

**Testado:** frases de exemplo, cadastro e logs num navegador.
**Não testado:** APK novo, voz e leitor no celular, Supabase real, IA, workflow.

**Próximo:** subir para o repositório (faltava conectar o GitHub); ver o registro do celular;
depois seguir a ordem de `PEDIDOS.md`.

## 2026-12-29 (2): app Android
**Pedido:** app Android de verdade, voz, código de barras, banco no Supabase, passo a passo.
**Feito:** projeto Capacitor, TACO (591 itens), Open Food Facts, metas (Mifflin-St Jeor), gráficos,
sincronização com Supabase, função `ia` (Gemini). Depois entraram a URL e a chave publishable.
**Retorno do Pedro:** compilou e testou no celular.

## 2026-12-29 (1): primeira versão
Página web. Ele não quis: tinha que ser app Android, mais elaborado.
Pedido original: contador de calorias com IA e voz, muito fácil de usar, visual de eletrônico antigo
(bonito, sem cara de coisa genérica feita por IA), cálculo completo de calorias e macros, plano de
emagrecer, ganhar ou manter.
