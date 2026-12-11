# OpenHealth — Sistema de Prontuários Médicos

O **OpenHealth** é uma aplicação web desenvolvida como trabalho acadêmico para a disciplina de **Desenvolvimento de Softwares**, do curso de **Ciência da Computação** da **Universidade Federal de Pelotas (UFPel)**.

O sistema simula uma rede unificada de saúde para gerenciamento de prontuários eletrônicos e atendimentos multi-institucionais, colocando o paciente no controle do consentimento para compartilhamento dos seus dados clínicos entre diferentes instituições.

> **Aviso de escopo:** Este é um projeto acadêmico projetado para execução e demonstração em ambiente local (`localhost`), utilizando dados fictícios. Não possui hospedagem em produção e não deve ser utilizado com dados reais de pacientes.

---

## Equipe

- **Iago Kainan Bubolz Braatz**
- **Kévin Rehbein**
- **Lucas Paganini Stein**
- **Nicolas Mattozo Ciriaco**
- **Pedro Vergara Mota**

---

## 1. Tecnologias Utilizadas

### Backend
- **Java 21 (LTS)**
- **Spring Boot 4.1.2** (Web MVC, Data JPA / Hibernate, Security, Validation)
- **Spring Security + OAuth2 Resource Server** com autenticação stateless via **JWT (HS256)**
- **BCrypt** para hash criptográfico de senhas e códigos temporários
- **Flyway** para versionamento e migração automática do banco de dados
- **PostgreSQL JDBC Driver**, **Lombok** e **Maven Wrapper (`mvnw` / `mvnw.cmd`)**
- **JUnit 5** e **Mockito** para testes automatizados

### Frontend
- **React 19** e **TypeScript 5.9**
- **Vite 6** (servidor de desenvolvimento com proxy `/api` e build de produção)
- **React Router 7**
- CSS modular próprio (`frontend/src/estilos.css`)
- **Vitest**, **Testing Library** e **jsdom** para testes automatizados

### Banco de Dados
- **PostgreSQL** (testado com PostgreSQL 18)
- Migrações SQL versionadas (`V1` a `V5`) em `src/main/resources/db/migration/`

---

## 2. Funcionalidades Implementadas

### Autenticação, Segurança e Recuperação de Conta
- **Login unificado:** profissionais e administradores entram por e-mail; pacientes podem entrar por e-mail ou CPF.
- **Troca obrigatória de senha:** usuários recém-cadastrados recebem senha temporária e são redirecionados para definição de senha definitiva no primeiro acesso.
- **Proteção contra força bruta com CAPTCHA nativo:** após **5 tentativas incorretas** em uma janela de 15 minutos, o backend passa a exigir a resolução de um CAPTCHA em imagem PNG (gerado nativamente em Java via `BufferedImage`/`Graphics2D`, enviado em Base64 com desafio de uso único e validade de 5 minutos).
- **Recuperação de senha (*Esqueceu sua senha?*):** fluxo em duas etapas com geração de código numérico temporário de **6 dígitos** armazenado em memória (hash BCrypt, validade de 10 minutos, uso único, limite de 5 tentativas erradas no código e cooldown de 60 segundos). Por rodar apenas em `localhost`, o envio de e-mail é simulado no log do console do backend.

### Perfis de Acesso (RBAC)

| Perfil | Responsabilidades principais |
|---|---|
| **Administrador do sistema** | Cadastro e inativação/reativação de instituições e departamentos; consulta global da auditoria. |
| **Administrador da instituição** | Gestão de usuários, papéis e lotação por departamento na sua instituição; auditoria local. |
| **Recepcionista** | Cadastro e consulta de pacientes, solicitação de acesso entre instituições, abertura e cancelamento de atendimentos. |
| **Enfermeiro** | Registro de triagem (classificação de risco e sintomas), dados clínicos, lançamento de resultados de exames e cancelamento de atendimentos. |
| **Médico** | Início e finalização de atendimentos, diagnósticos (CID), prescrições, requisições/resultados de exames, consulta de histórico e cancelamento. |
| **Paciente** | Visualização do próprio histórico clínico, prescrições, exames, trilha de quem acessou seus dados e aprovação/negação/revogação de acesso. |

### Administração e Padronização
- **Validação oficial de documentos:** algoritmo Módulo 11 da Receita Federal para CPF e CNPJ (incluindo suporte ao formato alfanumérico da IN RFB 2.229/2024).
- **Especialidades e áreas de atuação médica:** campo pesquisável (autocomplete agrupado e tolerante a acentos) com a lista oficial de **55 especialidades médicas** e **64 áreas de atuação médica**, validado tanto no frontend quanto no servidor.
- **Múltiplos vínculos:** um mesmo profissional (médico ou enfermeiro) ou usuário pode atuar em mais de uma instituição.

### Recepção, Atendimento e Privacidade (LGPD)
- **Escopo institucional na busca de pacientes:**
  - Busca por **nome** retorna apenas pacientes com atendimento efetivo (não cancelado) ou solicitação de acesso aprovada naquela instituição.
  - Busca por **CPF completo** localiza cadastros na rede (evitando duplicidade), porém **mascara e-mail, telefone e endereço** e oculta a edição de contato caso não haja vínculo ativo na instituição (inclusive após revogação sem atendimento prévio).
- **Ciclo de vida do atendimento:** estados `ABERTO`, `EM_ANDAMENTO`, `FINALIZADO` e `CANCELADO`, com filtro no banco de dados e índice único parcial no PostgreSQL (`uq_atendimento_aberto`) impedindo dois atendimentos ativos simultâneos para o mesmo paciente na mesma unidade.
- **Cancelamento de atendimento:** recepcionistas, médicos e enfermeiros podem cancelar atendimentos `ABERTO` ou `EM_ANDAMENTO`, liberando o paciente para novos atendimentos.

### Área Clínica, Consentimento e Auditoria
- **Linha do tempo clínica:** triagem, dados clínicos, diagnósticos, prescrições e exames versionados.
- **Controle de visibilidade:** cada registro clínico possui a marcação `visivel_ao_paciente`, permitindo restringir anotações técnicas apenas aos profissionais.
- **Consentimento (LGPD):** instituições só acessam histórico clínico de outras unidades mediante solicitação explícita (`PENDENTE`, `APROVADA`, `NEGADA`, `REVOGADA`). Ao revogar, o acesso cruzado é encerrado imediatamente.
- **Auditoria:** ações sensíveis são registradas por interceptor (`@Auditar`) na tabela `log_auditoria` com contexto em `JSONB`, protegida por trigger no banco (`V4__auditoria.sql`) contra `UPDATE` e `DELETE`.

---

## 3. Organização do Projeto

```text
OpenHealth/
├── .mvn/wrapper/
├── src/
│   ├── main/
│   │   ├── java/com/example/sistema_prontuarios/
│   │   │   ├── audit/          # Anotação @Auditar, interceptor e consulta de logs
│   │   │   ├── config/         # SecurityConfig (JWT/CORS), WebConfig e AdminInicial
│   │   │   ├── domain/         # Entidades JPA e enums de status/papéis
│   │   │   ├── repository/     # Repositórios Spring Data JPA
│   │   │   ├── security/       # JwtService, CaptchaService, TentativasLoginService, RecuperacaoSenhaService
│   │   │   ├── service/        # Regras de negócio
│   │   │   ├── util/           # Validadores de CPF, CNPJ e lista oficial de especialidades
│   │   │   └── web/            # Controllers REST, DTOs e ApiExceptionHandler
│   │   └── resources/
│   │       ├── application.properties
│   │       └── db/migration/   # Migrações Flyway (V1 a V5)
│   └── test/                   # Testes unitários e de contexto do backend
├── frontend/
│   ├── public/
│   └── src/
│       ├── api/                # Cliente HTTP, tipos e endpoints
│       ├── auth/               # AuthContext e regras de permissões/menu
│       ├── components/         # Campos, modais, selos, tabela e linha do tempo
│       ├── pages/              # Telas por perfil (admin, recepção, clínica, paciente, auth)
│       ├── test/               # Configuração e testes Vitest
│       └── utils/              # Formatação, rótulos, especialidades e hooks
├── local.properties.example    # Modelo de configuração local (não versionado)
├── testar-*.ps1                # Scripts PowerShell de teste de fluxo da API
├── mvnw / mvnw.cmd
└── pom.xml
```

---

## 4. Pré-requisitos

Instale na máquina antes de executar:

- **JDK 21** (`java` e `javac` no `PATH`)
- **Node.js 20.16+** e `npm`
- **PostgreSQL** em execução na porta `5432`

Conferência rápida no PowerShell:

```powershell
java -version
node --version
npm --version
```

---

## 5. Como Configurar e Executar em Localhost

### Passo 1 — Criar o banco de dados

Crie um banco chamado `prontuarios` no PostgreSQL (via `psql` ou pgAdmin):

```sql
CREATE DATABASE prontuarios;
```

As tabelas e restrições são criadas automaticamente pelo **Flyway** ao iniciar o backend (`V1__schema_inicial.sql` até `V5__integridade.sql`).

### Passo 2 — Configurar a senha local do banco

Copie o arquivo `local.properties.example` na raiz do projeto para `local.properties` e preencha com a senha do seu PostgreSQL local:

```properties
spring.datasource.password=sua_senha_do_postgres
```

*(O arquivo `local.properties` está listado no `.gitignore` para que cada integrante mantenha suas credenciais locais fora do Git.)*

### Passo 3 — Iniciar o Backend

Na raiz do projeto (onde está o `pom.xml`):

```powershell
.\mvnw.cmd spring-boot:run
```

O servidor iniciará em `http://localhost:8080`.
Na primeira execução com banco limpo, o administrador padrão é criado automaticamente conforme `application.properties`:
- **E-mail:** `admin@prontuarios.local`
- **Senha:** `Admin@12345`

*(Mantenha este terminal aberto: os códigos simulados de recuperação de senha também são exibidos aqui.)*

### Passo 4 — Iniciar o Frontend

Em **outro terminal**, na pasta raiz do projeto:

```powershell
cd frontend
npm ci
npm run dev
```

Acesse a aplicação no navegador em:

```text
http://localhost:5173
```

*(O Vite já está configurado com proxy redirecionando chamadas `/api` para `http://localhost:8080`.)*

---

## 6. Testes Automatizados e Build

### Backend (11 testes: unitários de segurança + inicialização do contexto com Flyway)
```powershell
.\mvnw.cmd test
```

### Frontend (28 testes Vitest + verificação de tipos TypeScript e build Vite)
```powershell
npm --prefix frontend test
npm --prefix frontend run build
```

### Scripts manuais de fluxo completo da API (Windows PowerShell)
Com o backend ligado em `http://localhost:8080` (ambiente de desenvolvimento/teste):

```powershell
powershell -ExecutionPolicy Bypass -File .\testar-admin.ps1
powershell -ExecutionPolicy Bypass -File .\testar-recepcao.ps1
powershell -ExecutionPolicy Bypass -File .\testar-clinica.ps1
powershell -ExecutionPolicy Bypass -File .\testar-paciente.ps1
powershell -ExecutionPolicy Bypass -File .\testar-auditoria.ps1
```

---

## 7. Limitações Conhecidas (Escopo Acadêmico)

- Aplicação configurada exclusivamente para execução local (`localhost`), sem infraestrutura de nuvem ou envio de e-mails reais (SMTP).
- O estado temporário de tentativas de login, desafios CAPTCHA e códigos de recuperação de senha fica armazenado em memória (`ConcurrentHashMap`) e é limpo caso o servidor backend seja reiniciado.