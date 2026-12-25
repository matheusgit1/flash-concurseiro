# Cadastro de Conteúdo — Concursos, Perguntas, Flashcards e Estudos

Este documento descreve **como cadastrar e atualizar conteúdo** no Flash Concurseiro, seja via **scripts de seed** (recomendado) ou **diretamente no console do Firestore**.

> 📌 Regra de ouro: **todo conteúdo é cadastrado por concurso**. Perguntas, flashcards e estudos sempre pertencem a um `concursoId`, e são filtrados por `cargo` e `nivel` no app.

---

## 1. Visão geral das coleções

| Coleção | O que guarda | Granularidade |
|---------|--------------|---------------|
| `concursos` | Dados do concurso (nome, ano, cargos, níveis) | 1 doc por concurso |
| `perguntas` | Questões de múltipla escolha | 1 doc por pergunta |
| `flashcards` | Cartões frente/verso | 1 doc por flashcard |
| `estudos` | Conteúdo teórico | 1 doc por **tema** (com array de tópicos) |

### Campos comuns a todo conteúdo

Todos os documentos de `perguntas`, `flashcards` e `estudos` têm:

```ts
{
  id: string;           // ID determinístico (slug) — gerado pelo seed
  concursoId: string;   // ex.: "receita-federal-2026"
  cargo: string;        // ex.: "Auditor-Fiscal"
  nivel: string;        // ex.: "Superior"
  disciplina: string;   // macro — ex.: "Língua Portuguesa"
  materia?: string;     // micro — ex.: "Crase" (perguntas/flashcards)
  tema?: string;        // micro — ex.: "Crase" (estudos)
}
```

> **Por que `disciplina` e `materia`/`tema` separados?** O relatório agrega por **disciplina** (macro) e por **matéria/tema** (micro). Ex.: "Língua Portuguesa" → "Compreensão e interpretação de textos".

---

## 2. Método recomendado: scripts de seed

O projeto tem dois scripts Node que leem arquivos JSON e fazem **upsert idempotente** no Firestore. Rodar várias vezes **não duplica** nada — os IDs são determinísticos (slug) e usam `merge: true`.

### 2.1. Pré-requisitos

- `.env` na raiz com as variáveis `EXPO_PUBLIC_FIREBASE_*`
- **Authentication → Sign-in method → Anônimo** ativado no Firebase
- **Regras do Firestore** permitindo escrita para `request.auth != null` (dev)

### 2.2. Cadastrar/atualizar um concurso

```bash
yarn seed:concurso
```

Lê o arquivo `scripts/data/concursos/receita-federal-2026.json` e grava na coleção `concursos`. O campo `id` do JSON vira o **document ID** no Firestore.

**Saída esperada:**

```
✅ Concurso cadastrado/atualizado:
   id:     receita-federal-2026
   nome:   Receita Federal do Brasil 2026
   cargos: Auditor-Fiscal

📌 Use este id nos scripts de conteúdo:
   yarn seed:conteudo receita-federal-2026 portugues/compreensao-interpretacao
```

> Para cadastrar **outro concurso**, crie um novo JSON em `scripts/data/concursos/<id>.json` e ajuste o caminho no script (ou passe como argumento — ver seção 2.6).

### 2.3. Cadastrar conteúdo de uma disciplina/tema

```bash
yarn seed:conteudo <concursoId> <caminho-relativo>
```

**Exemplos:**

```bash
yarn seed:conteudo receita-federal-2026 portugues/compreensao-interpretacao
yarn seed:conteudo receita-federal-2026 portugues/tipos-organizacao-textual
```

- `<concursoId>`: o ID do concurso (ex.: `receita-federal-2026`)
- `<caminho-relativo>`: caminho **sem `.json`**, relativo a `scripts/data/`

O script grava nas três coleções de uma vez:

- `perguntas` → cada item de `perguntas[]`
- `flashcards` → cada item de `flashcards[]`
- `estudos` → cada tema de `estudos[]` (com array de tópicos)

**Saída esperada:**

```
📚 Semeando: Língua Portuguesa › Compreensão e interpretação de textos
   concursoId: receita-federal-2026
   · 7/7 gravados

✅ Conteúdo semeado:
   3 pergunta(s)
   3 flashcard(s)
   1 tema(s) de estudo
```

### 2.4. Formato do JSON de conteúdo

Cada arquivo em `scripts/data/<disciplina>/<tema>.json` tem esta estrutura:

```json
{
  "disciplina": "Língua Portuguesa",
  "tema": "Compreensão e interpretação de textos",
  "ordem": 1,
  "perguntas": [
    {
      "id": "q1",
      "cargo": "Auditor-Fiscal",
      "nivel": "Superior",
      "enunciado": "Texto da pergunta...",
      "alternativas": {
        "A": "Alternativa A",
        "B": "Alternativa B",
        "C": "Alternativa C",
        "D": "Alternativa D"
      },
      "respostaCorreta": "B",
      "explicacao": "Explicação da resposta correta."
    }
  ],
  "flashcards": [
    {
      "id": "f1",
      "cargo": "Auditor-Fiscal",
      "nivel": "Superior",
      "frente": "Pergunta do cartão",
      "verso": "Resposta do cartão"
    }
  ],
  "estudos": [
    {
      "cargo": "Auditor-Fiscal",
      "nivel": "Superior",
      "topicos": [
        {
          "id": "t1",
          "titulo": "Título do tópico",
          "conteudo": "Texto do tópico. Use \\n\\n para parágrafos e - para listas."
        }
      ]
    }
  ]
}
```

#### Regras do JSON

| Campo | Obrigatório? | Observação |
|-------|--------------|------------|
| `disciplina` | ✅ | Macro — ex.: "Língua Portuguesa" |
| `tema` | ✅ | Micro — ex.: "Crase" |
| `ordem` | ❌ | Ordena temas na lista (default: 1) |
| `perguntas[].id` | ✅ | ID local único dentro do arquivo (ex.: `q1`) |
| `perguntas[].cargo` / `.nivel` | ✅ | Devem bater com os cargos/níveis do concurso |
| `perguntas[].alternativas` | ✅ | Objeto com A, B, C, D (e opcionalmente E) |
| `perguntas[].respostaCorreta` | ✅ | Uma das letras de `alternativas` |
| `perguntas[].explicacao` | ❌ | Recomendado — aparece no feedback do quiz |
| `flashcards[].id` | ✅ | ID local único (ex.: `f1`) |
| `flashcards[].frente` / `.verso` | ✅ | Texto frente e verso |
| `estudos[].topicos` | ✅ | Array de `{ id, titulo, conteudo }` |
| `estudos[].topicos[].id` | ✅ | ID local único dentro do tema (ex.: `t1`) |

> Os arrays `perguntas`, `flashcards` e `estudos` são **opcionais** — você pode ter um arquivo só com flashcards, só com estudos, etc. O script processa o que existir.

### 2.5. Como os IDs são gerados (idempotência)

O seed gera IDs determinísticos com `makeId(concursoId, disciplina, tema, tipo, idLocal)`:

```
receita-federal-2026__lingua-portuguesa__compreensao-e-interpretacao-de-textos__q__q1
receita-federal-2026__lingua-portuguesa__compreensao-e-interpretacao-de-textos__f__f1
receita-federal-2026__lingua-portuguesa__compreensao-e-interpretacao-de-textos__e__1
```

**Consequências:**

- Rodar o seed de novo **sobrescreve** o mesmo documento (não duplica).
- Alterar o `id` local (`q1` → `q2`) cria um **novo** documento — o antigo fica órfão. Se quiser renomear, apague o antigo no console ou use o mesmo `id`.
- Alterar `disciplina` ou `tema` no JSON muda o ID — cria novos docs. Prefira manter os nomes estáveis.

### 2.6. Adicionar um novo concurso

1. Crie `scripts/data/concursos/<id>.json`:

```json
{
  "id": "policia-federal-2026",
  "nome": "Polícia Federal 2026",
  "ano": 2026,
  "aberto": true,
  "descricao": "Concurso para Agente e Escrivão da PF.",
  "cargos": ["Agente", "Escrivão"],
  "niveis": ["Superior"],
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

2. Ajuste o caminho no `scripts/seed-concurso.js` (ou passe o caminho como argumento — ver abaixo).
3. Rode `yarn seed:concurso`.

> **Melhoria sugerida:** aceitar o caminho como argumento em `seed-concurso.js`:
> ```bash
> yarn seed:concurso policia-federal-2026
> ```
> Para isso, basta ler `process.argv[2]` e montar `data/concursos/${arg}.json`. Hoje o script tem o caminho fixo (`receita-federal-2026.json`).

### 2.7. Adicionar um novo tema de uma disciplina existente

1. Crie o JSON em `scripts/data/<disciplina>/<tema>.json`
2. Rode:

```bash
yarn seed:conteudo receita-federal-2026 <disciplina>/<tema>
```

Exemplo: `scripts/data/direito-penal/furto.json` →

```bash
yarn seed:conteudo receita-federal-2026 direito-penal/furto
```

### 2.8. Atualizar conteúdo existente

1. Edite o JSON (mantenha os mesmos `id` locais)
2. Rode o mesmo comando de seed

O upsert sobrescreve os campos enviados. Campos que você **remover** do JSON não são apagados do Firestore (por causa do `merge: true`) — se quiser remover um campo, apague o doc no console ou ajuste o script para `set` sem merge (cuidado: isso apaga campos não enviados).

### 2.9. Remover conteúdo

O seed **não remove** documentos órfãos. Para remover:

- **Manual:** Console do Firebase → Firestore → selecione o doc → excluir
- **Em lote:** filtre por `concursoId` + `disciplina` + `materia` e exclua

> **Dica:** se for refazer um tema do zero, apague os docs antigos no console antes de rodar o seed com IDs novos — ou mantenha os IDs e deixe o upsert sobrescrever.

---

## 3. Método alternativo: cadastro direto no console do Firestore

Útil para ajustes rápidos, correções pontuais ou quando você não quer rodar o script.

### 3.1. Cadastrar um concurso

1. Console do Firebase → **Firestore Database**
2. Coleção `concursos` → **Adicionar documento**
3. **ID do documento:** `receita-federal-2026` (ou deixe o Firestore gerar)
4. Campos:

| Campo | Tipo | Valor |
|-------|------|-------|
| `id` | string | `receita-federal-2026` |
| `nome` | string | `Receita Federal do Brasil 2026` |
| `ano` | number | `2026` |
| `aberto` | boolean | `true` |
| `descricao` | string | `...` |
| `cargos` | array | `["Auditor-Fiscal"]` |
| `niveis` | array | `["Superior"]` |
| `createdAt` | string | `2026-01-01T00:00:00.000Z` |

> ⚠️ O campo `id` **dentro** do documento precisa existir — o app busca por `where('id', '==', concursoId)` em alguns lugares. O ID do documento (caminho) e o campo `id` devem ser iguais.

### 3.2. Cadastrar uma pergunta

Coleção `perguntas` → **Adicionar documento** (deixe o ID automático ou use um slug):

| Campo | Tipo | Valor |
|-------|------|-------|
| `id` | string | mesmo ID do documento |
| `concursoId` | string | `receita-federal-2026` |
| `cargo` | string | `Auditor-Fiscal` |
| `nivel` | string | `Superior` |
| `disciplina` | string | `Língua Portuguesa` |
| `materia` | string | `Crase` |
| `enunciado` | string | `...` |
| `alternativas` | map | `{ A: "...", B: "...", C: "...", D: "..." }` |
| `respostaCorreta` | string | `B` |
| `explicacao` | string | `...` |

> ⚠️ **Atenção aos arrays/maps no console:** `alternativas` é um **map** (não array) com chaves `A`, `B`, `C`, `D`. No console, adicione como "map" e crie os campos dentro.

### 3.3. Cadastrar um flashcard

Coleção `flashcards` → **Adicionar documento**:

| Campo | Tipo | Valor |
|-------|------|-------|
| `id` | string | mesmo ID do documento |
| `concursoId` | string | `receita-federal-2026` |
| `cargo` | string | `Auditor-Fiscal` |
| `nivel` | string | `Superior` |
| `disciplina` | string | `Língua Portuguesa` |
| `materia` | string | `Crase` |
| `frente` | string | `...` |
| `verso` | string | `...` |

### 3.4. Cadastrar um tema de estudo

Coleção `estudos` → **Adicionar documento**:

| Campo | Tipo | Valor |
|-------|------|-------|
| `id` | string | mesmo ID do documento |
| `concursoId` | string | `receita-federal-2026` |
| `cargo` | string | `Auditor-Fiscal` |
| `nivel` | string | `Superior` |
| `disciplina` | string | `Língua Portuguesa` |
| `tema` | string | `Crase` |
| `ordem` | number | `1` |
| `topicos` | array | `[{ id: "t1", titulo: "...", conteudo: "..." }]` |

> ⚠️ `topicos` é um **array de maps**. No console, adicione como "array", e cada item como "map" com `id`, `titulo`, `conteudo`.

---

## 4. Regras de consistência (o que o app espera)

### 4.1. `cargo` e `nivel` precisam bater

O app filtra perguntas/flashcards/estudos por:

```ts
p.cargo === cargoSelecionado && p.nivel === nivelSelecionado
```

Se o concurso tem `cargos: ["Auditor-Fiscal"]`, **todo conteúdo** precisa ter `cargo: "Auditor-Fiscal"` — caso contrário, não aparece.

**Erros comuns:**

- Espaço no fim: `"Auditor-Fiscal "` ≠ `"Auditor-Fiscal"`
- Acento diferente: `"Técnico"` ≠ `"Tecnico"`
- Caixa diferente: `"auditor-fiscal"` ≠ `"Auditor-Fiscal"`

> Use exatamente os mesmos valores do array `cargos`/`niveis` do concurso.

### 4.2. `disciplina` e `materia`/`tema` são strings livres

Não há validação — mas o relatório agrupa por esses valores. Se você escrever `"Português"` num lugar e `"Língua Portuguesa"` em outro, o relatório vai tratar como **duas disciplinas diferentes**.

**Convenção recomendada:** use o mesmo nome em todos os arquivos da mesma disciplina:

- `"Língua Portuguesa"` (não `"Português"`)
- `"Direito Constitucional"` (não `"Const"`)
- `"Raciocínio Lógico"` (não `"RL"`)

### 4.3. `respostaCorreta` deve ser uma chave de `alternativas`

Se `alternativas` tem `{ A, B, C, D }`, `respostaCorreta` só pode ser `"A"`, `"B"`, `"C"` ou `"D"`. Um `"E"` sem alternativa E quebra o feedback do quiz.

### 4.4. IDs locais únicos dentro do arquivo

Dois itens com o mesmo `id` local (ex.: duas perguntas com `"id": "q1"`) geram o mesmo ID no Firestore — o segundo sobrescreve o primeiro. Use `q1`, `q2`, `q3`... sequencialmente.

---

## 5. Checklist para adicionar conteúdo novo

- [ ] O concurso existe em `concursos` (rodou `yarn seed:concurso` ou cadastrou no console)
- [ ] `cargo` e `nivel` do conteúdo **batem exatamente** com os do concurso
- [ ] `disciplina` e `materia`/`tema` estão padronizados (sem abreviações ou acentos divergentes)
- [ ] `id` local de cada pergunta/flashcard/tópico é único dentro do arquivo
- [ ] `respostaCorreta` é uma chave existente em `alternativas`
- [ ] Rodou `yarn seed:conteudo <concursoId> <disciplina>/<tema>`
- [ ] Abriu o app → `explore` → escolheu o cargo → viu o conteúdo em quiz/flashcards/estudos

---

## 6. Solução de problemas

### "Nenhum estudo disponível para esse filtro"

1. Verifique se o `concursoId` passado no seed bate com o `concursoId` do concurso
2. Verifique se `cargo` e `nivel` do conteúdo batem com os do concurso (**causa mais comum**)
3. Abra o console do Firestore e confirme que os docs da coleção `estudos` têm `concursoId`, `cargo`, `nivel` preenchidos
4. Rode um `console.log` no app para ver os params que chegaram na tela

### "Concurso não encontrado" na `explore`

- O `concursoId` passado pela navegação não existe na coleção `concursos`
- Confirme que o documento tem o campo `id` **dentro** dele (não só como ID do caminho)

### Seed falha com `PERMISSION_DENIED`

- Regras do Firestore estão bloqueando escrita
- Confirme que o login anônimo está ativo: **Authentication → Sign-in method → Anônimo**
- Confirme que as regras permitem `request.auth != null` para escrita

### Seed falha com `NOT_FOUND`

- O Firestore não foi criado no projeto
- Console → Firestore Database → criar banco

### Conteúdo duplicado no app

- Você mudou o `id` local ou `disciplina`/`tema` no JSON e rodou o seed de novo
- Os docs antigos ficaram órfãos — apague no console ou mantenha IDs estáveis

---

## 7. Convenções de nomenclatura

| Campo | Convenção | Exemplo |
|-------|-----------|---------|
| `concursoId` | slug minúsculo com hífen | `receita-federal-2026` |
| `disciplina` | Nome oficial, capitalizado | `Língua Portuguesa` |
| `tema` / `materia` | Nome do tópico, capitalizado | `Compreensão e interpretação de textos` |
| `cargo` | Nome oficial do cargo | `Auditor-Fiscal` |
| `nivel` | `Fundamental`, `Médio`, `Superior` | `Superior` |
| `id` local | Prefixo + número (`q1`, `f1`, `t1`) | `q1` |
| Arquivo JSON | slug do tema | `compreensao-interpretacao.json` |

---

## 8. Referências rápidas

- **Script de concurso:** `scripts/seed-concurso.js`
- **Script de conteúdo:** `scripts/seed-conteudo.js`
- **Helpers:** `scripts/lib/firebase.js`, `scripts/lib/upsert.js`
- **Dados:** `scripts/data/concursos/*.json`, `scripts/data/<disciplina>/*.json`
- **Tipos:** `src/types/database.ts`
- **Serviços de leitura:** `src/services/*Service.ts`

---

## 9. Próximos passos (melhorias no cadastro)

- [ ] `seed-concurso.js` aceitar o ID do concurso como argumento (`yarn seed:concurso policia-federal-2026`)
- [ ] `seed-conteudo.js` aceitar múltiplos arquivos de uma vez (`yarn seed:conteudo receita-federal-2026 portugues/*`)
- [ ] Validação no seed: avisar se `cargo`/`nivel` não existem no concurso
- [ ] Modo `--dry-run` para ver o que seria gravado sem gravar
- [ ] Modo `--clean` para remover docs órfãos de um tema antes de semear
- [ ] Tela `/admin` no app para cadastrar pelo celular (substitui o console)