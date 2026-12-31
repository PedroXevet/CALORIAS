# Balança: contador de calorias para Android

Sem o Supabase o app já anota, calcula a meta, mostra gráficos, ouve sua voz (busca simples)
e lê código de barras. Com o Supabase você ganha a IA e o backup na nuvem.

## 1. Criar o banco no Supabase
1. Entre em https://supabase.com, crie uma conta e um projeto (região São Paulo). Guarde a senha do banco.
2. Menu **SQL Editor** > **New query**. Abra `supabase/banco.sql` no Bloco de Notas, copie tudo, cole e clique **Run**.
3. Menu **Authentication** > **Sign In / Providers** > **Email**: desligue **Confirm email** e salve.
4. Botão **Connect** (ou **Project Settings** > **API Keys**): copie a **Project URL** e a chave **publishable** (ou anon).
5. Cole as duas em `configuracao.js`, entre as aspas. Nunca use a chave **secret**.

## 2. Ligar a IA
1. Crie uma chave do Gemini em https://aistudio.google.com/apikey.
   Existe plano gratuito com limites. Confira os limites e o uso dos seus dados na própria página.
2. No Supabase: **Edge Functions** > **Secrets**: crie `GEMINI_API_KEY` com a chave.
3. **Edge Functions** > **Deploy a new function** > **Via Editor**. Nome: `ia`.
   Apague o exemplo, cole o conteúdo de `supabase/functions/ia/index.ts` e publique.
4. Nas configurações da função `ia`, desligue **Verify JWT**. A própria função confere o seu login.

## 3. Compilar
1. Instale o **Node.js 24 LTS**: https://nodejs.org
2. Instale o **Android Studio** (versão mais nova): https://developer.android.com/studio
   Abra uma vez, escolha a instalação **Standard** e aceite as licenças.
3. Extraia o zip em `C:\balanca` (caminho sem acentos).
4. Dê dois cliques em `compilar.bat`. A primeira vez demora, pois baixa muita coisa.
5. Passe o `Balanca.apk` para o celular e abra. Permita "instalar apps desconhecidos".
   Precisa de Android 8 ou mais novo.

## 4. Primeiro uso
1. Aba **PERFIL**: **CRIAR CONTA**, depois preencha seus dados e calcule.
2. Depois de criar sua conta, no Supabase desligue **Allow new users to sign up**
   (Authentication > Sign In / Providers), para ninguém mais usar sua IA.
3. Aba **FALAR**: toque no botão redondo e diga "almocei 150 gramas de arroz e 2 ovos".

## Se a IA ou a foto não funcionar
Aba **PERFIL** > **TESTAR A IA**. O aviso diz o motivo.
Se for "não está publicada", faça o passo 2: a função tem que se chamar exatamente `ia`.

## Onde estão os alimentos
- Dentro do app: tabela TACO (funciona sem internet) e os seus cadastros.
- Produtos com código de barras: Open Food Facts (base colaborativa, confira com o rótulo).
- Supabase, tabela `alimentos`: o que você acrescentar lá aparece no app
  (use um `codigo` que não comece com `taco-`).

## Se algo der errado
Aba **PERFIL** > **VER REGISTRO (LOGS)** > **ENVIAR** e mande o texto para quem estiver te ajudando.
