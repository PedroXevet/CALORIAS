# Tudo que o Pedro pediu
`[x]` pronto (pode precisar de teste no celular) · `[~]` parcial · `[ ]` falta

## Fase 1: básico excelente
- [x] TMB e gasto diário, metas para déficit, manutenção e superávit
- [~] Macros com barras (falta mostrar em %)
- [~] Diário por refeição (falta refeição personalizada)
- [~] Base brasileira: TACO pronta, TBCA falta (ver licença antes)
- [~] Medidas caseiras: valores gerais; falta medida por alimento (tabela `food_portions`)
- [ ] Água: botões +250 e +500 ml, meta pelo peso

## Fase 2: agilidade
- [x] Código de barras
- [ ] Copiar ontem, favoritos e combos
- [ ] Receitas com rendimento em porções
- [ ] 10 alimentos recentes no topo da busca

## Fase 3: inteligência
- [~] Voz e texto livre com IA (conferir no celular)
- [ ] Foto do prato, com ajuste dos gramas antes de confirmar
- [ ] Check-in semanal que recalibra a meta pelo peso
- [ ] Ciclagem de calorias mantendo a média da semana
- [ ] Health Connect (opção de não somar o gasto do exercício)

## Fase 4: engajamento
- [ ] Sequência de dias (streak)
- [~] Gráficos: peso e calorias prontos; faltam medidas (cintura, quadril, braço) e média semanal
- [ ] Lembretes só quando esquecer uma refeição habitual

## Arquitetura de banco que ele sugeriu
Hoje existem: `alimentos`, `refeicoes`, `meus_alimentos`, `pesos`, `perfil` (nomes em português).
Ele sugeriu também, a criar por migração quando a função precisar (sem renomear o que já tem dados):
- `profiles` (nome, nascimento, sexo, altura, atividade, objetivo), criado por trigger no cadastro
- `user_goals` (kcal, proteína, carbo, gordura, água); `weight_logs` (com % de gordura)
- `foods` (marca, código, base g/ml, fibra, verificado, criado por) e `food_portions`
- `user_recipes`, `recipe_ingredients`, `meal_types`, `food_logs`, `water_logs`, `favorite_foods`
- Guardar os nutrientes no momento do registro (já é assim)
- RLS em tudo (já é assim); `pg_trgm` com índice GIN para busca com erro de digitação
- Função `get_daily_summary(data)`
Observação: o app funciona sem internet, então a soma do dia e a busca continuam sendo feitas no celular.

## Também pediu
- [x] Visual de eletrônico antigo, bonito e simples de usar
- [x] Página de registro (logs)
- [ ] Deixar o app o mais otimizado possível (pode trocar de linguagem se valer a pena)
- [ ] Ele vai mandar mais ideias; ir testando e corrigindo até ficar perfeito
