# Flash Concurseiro 🎯

App mobile (Expo + React Native + Firebase) para estudar para concursos públicos com:

- **Quiz** — perguntas de múltipla escolha com feedback imediato e explicação
- **Flashcards** — frente/verso para revisão rápida
- **Estudos Avulsos** — leitura de conteúdo teórico organizado por disciplina › tema › tópicos
- **Relatório de desempenho** — taxa de acerto por disciplina/matéria, sugestão de foco e exportação em PDF

> Projeto pessoal e de portfólio. Não é um produto comercial.

---

## 📱 Stack

- **Expo SDK 52+** com **Nova Arquitetura**
- **Expo Router** (file-based routing em `src/app`)
- **TypeScript**
- **Firebase** (Firestore + Auth anônimo)
- **expo-print** + **expo-sharing** (geração e compartilhamento de PDF)
- **expo-file-system** (nova API `File` / `Paths`)
- **AsyncStorage** (persistência local de respostas — planejado)

---

## 🚀 Setup

### 1. Pré-requisitos

- Node 18+
- Yarn (ou npm)
- Conta no [Firebase Console](https://console.firebase.google.com/)
- Expo Go no celular **ou** emulador Android/iOS

### 2. Instalar dependências

```bash
yarn install
```

### 3. Configurar variáveis de ambiente

Crie um `.env` na raiz do projeto com as credenciais do seu projeto Firebase (Console → Configurações do projeto → Seus apps → Configuração do SDK):

```env
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=seu-projeto
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=seu-projeto.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=...
```

> O `.env` está no `.gitignore` — nunca commite suas credenciais.

### 4. Configurar o Firebase

No console do Firebase:

1. **Firestore Database** → criar banco (modo produção ou teste)
2. **Authentication** → Sign-in method → ativar **Anônimo**
3. **Regras do Firestore** — para desenvolvimento, use temporariamente:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

> ⚠️ **Importante:** essas regras são para desenvolvimento. Antes de qualquer uso real, feche a escrita (ver seção "Segurança").

### 5. Rodar o app

```bash
yarn start
```

Ou direto em uma plataforma:

```bash
yarn android
yarn ios
yarn web
```

---

## 📂 Estrutura do projeto

```
flash-concurseiro/
├── scripts/
│   ├── data/
│   │   ├── concursos/
│   │   │   └── receita-federal-2026.json
│   │   └── portugues/
│   │       ├── compreensao-interpretacao.json
│   │       └── tipos-organizacao-textual.json
│   ├── lib/
│   │   ├── firebase.js        # init + login anônimo
│   │   └── upsert.js          # slug, makeId, upsertMany
│   ├── seed-concurso.js       # cadastra/atualiza concurso
│   └── seed-conteudo.js       # cadastra conteúdo (perguntas, flashcards, estudos)
├── src/
│   ├── app/                   # rotas (Expo Router)
│   │   ├── _layout.tsx
│   │   ├── index.tsx          # lista de concursos
│   │   ├── explore.tsx        # menu do concurso (cargo, quiz, flashcards, estudos)
│   │   ├── quiz.tsx           # tela de quiz
│   │   ├── flashcards.tsx     # tela de flashcards
│   │   ├── estudos.tsx        # leitor hierárquico de estudos
│   │   └── relatorio.tsx      # relatório de desempenho
│   ├── components/            # componentes reutilizáveis
│   ├── constants/
│   │   └── theme.ts           # cores (light/dark), spacing, fontes
│   ├── firebase/
│   │   └── config.ts          # init do app Firebase (SDK web)
│   ├── services/
│   │   ├── concursoService.ts
│   │   ├── perguntaService.ts
│   │   ├── flashcardService.ts
│   │   ├── estudoService.ts
│   │   └── estatisticasService.ts
│   └── types/
│       └── database.ts        # Concurso, Pergunta, Flashcard, Estudo, RespostaUsuario...
├── .env                       # não commitado
├── app.json
├── package.json
└── tsconfig.json
```

---

## 🗄️ Modelo de dados (Firestore)

### Coleção `concursos`

```ts
{
  id: string;            // ex.: "receita-federal-2026"
  nome: string;          // "Receita Federal do Brasil 2026"
  ano: number;
  aberto: boolean;
  descricao: string;
  cargos: string[];      // ["Auditor-Fiscal"]
  niveis: string[];      // ["Superior"]
  createdAt: string;     // ISO 8601
}
```

### Coleção `perguntas`

```ts
{
  id: string;            // determinístico (slug)
  concursoId: string;
  cargo: string;
  nivel: string;
  disciplina: string;    // "Língua Portuguesa"
  materia: string;       // "Compreensão e interpretação de textos"
  enunciado: string;
  alternativas: { A: string; B: string; C: string; D: string; E?: string };
  respostaCorreta: "A" | "B" | "C" | "D" | "E";
  explicacao?: string;
}
```

### Coleção `flashcards`

```ts
{
  id: string;
  concursoId: string;
  cargo: string;
  nivel: string;
  disciplina: string;
  materia: string;
  frente: string;
  verso: string;
}
```

### Coleção `estudos` (1 doc por tema)

```ts
{
  id: string;
  concursoId: string;
  cargo: string;
  nivel: string;
  disciplina: string;
  tema: string;
  ordem: number;
  topicos: { id: string; titulo: string; conteudo: string }[];
}
```

> **Por que `disciplina` e `materia` separados?** Permite relatório agregado por macro (disciplina) e micro (matéria). Ex.: "Língua Portuguesa" (macro) → "Crase", "Concordância" (micro).

---

## 🌱 Seed de dados

O projeto usa scripts Node que leem arquivos JSON e fazem **upsert idempotente** no Firestore — rodar várias vezes não duplica nada (IDs determinísticos por slug + `merge: true`).

### Cadastrar/atualizar um concurso

```bash
yarn seed:concurso
```

Lê `scripts/data/concursos/receita-federal-2026.json` e grava na coleção `concursos`. O `id` do JSON vira o **document ID** no Firestore.

### Cadastrar conteúdo de uma disciplina/tema

```bash
yarn seed:conteudo <concursoId> <caminho-relativo>
```

Exemplos:

```bash
yarn seed:conteudo receita-federal-2026 portugues/compreensao-interpretacao
yarn seed:conteudo receita-federal-2026 portugues/tipos-organizacao-textual
```

O caminho é relativo a `scripts/data/` e **sem `.json`**. O script grava:

- `perguntas` → cada pergunta do JSON
- `flashcards` → cada flashcard do JSON
- `estudos` → cada tema do JSON (com array de tópicos)

### Estrutura de um JSON de conteúdo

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
      "enunciado": "...",
      "alternativas": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "respostaCorreta": "B",
      "explicacao": "..."
    }
  ],
  "flashcards": [
    {
      "id": "f1",
      "cargo": "Auditor-Fiscal",
      "nivel": "Superior",
      "frente": "...",
      "verso": "..."
    }
  ],
  "estudos": [
    {
      "cargo": "Auditor-Fiscal",
      "nivel": "Superior",
      "topicos": [
        { "id": "t1", "titulo": "...", "conteudo": "..." }
      ]
    }
  ]
}
```

> Cada `id` local (`q1`, `f1`, `t1`) é combinado com `concursoId + disciplina + tema` para gerar o **ID determinístico** no Firestore (`makeId`). Isso permite atualizar um item sem duplicar.

### Adicionar uma nova disciplina/tema

1. Crie o JSON em `scripts/data/<disciplina>/<tema>.json`
2. Rode `yarn seed:conteudo <concursoId> <disciplina>/<tema>`

Exemplo: `scripts/data/direito-penal/furto.json` → `yarn seed:conteudo receita-federal-2026 direito-penal/furto`.

---

## 🧭 Rotas do app

| Rota | Arquivo | Descrição |
|------|---------|-----------|
| `/` | `index.tsx` | Lista de concursos cadastrados + botão "Relatório" |
| `/explore?concursoId=...` | `explore.tsx` | Menu do concurso: escolha de cargo, iniciar quiz, flashcards, estudos avulsos, ver relatório |
| `/quiz?perguntaId=...` | `quiz.tsx` | Tela de quiz com alternativas, feedback e explicação |
| `/flashcards?concursoId=&cargo=&nivel=` | `flashcards.tsx` | Fluxo de flashcards (frente/verso) |
| `/estudos?concursoId=&cargo=&nivel=` | `estudos.tsx` | Leitor hierárquico: disciplinas → temas → tópicos → conteúdo |
| `/relatorio` | `relatorio.tsx` | Relatório de desempenho (por disciplina e matéria) + exportação PDF |

### Fluxo principal

```
index (lista de concursos)
  └── explore (menu do concurso)
        ├── Quiz         → perguntas filtradas por cargo/nível
        ├── Flashcards   → frente/verso
        ├── Estudos      → disciplinas → temas → tópicos
        └── Relatório    → desempenho + PDF
```

---

## 📊 Relatório de desempenho

Gerado ao final do quiz (ou a qualquer momento via botão "Ver relatório"). Inclui:

- **Resumo**: total, acertos, erros, nota geral (0–1)
- **Gráficos de barras horizontais** por disciplina e por matéria (taxa de acerto com cor semântica: verde ≥ 0.8, amarelo 0.5–0.8, vermelho < 0.5)
- **Sugestão de estudo**: matérias ordenadas por pior taxa, com prioridade (`erros/total × 100`) e recomendação textual
- **Estudo por peso**: matérias ordenadas por peso do erro (errar mais = topo)
- **Distribuição de notas (0–1)**: geral, por disciplina e por matéria, com corte em 0.8 (excelente)
- **Exportação em PDF** via `expo-print` + `expo-sharing` — abre o share sheet nativo (salvar em Arquivos, WhatsApp, e-mail, etc.)
- **Cabeçalho do PDF**: nome do concurso, cargo e nível selecionados

---

## 🔒 Segurança (antes de publicar)

Para fins de desenvolvimento, as regras do Firestore estão abertas para usuários autenticados (`request.auth != null`), e o app usa **Auth anônimo**. Antes de qualquer uso público:

1. **Fechar escrita** nas coleções de conteúdo (`concursos`, `perguntas`, `flashcards`, `estudos`) — apenas admin (custom claim) deve escrever:

```
match /concursos/{id}    { allow read: if true; allow write: if request.auth.token.admin == true; }
match /perguntas/{id}    { allow read: if true; allow write: if request.auth.token.admin == true; }
match /flashcards/{id}   { allow read: if true; allow write: if request.auth.token.admin == true; }
match /estudos/{id}      { allow read: if true; allow write: if request.auth.token.admin == true; }
```

2. **Respostas do usuário** (`respostas` — se migrar do AsyncStorage para Firestore): cada usuário só lê/escreve as próprias:

```
match /respostas/{id} {
  allow read, write: if request.auth != null && request.auth.uid == resource.data.uid;
}
```

3. **Migrar Auth anônimo para login real** (e-mail/senha ou Google) para que o histórico acompanhe o usuário entre dispositivos.

4. **Remover `scripts/serviceAccountKey.json`** (se ainda existir) — nunca commitar credenciais de service account.

---

## 🗺️ Roadmap

### ✅ Concluído (MVP)

- [x] Cadastro de concursos com cargos e níveis
- [x] Coleções separadas: `concursos`, `perguntas`, `flashcards`, `estudos`
- [x] Quiz com feedback imediato e explicação
- [x] Flashcards frente/verso
- [x] Estudos avulsos hierárquicos (disciplina → tema → tópico)
- [x] Relatório de desempenho com gráficos, sugestões e PDF
- [x] Seed idempotente via JSON (disciplinas/temas separados)
- [x] Tema light/dark seguindo o sistema

### 🚧 Próximo

- [ ] Persistir respostas no AsyncStorage (relatório global entre sessões)
- [ ] Link direto do relatório → estudo da matéria com pior nota
- [ ] Botão "Refazer só as erradas"
- [ ] Tela `/admin` para cadastrar concurso/pergunta/estudo pelo app
- [ ] Markdown no conteúdo dos estudos (`react-native-markdown-display`)

### 🔮 Futuro

- [ ] Modo simulado (N perguntas aleatórias + timer + nota final)
- [ ] Revisão espaçada (SRS) com algoritmo Leitner simples
- [ ] Autenticação real (e-mail/senha ou Google) + regras de segurança fechadas
- [ ] Estatísticas históricas (evolução da nota ao longo do tempo)
- [ ] Busca global em perguntas e estudos
- [ ] Build EAS + distribuição interna (TestFlight / Play Console)
- [ ] Gamificação leve (streak, meta diária)

---

## 🧪 Desenvolvimento

### Comandos úteis

```bash
yarn start                          # inicia o Expo
yarn android                        # roda no emulador Android
yarn ios                            # roda no simulador iOS
yarn web                            # roda no navegador
yarn seed:concurso                  # cadastra/atualiza o concurso
yarn seed:conteudo <id> <path>      # cadastra conteúdo de uma disciplina/tema
```

### Convenções

- **TypeScript estrito** — tipos em `src/types/database.ts`
- **Tema** — cores, spacing e fontes em `src/constants/theme.ts` (suporta light/dark)
- **IDs determinísticos** — todo conteúdo semeado usa `makeId(concursoId, disciplina, tema, tipo, idLocal)` para permitir upsert sem duplicar
- **Filtros em memória** — para evitar índices compostos no Firestore, as queries filtram apenas por `concursoId` e o restante (cargo/nível) é filtrado no JS

### Adicionando um novo tema de estudo

1. Crie `scripts/data/<disciplina>/<tema>.json` seguindo o formato acima
2. Rode `yarn seed:conteudo <concursoId> <disciplina>/<tema>`
3. Abra o app → explore → escolha cargo → Estudos Avulsos / Quiz / Flashcards

---

## 📚 Referências

- [Expo Documentation](https://docs.expo.dev/)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [Firebase Firestore](https://firebase.google.com/docs/firestore)
- [expo-print](https://docs.expo.dev/versions/latest/sdk/print/)
- [expo-sharing](https://docs.expo.dev/versions/latest/sdk/sharing/)
- [expo-file-system](https://docs.expo.dev/versions/latest/sdk/filesystem/)

---

## 📄 Licença

Projeto pessoal e de portfólio. Uso livre para fins de estudo.

## 🌱 Seed de dados

> 📖 Guia completo de cadastro (scripts + console + regras): [`docs/CADASTRO.md`](docs/CADASTRO.md)