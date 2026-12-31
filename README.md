# 💰 Home Finance

Aplicação web **mobile-first** para **administração de finanças domésticas**, com interface futurista em neon (cores vibrantes sobre fundo escuro), tipografia moderna (`Orbitron` + `Rajdhani`), ícones representativos (FontAwesome 6) e painéis com rolagem interna controlada para minimizar barras de rolagem.

> Repositório: **https://github.com/fabioklopes/home_finance**

---

## 🖼️ Telas de exemplo

| Login | Dashboard |
| :---: | :---: |
| ![Tela de Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Dashboard (foco em card) | Entradas & Saídas |
| :---: | :---: |
| ![Dashboard Focus](docs/screenshots/dashboard-focus.png) | ![Entradas e Saídas](docs/screenshots/transacoes.png) |

| Contas a Pagar | Orçamentos |
| :---: | :---: |
| ![Contas a Pagar](docs/screenshots/contas.png) | ![Orçamentos](docs/screenshots/orcamentos.png) |

| Configurações (Admin) | |
| :---: | :---: |
| ![Configurações](docs/screenshots/config.png) | |

---

## ✨ Funcionalidades

- **Autenticação segura**
  - Login com usuário e senha.
  - Hash de senhas com **Argon2** (`argon2` npm).
  - Sessões via `express-session` (cookie `httpOnly` e `sameSite=lax`).
- **Usuário administrador padrão (seed automático)**
  - Usuário: `adm`
  - Senha: `Adm@1234`
- **Tela de Configurações (exclusiva para `admin`)**
  - Preferências gerais: nome da aplicação, moeda e cor de destaque.
  - Criação de demais usuários com escolha de perfil (`admin` ou `user`).
  - Atualização de senha de qualquer usuário.
  - Remoção de usuários (impede remover o próprio usuário logado).
- **Dashboard inteligente**
  - KPIs do mês atual: Entradas, Saídas, Saldo, A pagar (pendente) e A receber (pendente).
  - Cards de KPI **clicáveis**, direcionando para a tela do respectivo assunto.
  - **Interação de foco nos cards**: ao posicionar o mouse, focar ou pressionar um card, os demais escurecem ficando em segundo plano e o card ativo recebe um realce mínimo, sem alterar a estrutura do layout.
  - Gráfico de rosca (Chart.js) de gastos por categoria no mês.
  - Lista das próximas contas a vencer e movimentações recentes.
- **Entradas & Saídas (`/transacoes`)**
  - Lançamento de receitas e despesas com categoria, forma de pagamento, data e observações.
  - Filtros rápidos por tipo (Todas / Entradas / Saídas).
  - Exclusão de registros.
- **Contas a Pagar (`/contas`)**
  - Cadastro de contas com descrição, categoria, valor, vencimento e status.
  - Destaque visual para contas **vencidas**.
  - Botão de **pagar** (`✔`) que marca como paga e **gera automaticamente uma saída** no fluxo de caixa.
- **Recebimentos (`/recebimentos`)**
  - Cadastro de **salário a receber** e outras fontes (`salario`, `freelance`, `investimento`, `outro`).
  - Botão de **receber** (`✔`) que marca como recebido e **gera automaticamente uma entrada**.
- **Notas Fiscais (`/notas`)**
  - Registro de número, fornecedor/estabelecimento, data de emissão, categoria, valor total e observações.
  - Ao salvar, lança automaticamente a **saída correspondente** vinculada à nota.
- **Orçamentos (`/orcamentos`)**
  - Definição de limites mensais por categoria de despesa.
  - Cálculo automático do valor gasto no mês/ano selecionado.
  - Barra de progresso neon que fica vermelha quando o limite é estourado.
- **Categorias (`/categorias`)**
  - CRUD de categorias de entrada/saída com **cor** personalizada e **ícone FontAwesome**.
  - Categorias iniciais criadas automaticamente no primeiro start.

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologia |
| :--- | :--- |
| Runtime | Node.js |
| Framework Web | Express (`express`) |
| Template Engine | EJS (`ejs`) |
| Banco de Dados | SQLite via `better-sqlite3` (`database.db`) |
| Criptografia | Argon2 (`argon2`) |
| Sessão | `express-session` |
| Variáveis de ambiente | `dotenv` |
| UI / CSS | HTML5, CSS3, Bootstrap 5.3 |
| Ícones | FontAwesome 6.5 |
| Fontes | Google Fonts (`Orbitron` e `Rajdhani`) |
| Gráficos | Chart.js 4 |

---

## 📁 Estrutura do Projeto

```text
home_finance/
├── database.db                 # Banco SQLite (gerado automaticamente, ignorado pelo Git)
├── db.js                       # Conexão SQLite, DDL das tabelas e seeds (admin + categorias)
├── server.js                   # Servidor Express, rotas e autenticação
├── package.json
├── package-lock.json
├── .gitignore
├── README.md
├── docs/
│   └── screenshots/            # Telas de exemplo usadas neste README
│       ├── login.png
│       ├── dashboard.png
│       ├── dashboard-focus.png
│       ├── transacoes.png
│       ├── contas.png
│       ├── orcamentos.png
│       └── config.png
├── public/
│   ├── css/
│   │   └── style.css           # Tema futurista neon, layout mobile-first e efeitos de foco
│   └── js/
│       └── app.js              # Relógio, menu mobile, gráfico e interação dos cards
└── views/
    ├── login.ejs
    ├── dashboard.ejs
    ├── transacoes.ejs
    ├── contas.ejs
    ├── recebimentos.ejs
    ├── notas.ejs
    ├── orcamentos.ejs
    ├── categorias.ejs
    ├── config.ejs
    └── partials/
        ├── head.ejs            # Sidebar, topbar e cabeçalho HTML
        └── foot.ejs            # Scripts e fechamento HTML
```

---

## 🚀 Como executar localmente

### Pré-requisitos
- **Node.js 18+** instalado (recomendado Node.js 20+).
- **npm**.

### Passo a passo

1. Clone o repositório:
   ```bash
   git clone https://github.com/fabioklopes/home_finance.git
   cd home_finance
   ```

2. Instale as dependências:
   ```bash
   npm install
   ```

3. (Opcional) Configure variáveis de ambiente em um arquivo `.env` na raiz:
   ```env
   PORT=3000
   SESSION_SECRET=troque-este-segredo-por-um-valor-forte
   ```
   > O `better-sqlite3` cria o banco `database.db` automaticamente na primeira execução e faz o seed do admin `adm`/`Adm@1234` (criptografado com Argon2) e das categorias padrão.

4. Inicie o servidor:
   ```bash
   npm start
   ```

5. Acesse no navegador:
   ```text
   http://localhost:3000
   ```
   - **Usuário:** `adm`
   - **Senha:** `Adm@1234`

---

## 🗄️ Modelo de Banco de Dados (SQLite)

O banco utiliza `WAL` e `FOREIGN_KEYS=ON`. Principais tabelas criadas em `db.js`:

- **`users`**: `id`, `username` (único), `password_hash`, `name`, `role`, `created_at`
- **`categories`**: `id`, `name`, `type` (`saida`/`entrada`), `color`, `icon`
- **`accounts_payable`**: `id`, `description`, `category_id` (FK), `amount`, `due_date`, `status` (`pendente`/`pago`), `notes`, `created_at`
- **`income_sources`**: `id`, `name`, `type`, `amount`, `expected_date`, `status` (`pendente`/`recebido`), `notes`
- **`invoices`**: `id`, `number`, `supplier`, `issue_date`, `total`, `category_id` (FK), `notes`, `created_at`
- **`transactions`**: `id`, `type` (`entrada`/`saida`), `description`, `category_id` (FK), `amount`, `date`, `payment_method`, `notes`, `invoice_id` (FK), `created_at`
- **`budgets`**: `id`, `category_id` (FK), `month`, `year`, `limit_amount` (único por categoria/mês/ano)
- **`settings`**: `key` (PK), `value` (`app_name`, `currency`, `theme_accent`)

---

## 🗺️ Rotas Principais

| Rota | Método(s) | Permissão | Descrição |
| :--- | :--- | :--- | :--- |
| `/login` | GET, POST | Público | Tela e autenticação de login |
| `/logout` | GET | Logado | Encerra a sessão |
| `/` | GET | Logado | Dashboard |
| `/transacoes` | GET, POST | Logado | Listagem e criação de entradas/saídas |
| `/transacoes/:id/delete` | POST | Logado | Exclui movimentação |
| `/contas` | GET, POST | Logado | Contas a pagar |
| `/contas/:id/pagar` | POST | Logado | Marca conta como paga e gera saída |
| `/recebimentos` | GET, POST | Logado | Salário e outras fontes de entrada |
| `/recebimentos/:id/receber` | POST | Logado | Marca como recebido e gera entrada |
| `/notas` | GET, POST | Logado | Notas fiscais (geram saída automaticamente) |
| `/orcamentos` | GET, POST | Logado | Orçamentos mensais por categoria |
| `/categorias` | GET, POST | Logado | Categorias de gastos e recebimentos |
| `/config` | GET | Admin | Preferências e gerenciamento de usuários |

---

## 📱 Responsividade & Layout

- Desktop utiliza layout fixo em tela cheia (`100vh`) com sidebar lateral e rolagem interna nos painéis de listas, evitando excesso de barras de rolagem.
- Em telas menores (`≤ 900px`) a navegação vira **drawer lateral** acionado por botão hamburger.
- Os cards de KPI do Dashboard são links funcionais e apresentam o efeito de foco/dimming sem deslocar os elementos da página.

---

## 🔐 Segurança

- Senhas nunca são armazenadas em texto puro — apenas hash **Argon2** com sal automático.
- Validação de senha no login via `argon2.verify`.
- Middleware `requireAuth` protege todas as páginas internas e `requireAdmin` protege `/config`.
- **Recomendação:** altere a senha padrão do usuário `adm` no primeiro acesso pelo painel **Configurações**.

---

## 📄 Licença

Projeto desenvolvido para uso pessoal/familiar de controle financeiro doméstico.
