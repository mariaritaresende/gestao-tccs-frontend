# Gestão de TCCs: Front-end (React + Vite)

Trabalho Prático 2 de GAC116 (Programação Web, UFLA). Front-end que consome a API
Django REST do professor: [ufla-prog-web/projeto-gestao-tccs](https://github.com/ufla-prog-web/projeto-gestao-tccs).

Grupo: Maria Rita, Clarisse e Brenda.

## Como rodar

**1. Backend** (em outro terminal, na pasta do projeto do professor):

```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations core
python manage.py migrate
python load.py                  # popula com dados de exemplo
python manage.py runserver      # http://127.0.0.1:8000/api/
```

**2. Front-end** (nesta pasta, com Node 18 ou mais novo):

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
                  Dashboard.jsx (indicadores e gráficos)
  components/     DataTable, SearchInput, Modal, ConfirmDialog, Field, EntityForm,
                  Layout, Icon, States, ToastContext
    charts/       DonutChart, BarChart, ColumnChart (SVG puro, sem biblioteca)
  styles/         global.css
  router.jsx, routes.jsx, App.jsx, main.jsx
```

## Divisão

| Parte | Quem | Status |
|---|---|---|
| Base, API, rotas e cadastros (unidades, departamentos, cursos, alunos, professores) | Maria Rita | pronto |
| TCCs: listagem, cadastro, status, PDF | Clarisse | a fazer (rotas `/tccs` em `routes.jsx`) |
| Dashboard, tema, responsividade, entrega | Brenda | pronto |

## Dashboard e tema

- A rota `/` mostra o Dashboard, alimentado por `GET /api/tccs/estatisticas/`
  (`tccsApi.estatisticas()`). Cada dicionário `por_*` vira um gráfico: rosca (status, tipo),
  colunas (semestre) e barras (curso, orientador, departamento). Os gráficos são SVG puro,
  em `src/components/charts/`.
- O botão no fim do menu lateral (e na barra superior, no celular) alterna entre tema claro e
  escuro. A escolha fica salva no navegador. O tema é feito só com variáveis CSS
  (`:root[data-theme='dark']` em `src/styles/global.css`).
- Abaixo de 860 px o menu vira gaveta, as tabelas viram cartões e os gráficos ficam em uma coluna.
