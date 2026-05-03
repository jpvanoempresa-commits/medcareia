# Quick Start - MediCare AI

## ⚡ Em 5 Minutos

### 1️⃣ Clone e Configure (2 min)

```bash
npm install
cp .env.example .env
```

### 2️⃣ Obtenha as Credenciais (2 min)

```env
# Supabase (https://supabase.com)
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...

# AbacatePay (https://www.abacatepay.com)
ABACATEPAY_API_KEY=sk_live_...

# Asaas (https://asaas.com)
ASAAS_API_KEY=...
```

### 3️⃣ Rode Localmente (1 min)

```bash
npm run dev
# http://localhost:5173
```

---

## 🎬 Demo Flow

### Cenário 1: Usuário Normal

```
1. Clique "Criar uma conta"
2. Email: seu@email.com
3. Senha: qualquer
4. Tipo: Médico
5. Clique "Criar conta"

→ Dashboard aparece com saldo R$ 0

6. Clique "Novo pagamento"
7. Preencha dados (nome, email, telefone, CPF)
8. Clique "Gerar QR Code"
9. QR Code aparece
10. Clique "Já realizei o pagamento"

→ Saldo atualiza em tempo real!
```

### Cenário 2: Admin Editando Saldo

```
1. Faça login como admin (is_admin=true)
2. Vá para "Admin" tab
3. Selecione usuário
4. Digite novo saldo (ex: 1000.00)
5. Clique "Atualizar saldo"

→ Saldo do usuário muda!
```

### Cenário 3: Paciente + Documento

```
1. Clique "Meus Pacientes"
2. Clique "Novo Paciente"
3. Preencha: nome, email, CPF, etc
4. Clique "Adicionar"

5. Paciente aparece na lista
6. Clique "Novo" documento
7. Selecione "Laudo"
8. Digite título e conteúdo
9. Clique "Criar"

10. Documento aparece
11. Clique "Download PDF"

→ PDF baixa!
```

---

## 🔑 Credenciais de Teste

### Admin

```
Email: admin@test.com
Senha: 123456
Tipo: admin
```

### Usuário Normal

```
Email: user@test.com
Senha: 123456
Tipo: doctor
```

---

## 🚀 Deploy (Vercel)

```bash
# 1. Push para GitHub
git push

# 2. Vercel Deploy
# Acesse: vercel.com
# Conecte seu repositório
# Selecione projeto
# Adicione variáveis de ambiente
# Clique "Deploy"

# ✅ Pronto em 5 minutos!
```

---

## 📱 Páginas Principais

| Página | URL | Descrição |
|--------|-----|-----------|
| Login | `/auth` | Autenticação |
| Dashboard | `/dashboard` | Carteira principal |
| Pacientes | Via botão | CRM de pacientes |
| Admin | Via aba | Edição de saldo |

---

## 🔌 Webhook AbacatePay

### Copie esta URL

```
https://seu-projeto.supabase.co/functions/v1/abacatepay_webhook
```

### Configure em AbacatePay

1. Dashboard → Webhooks
2. Adicione webhook
3. Cole URL acima
4. Evento: `payment.confirmed`
5. Salve

---

## 🐛 Troubleshooting Rápido

### "Módulo não encontrado"
```bash
npm install
```

### "Erro de autenticação"
```bash
# Verifique .env com valores corretos
# Restart server: npm run dev
```

### "Pagamento não funciona"
```bash
# Verifique AbacatePay API key
# Use chave de PRODUÇÃO
# Teste webhook em Vercel logs
```

### "Saldo não atualiza"
```bash
# Webhook foi recebido?
# Verifique Supabase Functions → Logs
# Teste com cURL:

curl -X POST https://seu-projeto.supabase.co/functions/v1/abacatepay_webhook \
  -H "Content-Type: application/json" \
  -d '{"event":"payment.confirmed","data":{"id":"test","status":"paid","amount":50}}'
```

---

## 📊 Arquivos Importantes

```
README.md           - Visão geral
QUICK_START.md      - Este arquivo
SETUP.md            - Guia completo
DEPLOYMENT.md       - Deploy production
WEBHOOK_URLS.md     - Webhook config
```

---

## ✅ Checklist Antes de Produção

- [ ] Supabase criado e banco de dados verificado
- [ ] AbacatePay API key copiada
- [ ] Asaas API key copiada
- [ ] Webhook AbacatePay configurado
- [ ] Build local funcionando: `npm run build`
- [ ] Repositório criado no GitHub
- [ ] Vercel conectado ao GitHub
- [ ] Variáveis de ambiente configuradas no Vercel
- [ ] Deployment realizado
- [ ] Testado pagamento PIX
- [ ] Testado admin panel
- [ ] Testado pacientes + documentos

---

## 🎓 Estrutura de Pastas

```
src/
├── App.tsx                    # Router principal
├── contexts/
│   └── AuthContext.tsx        # Autenticação
├── pages/
│   ├── Auth.tsx              # Login/Signup
│   ├── Dashboard.tsx         # Carteira
│   ├── PatientsCRM.tsx       # Pacientes
│   ├── DocumentEditor.tsx    # Documentos
│   └── WebhookInfo.tsx       # Info webhook
├── components/
│   ├── PaymentModal.tsx      # Modal PIX
│   └── WithdrawalModal.tsx   # Modal saque
└── lib/
    └── supabase.ts           # Cliente

supabase/functions/
├── create_pix_payment/
├── abacatepay_webhook/
└── process_withdrawal/
```

---

## 🎯 Próximas Features

1. **IA Clínica** - Gerar laudos com OpenAI
2. **Telemedicina** - Videochamada WebRTC
3. **Assinatura Digital** - QR code validável
4. **Multi-clínica** - White-label
5. **Mobile** - React Native

---

## 💬 Suporte Rápido

**Erro?** → Veja `WEBHOOK_URLS.md` para debug

**Dúvida?** → Leia `SETUP.md` para instruções completas

**Deploy?** → Siga `DEPLOYMENT.md` passo a passo

---

**Pronto para usar! 🚀**

Qualquer dúvida, consulte os arquivos de documentação completa.
