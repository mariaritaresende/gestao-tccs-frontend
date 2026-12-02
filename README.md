# Gestão de TCCs: Front-end (React + Vite)

Trabalho Prático 2 de GAC116 (Programação Web, UFLA). Front-end que consome a API
Django REST do professor: [ufla-prog-web/projeto-gestao-tccs](https://github.com/ufla-prog-web/projeto-gestao-tccs).

Grupo: Maria Rita, Clarisse e Brenda.

## Como rodar

**1. Backend** (em um terminal, com Python 3.12 ou mais novo):

```bash
git clone https://github.com/ufla-prog-web/projeto-gestao-tccs.git
cd projeto-gestao-tccs
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations core
python manage.py migrate
python load.py                  # popula com dados de exemplo
python manage.py runserver      # http://127.0.0.1:8000/api/
```

No Windows, use `python` no lugar de `python3`.

**2. Front-end** (em outro terminal, nesta pasta, com Node 18 ou mais novo):

```bash
npm install
npm run dev                     # http://localhost:5173
```

Se a API estiver em outro endereço, copie `.env.example` para `.env` e ajuste `VITE_API_URL`.

## Estrutura

```
src/
  api/            client.js (HTTP + erros), services.js (um serviço por recurso)
  context/        ReferenceData.jsx (listas compartilhadas: cursos, departamentos...)
  hooks/          useAsync.js, useDebounce.js, useTheme.js (tema claro/escuro)
  pages/          entities.js (configuração das 5 entidades), EntityPage.jsx,
                  EntityDetail.jsx (aluno/professor + TCCs relacionados),
                  Dashboard.jsx (indicadores e gráficos),
                  TccList.jsx, TccForm.jsx, TccDetail.jsx (TCCs: lista, cadastro, status e PDF)
  components/     DataTable, SearchInput, Modal, ConfirmDialog, Field, EntityForm,
                  Layout, Icon, States, ToastContext,
                  StatusChanger, StatusBadge, FileDropzone, PdfViewerModal
    charts/       DonutChart, BarChart, ColumnChart (SVG puro, sem biblioteca)
  constants.js    status, tipos, idiomas e semestres (choices do models.py)
  utils/          text.js, files.js (download do PDF como Blob)
  styles/         global.css, tcc.css
  router.jsx, routes.jsx, App.jsx, main.jsx
```

## Divisão

| Parte | Quem | Status |
|---|---|---|
| Base, API, rotas e cadastros (unidades, departamentos, cursos, alunos, professores) | Maria Rita | pronto |
| TCCs: listagem, cadastro, status, PDF | Clarisse | pronto |
| Dashboard, tema, responsividade, entrega | Brenda | pronto |

## Cadastros

- As 5 entidades auxiliares usam uma única página (`EntityPage.jsx`), montada a partir da
  configuração em `entities.js`: colunas, campos do formulário, filtros e tipo de busca.
- Alunos e professores são buscados pela API (`?search=`); unidades, departamentos e cursos
  são filtrados no navegador, porque o backend não tem busca nessas rotas.
- Antes de excluir, a tela avisa o que mais será apagado em cascata.

## TCCs e PDF

- `/tccs`: busca por título e resumo (pela API), filtros por tipo, semestre, idioma e status,
  ordenação e troca de status direto na tabela.
- O status é alterado com `PATCH` enviando só `{ status }` em JSON, sem reenviar o PDF.
- O cadastro e a edição enviam `multipart/form-data` (FormData), com barra de progresso no
  upload do PDF. Só arquivos PDF são aceitos.
- O PDF é baixado como Blob para poder ser exibido dentro da página, porque o Django envia
  `X-Frame-Options: DENY`.

## Dashboard e tema

- A rota `/` mostra o Dashboard, alimentado por `GET /api/tccs/estatisticas/`
  (`tccsApi.estatisticas()`). Cada dicionário `por_*` vira um gráfico: rosca (status, tipo),
  colunas (semestre) e barras (curso, orientador, departamento). Os gráficos são SVG puro,
  em `src/components/charts/`.
- O botão no fim do menu lateral (e na barra superior, no celular) alterna entre tema claro e
  escuro. A escolha fica salva no navegador. O tema é feito só com variáveis CSS
  (`:root[data-theme='dark']` em `src/styles/global.css`).
- Abaixo de 860 px o menu vira gaveta, as tabelas viram cartões e os gráficos ficam em uma coluna.
