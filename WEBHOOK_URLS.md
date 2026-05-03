# URLs de Webhook - MediCare AI

## Webhook Asaas (Pagamentos + Transferencias)

**URL:**
```
https://<seu-supabase-url>/functions/v1/asaas_webhook
```

Este webhook recebe tanto confirmacoes de pagamento PIX quanto atualizacoes de status de transferencias (saques).

### Configurar no Asaas

1. Acesse [Asaas Dashboard](https://asaas.com)
2. Vá para: **Configuracoes → Integracoes → Webhooks**
3. Clique em **"Novo Webhook"**
4. Cole a URL acima
5. Selecione os eventos:

**Pagamentos:**
- `PAYMENT_CONFIRMED` (Pagamento confirmado)
- `PAYMENT_RECEIVED` (Pagamento recebido)

**Transferencias/Saques:**
- `TRANSFER_CONFIRMED` (Transferencia confirmada)
- `TRANSFER_FAILED` (Transferencia falhou)
- `TRANSFER_CANCELLED` (Transferencia cancelada)
- `TRANSFER_CREDITED` (Transferencia creditada)

6. Salve

---

## Edge Functions Deployadas

### 1. CREATE_PIX_PAYMENT
**Endpoint:** `POST /functions/v1/create_pix_payment`

Cria cobranca PIX no Asaas e gera QR Code

**Fluxo:**
1. Cria/busca cliente no Asaas
2. Cria cobranca com `billingType: "PIX"`
3. Obtem QR Code via `/v3/payments/{id}/pixQrCode`
4. Retorna imagem Base64 + codigo copia-e-cola

**Request:**
```bash
curl -X POST https://<supabase-url>/functions/v1/create_pix_payment \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 99.99,
    "customer_name": "Joao Silva",
    "customer_email": "joao@email.com",
    "customer_phone": "11999999999",
    "customer_cpf": "12345678900"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "asaas_payment_id": "pay_abc123",
    "asaas_customer_id": "cus_xyz789",
    "qr_code_image": "iVBORw0KGgo...",
    "qr_code_payload": "00020126...",
    "qr_code_expiration": "2024-01-15",
    "amount": 99.99
  }
}
```

### 2. ASAAS_WEBHOOK
**Endpoint:** `POST /functions/v1/asaas_webhook`

Recebe notificacoes de pagamento e transferencia (sem JWT)

**Payload de Pagamento:**
```json
{
  "event": "PAYMENT_CONFIRMED",
  "payment": {
    "id": "pay_abc123",
    "status": "CONFIRMED",
    "value": 99.99,
    "billingType": "PIX"
  }
}
```

**Payload de Transferencia:**
```json
{
  "event": "TRANSFER_CONFIRMED",
  "transfer": {
    "id": "trf_abc123",
    "status": "CREDITED",
    "value": 100.00
  }
}
```

### 3. PROCESS_WITHDRAWAL
**Endpoint:** `POST /functions/v1/process_withdrawal`

Processa saque via Asaas PIX Transfer

**Request:**
```bash
curl -X POST https://<supabase-url>/functions/v1/process_withdrawal \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{ "withdrawalId": "uuid-do-saque" }'
```

### 4. ASAAS_CREATE_CUSTOMER
**Endpoint:** `POST /functions/v1/asaas_create_customer`

Cria cliente no Asaas vinculado ao usuario

**Request:**
```bash
curl -X POST https://<supabase-url>/functions/v1/asaas_create_customer \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{ "userId": "uuid-do-usuario" }'
```

---

## Status Asaas → Sistema

| Asaas Status | Nosso Status | Acao |
|---|---|---|
| PENDING | processing | Aguardando |
| BANK_CONFIRMED | processing | Banco confirmou |
| BANK_PROCESSING | processing | Banco processando |
| CREDITED | completed | Concluido |
| CONFIRMED (payment) | completed | Pagamento confirmado |
| RECEIVED (payment) | completed | Pagamento recebido |
| FAILED | failed | Saldo devolvido |
| CANCELLED | failed | Saldo devolvido |

---

## Fluxo Completo

### Pagamento PIX
```
1. Usuario clica "Novo pagamento"
2. Preenche dados (nome, email, telefone, CPF)
3. Edge function cria cliente no Asaas
4. Edge function cria cobranca PIX no Asaas
5. QR Code gerado e exibido
6. Usuario escaneia e paga
7. Asaas envia webhook PAYMENT_CONFIRMED
8. Saldo creditado na carteira
```

### Saque PIX
```
1. Usuario clica "Sacar via PIX"
2. Informa valor e chave PIX
3. Sistema detecta tipo (CPF, CNPJ, EMAIL, PHONE, EVP)
4. Saldo deduzido ANTES da API
5. Edge function chama POST /v3/transfers no Asaas
6. Asaas processa transferencia
7. Webhook recebe atualizacao de status
8. Se falhar → saldo devolvido automaticamente
```

---

**Versao:** 3.0.0 - Integracao Asaas completa (pagamentos + saques)
