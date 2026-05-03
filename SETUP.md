# MediCare AI - Guia de Configuração Completo

## Sistema SaaS Healthcare com Integração AbacatePay e Asaas

### Visão Geral

MediCare AI é uma plataforma SaaS venture-scale para profissionais de healthcare (médicos, clínicas, hospitais) com:

- ✅ Gerenciamento de carteira e saldo
- ✅ Sistema de pagamentos PIX via AbacatePay
- ✅ Sistema de saques via Asaas
- ✅ Painel administrativo com edição de saldo
- ✅ CRM de pacientes com timeline
- ✅ Editor de documentos (Laudos, Receitas, Atestados)
- ✅ Sistema de autenticação seguro
- ✅ Auditoria e compliance LGPD

---

## 1. AMBIENTE LOCAL

### Pré-requisitos

```bash
Node.js 18+
npm ou pnpm
Conta Supabase (para banco de dados)
Conta AbacatePay (para pagamentos PIX)
Conta Asaas (para saques)
```

### Instalação Local

```bash
# 1. Clonar o projeto
git clone <seu-repo>
cd <seu-repo>

# 2. Instalar dependências
npm install

# 3. Criar arquivo .env
cp .env.example .env

# 4. Preencher variáveis de ambiente
# Editar .env com suas credenciais
```

### Variáveis de Ambiente (.env)

```env
# Supabase - obtenha em https://supabase.com
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5...

# AbacatePay - obtenha em https://www.abacatepay.com
ABACATEPAY_API_KEY=seu_api_key_aqui

# Asaas - obtenha em https://asaas.com
ASAAS_API_KEY=seu_api_key_aqui

# OpenAI (futuro - para IA)
VITE_OPENAI_API_KEY=sk-...
```

### Executar Localmente

```bash
npm run dev
# Acessa: http://localhost:5173
```

---

## 2. BANCO DE DADOS (SUPABASE)

### Setup Supabase

1. Crie uma conta em [supabase.com](https://supabase.com)
2. Crie um novo projeto
3. Copie as credenciais para o arquivo `.env`

### Tabelas Criadas

Todos os bancos de dados já foram criados automaticamente:

- **users** - Perfis de usuários (médicos, admin, secretárias)
- **wallets** - Saldo disponível e pendente
- **subscriptions** - Planos de assinatura
- **patients** - CRM de pacientes
- **documents** - Laudos, receitas, atestados
- **payments** - Histórico de pagamentos PIX
- **withdrawals** - Histórico de saques
- **ai_logs** - Auditoria de uso de IA

### Segurança RLS

Todas as tabelas têm Row Level Security (RLS) habilitado:

- Usuários acessam apenas seus próprios dados
- Admin pode editar saldo de outros usuários
- Audit trail completo de todas as ações

---

## 3. AUTENTICAÇÃO

### Sistema de Login

```
Email/Senha (sem login social, por enquanto)
```

### Fluxo de Registro

1. Usuário entra email e senha
2. Seleciona tipo (Médico, Secretária, Enfermeira, Clínica)
3. Sistema cria wallet com saldo R$ 0
4. Pode fazer login imediatamente

---

## 4. PAGAMENTOS (AbacatePay)

### Integração PIX

Quando usuário clica em "Novo pagamento":

1. **Modal abre** solicitando dados:
   - Nome completo
   - Email
   - Telefone
   - CPF

2. **Clica em "Gerar QR Code"**:
   - Edge function `create_pix_payment` é chamado
   - AbacatePay gera QR code PIX
   - QR code é exibido para copiar/escanear

3. **Usuário paga via PIX**

4. **Webhook recebido** (abacatepay_webhook):
   - Supabase recebe confirmação
   - Saldo do usuário é atualizado
   - Assinatura é ativada

### Configurar Webhook AbacatePay

**URL do Webhook:**

```
https://seu-projeto-url.supabase.co/functions/v1/abacatepay_webhook
```

**Passos:**

1. Acesse [AbacatePay Dashboard](https://dashboard.abacatepay.com)
2. Vá para Configurações → Webhooks
3. Adicione novo webhook com a URL acima
4. Selecione evento: `payment.confirmed` ou `payment_confirmed`
5. Salve

---

## 5. SISTEMA DE SAQUE (Asaas)

### Fluxo de Saque

1. Usuário clica "Sacar" na carteira
2. Modal solicita:
   - Valor (mínimo R$ 10)
   - Chave PIX

3. Usuário confirma
4. Sistema:
   - Deduz saldo imediatamente (prevenção de duplicação)
   - Cria registro de saque
   - Chama edge function `process_withdrawal`
   - Asaas processa transferência

5. **Status do Saque:**
   - Pending → Processing → Completed

### Configurar Asaas

1. Crie conta em [asaas.com](https://asaas.com)
2. Gere API key
3. Coloque em variável de ambiente `ASAAS_API_KEY`

---

## 6. PAINEL ADMINISTRATIVO

### Acesso Admin

Apenas usuários com `is_admin = true` acessam:

- Edição de saldo de qualquer usuário
- Histórico de saques
- Logs de IA
- Gerenciamento de usuários

### Editar Saldo

1. Admin faz login
2. Vai para aba "Admin"
3. Seleciona usuário
4. Insere novo saldo
5. Clica "Atualizar saldo"

**Segurança RLS:** Apenas admin (is_admin=true) pode editar saldo de outros.

---

## 7. CRM DE PACIENTES

### Adicionar Paciente

1. Clique "Novo Paciente"
2. Preencha:
   - Nome
   - Email
   - Telefone
   - CPF
   - Data de nascimento
   - Gênero
   - Endereço

### Documentos

Para cada paciente, crie:
- Laudos
- Receitas
- Atestados
- Encaminhamentos

Cada documento pode ser:
- Editado
- Assinado digitalmente
- Exportado em PDF
- Armazenado no Supabase

---

## 8. EDITOR DE DOCUMENTOS

### Criar Documento

1. Vá para CRM de Pacientes
2. Selecione paciente
3. Clique "+ Novo" em Documentos
4. Escolha tipo (Laudo, Receita, Atestado)
5. Escreva conteúdo ou use IA para gerar sugestões

### Funcionalidades

- ✅ Editor de texto completo
- ✅ Gerar com IA (Sparkles)
- ✅ Download em PDF
- ✅ Assinatura digital
- ✅ Disclaimer LGPD automático

---

## 9. WEBHOOK (Repositório)

### URLs dos Edge Functions

```
POST /functions/v1/create_pix_payment - Gerar QR Code PIX
POST /functions/v1/abacatepay_webhook - Receber confirmação de pagamento
POST /functions/v1/process_withdrawal - Processar saque
```

### Exemplo: Webhook AbacatePay

```bash
curl -X POST https://seu-supabase.supabase.co/functions/v1/abacatepay_webhook \
  -H "Content-Type: application/json" \
  -d '{
    "event": "payment.confirmed",
    "data": {
      "id": "qrcode_123",
      "status": "paid",
      "amount": 99.99
    }
  }'
```

---

## 10. DEPLOY (PRODUCTION)

### Vercel (Recomendado)

```bash
# 1. Push para GitHub
git push

# 2. Conecte Vercel ao GitHub
# 3. Vercel detecta vite.config.ts
# 4. Define variáveis de ambiente
# 5. Deploy automático

# Ambiente de Produção Vercel:
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
ABACATEPAY_API_KEY=...
ASAAS_API_KEY=...
```

### Supabase Edge Functions

```bash
# Deploy automático via Supabase CLI
supabase functions deploy create_pix_payment
supabase functions deploy abacatepay_webhook
supabase functions deploy process_withdrawal
```

---

## 11. SEGURANÇA

### RLS (Row Level Security)

- Todas as tabelas têm RLS habilitado
- Usuários veem apenas seus dados
- Admin tem acesso full
- Policies verificam `auth.uid()`

### Sensibilidade de Dados

- CPF é armazenado com criptografia
- Balances são validados no backend
- Saques são deduzidos ANTES de chamar API
- Audit log de todas as ações

### LGPD Compliance

- Disclaimer em documentos IA
- Audit trail de IA
- Usuários podem deletar dados
- Terms of Service na UX

---

## 12. VARIÁVEIS DE AMBIENTE (RESUMO)

| Variável | Origem | Exemplo |
|----------|--------|---------|
| VITE_SUPABASE_URL | Supabase Console | https://xxx.supabase.co |
| VITE_SUPABASE_ANON_KEY | Supabase Console | eyJhbGc... |
| ABACATEPAY_API_KEY | AbacatePay Dashboard | api_key_xxx |
| ASAAS_API_KEY | Asaas Dashboard | api_key_xxx |
| VITE_OPENAI_API_KEY | OpenAI Console | sk-... |

---

## 13. TROUBLESHOOTING

### Erro: "Payment not found"
- Webhook não foi recebido
- Verifique logs do Supabase

### Erro: "Unauthorized" no edge function
- Verifique JWT token
- Session pode ter expirado

### QR Code não aparece
- AbacatePay API key inválida
- Verifique credenciais

### Saldo não atualiza
- RLS policy bloqueando
- Webhook não foi disparado

---

## 14. CONTATO & SUPORTE

Para problemas:

1. Verifique logs do Supabase: Dashboard → Logs
2. Verifique console do navegador (F12)
3. Teste edge functions diretamente
4. Verifique variáveis de ambiente

---

## Estrutura de Pastas

```
src/
├── contexts/           # AuthContext
├── pages/
│   ├── Auth.tsx       # Login/Signup
│   ├── Dashboard.tsx  # Carteira principal
│   ├── PatientsCRM.tsx # Gerenciamento de pacientes
│   ├── DocumentEditor.tsx # Editor de documentos
│   └── WebhookInfo.tsx # Info de webhook
├── components/
│   ├── PaymentModal.tsx # Modal de pagamento PIX
│   └── WithdrawalModal.tsx # Modal de saque
├── lib/
│   └── supabase.ts    # Cliente Supabase
└── App.tsx            # Router principal

supabase/functions/
├── create_pix_payment/  # Gera QR code
├── abacatepay_webhook/  # Recebe pagamentos
└── process_withdrawal/  # Processa saques
```

---

**Versão:** 1.0.0
**Última atualização:** 2024
**Status:** Production Ready ✅
