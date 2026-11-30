# Parte da Maria Rita: base e cadastros

Guia do que foi feito e do que saber explicar na apresentação.

## O que esta parte entrega

- Estrutura do projeto React + Vite, rotas e menu lateral.
- Cliente da API (`src/api/`) usado por todas as telas, inclusive as da Clarisse e da Brenda.
- Listagem, busca, ordenação, paginação, cadastro, edição e exclusão de **unidades
  acadêmicas, departamentos, cursos, alunos e professores**.
- Filtros por unidade (departamentos), curso (alunos) e departamento (professores).
- Aviso de **exclusão em cascata** antes de apagar.
- Extra: **tela de detalhe de aluno e de professor** com os TCCs relacionados
  (no professor, aparece o papel em cada TCC: orientador, coorientador, banca).

Para as colegas: `tccsApi` em `src/api/services.js` já tem `alterarStatus` (PATCH com JSON),
`createWithFile` e `updateWithFile` (FormData com barra de progresso) e `estatisticas`.
`useReferenceData()` entrega as listas de alunos e professores prontas para os `<select>` do TCC.

## Roteiro de teste (antes de apresentar)

1. `python load.py` e `python manage.py runserver` no backend; `npm run dev` no front.
2. Alunos: digitar "maria" na busca → a aba Rede do navegador mostra **uma** chamada `?search=maria`.
3. Departamentos: buscar "computacao" (sem acento) → acha "Computação Aplicada" e "Ciência da Computação".
4. Cursos: cadastrar com sigla `BCC` → erro "já existe" aparece embaixo do campo Sigla.
5. Editar um curso e conferir em http://127.0.0.1:8000/api/cursos/.
6. Unidades: clicar Excluir no ICET → aviso mostra quantos departamentos, professores e TCCs vão junto.
   (Cancelar! Ou rodar `python load.py` de novo depois.)
7. Clicar no nome de um professor → detalhe com os TCCs e o papel dele em cada um.

## O que saber explicar

**Como o front conversa com a API.** Toda requisição passa por `src/api/client.js`.
A função `request` monta a URL, envia JSON (ou FormData, no caso do PDF) com `fetch`
e, se a resposta não for 2xx, transforma o erro do DRF em um `ApiError` com
`status`, `message` e `fieldErrors`. As telas nunca chamam `fetch` direto; usam os
serviços de `services.js` (`alunosApi.list({ search })`, `cursosApi.create(dados)`...).

**Por que as URLs terminam com `/`.** O `DefaultRouter` do DRF registra as rotas com
barra final (`/api/alunos/`). Sem a barra, o Django responde com redirecionamento 301.
No GET o navegador segue o redirecionamento, mas em POST/PUT/PATCH/DELETE o Django
não consegue redirecionar mantendo o corpo e devolve erro 500. Por isso `buildUrl`
sempre acrescenta a barra.

**Busca pelo servidor x busca no navegador.** No `views.py` do professor, só
`AlunoViewSet` (`nome`, `matricula`), `ProfessorViewSet` (`nome`) e `TCCViewSet`
têm `search_fields`. Para eles a busca vai para a API com `?search=` (o banco filtra
e só volta o que interessa). Unidades, departamentos e cursos não têm busca no backend,
então a lista inteira é carregada e filtrada no navegador (`filterRows` em
`entities.js`), ignorando acentos e maiúsculas. São poucos registros, então é rápido.
Isso fica configurado em `searchMode: 'server' | 'client'` de cada entidade.

**Como `entities.js` gera 5 telas com uma página só.** Cada entidade é um objeto com
`columns` (o que aparece na tabela), `fields` (o formulário), `searchMode`, `filters`
e o serviço da API. `EntityPage.jsx` lê esse objeto e monta tudo. Para mostrar um
campo novo, basta acrescentar uma linha no array. As chaves estrangeiras chegam como
número (`aluno.curso = 3`); a coluna usa `value: (row, ref) => ...` para mostrar o nome,
buscando no `ReferenceDataContext`.

**`useAsync`.** Hook que executa uma chamada assíncrona e devolve
`{ data, loading, error, reload }`. Ele roda de novo quando as dependências mudam
(ex.: o termo de busca), cancela a requisição anterior com `AbortController` (uma
resposta atrasada nunca sobrescreve a mais nova) e mantém os dados antigos na tela
enquanto carrega, para a tabela não piscar.

**Debounce da busca.** `useDebounce(valor, 350)` só devolve o valor depois de 350 ms
sem mudança. Digitar "maria" faz **1** requisição em vez de 5.

**Exclusão em cascata.** No `models.py`, as chaves estrangeiras usam
`on_delete=CASCADE`: apagar uma unidade apaga os departamentos dela, que apagam os
professores, que apagam os TCCs em que eles são orientador, presidente ou membro
da banca (o coorientador usa `SET_NULL`, então o TCC só fica sem coorientador).
Antes de excluir, `computeImpact` calcula isso e o diálogo mostra o aviso.

**Erros de validação no campo certo.** O DRF devolve `{"sigla": ["... já existe."]}`.
O `ApiError` guarda isso em `fieldErrors`, e o `EntityForm` mostra cada mensagem
embaixo do campo correspondente.
