import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const asaasApiKey = Deno.env.get("ASAAS_API_KEY");

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables");
}

if (!asaasApiKey) {
  throw new Error("Missing ASAAS_API_KEY");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const ASAAS_BASE_URL = "https://api.asaas.com/v3";

interface CreatePixPaymentRequest {
  amount: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_cpf: string;
  subscription_id?: string;
}

Deno.serve(async (req: Request) => {
  try {
    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 200,
        headers: corsHeaders,
      });
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload: CreatePixPaymentRequest = await req.json();

    // Validate required fields
    if (!payload.amount || payload.amount <= 0) {
      return new Response(JSON.stringify({ error: "Valor invalido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!payload.customer_name || !payload.customer_email || !payload.customer_cpf) {
      return new Response(JSON.stringify({ error: "Dados do cliente obrigatorios" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Step 1: Create or find customer in Asaas
    const cleanedCpf = payload.customer_cpf.replace(/\D/g, "");
    const cleanedPhone = payload.customer_phone.replace(/\D/g, "");

    // Check if customer already exists by CPF
    const searchCustomerResponse = await fetch(
      `${ASAAS_BASE_URL}/customers?cpfCnpj=${cleanedCpf}`,
      {
        method: "GET",
        headers: {
          "accept": "application/json",
          "access_token": asaasApiKey,
        },
      }
    );

    let asaasCustomerId = "";

    if (searchCustomerResponse.ok) {
      const searchResult = await searchCustomerResponse.json() as Record<string, unknown>;
      const customers = (searchResult as Record<string, unknown>)?.data as Record<string, unknown>[];
      if (customers && customers.length > 0) {
        asaasCustomerId = customers[0].id as string;
      }
    }

    // Create customer if not found
    if (!asaasCustomerId) {
      const createCustomerResponse = await fetch(
        `${ASAAS_BASE_URL}/customers`,
        {
          method: "POST",
          headers: {
            "accept": "application/json",
            "content-type": "application/json",
            "access_token": asaasApiKey,
          },
          body: JSON.stringify({
            name: payload.customer_name,
            email: payload.customer_email,
            cpfCnpj: cleanedCpf,
            phone: cleanedPhone || undefined,
            notificationEnabled: true,
          }),
        }
      );

      if (!createCustomerResponse.ok) {
        const errorData = await createCustomerResponse.text();
        throw new Error(`Erro ao criar cliente no Asaas: ${errorData}`);
      }

      const customerData = await createCustomerResponse.json() as Record<string, unknown>;
      asaasCustomerId = customerData.id as string;
    }

    // Step 2: Create PIX payment in Asaas
    // Docs: https://docs.asaas.com/docs/payments-via-pix-or-dynamic-qr-code
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 1);
    const dueDateStr = dueDate.toISOString().split("T")[0];

    const paymentResponse = await fetch(
      `${ASAAS_BASE_URL}/payments`,
      {
        method: "POST",
        headers: {
          "accept": "application/json",
          "content-type": "application/json",
          "access_token": asaasApiKey,
        },
        body: JSON.stringify({
          customer: asaasCustomerId,
          billingType: "PIX",
          value: payload.amount,
          dueDate: dueDateStr,
          description: `Pagamento MediCare AI - ${payload.customer_name}`,
          externalReference: payload.subscription_id || undefined,
        }),
      }
    );

    if (!paymentResponse.ok) {
      const errorData = await paymentResponse.text();
      throw new Error(`Erro ao criar pagamento no Asaas: ${errorData}`);
    }

    const paymentData = await paymentResponse.json() as Record<string, unknown>;
    const paymentId = paymentData.id as string;

    // Step 3: Get PIX QR Code
    // Docs: https://docs.asaas.com/reference/get-qr-code-for-payments-via-pix
    const qrCodeResponse = await fetch(
      `${ASAAS_BASE_URL}/payments/${paymentId}/pixQrCode`,
      {
        method: "GET",
        headers: {
          "accept": "application/json",
          "access_token": asaasApiKey,
        },
      }
    );

    let qrCodeData: Record<string, unknown> = {};
    if (qrCodeResponse.ok) {
      qrCodeData = await qrCodeResponse.json() as Record<string, unknown>;
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          asaas_payment_id: paymentId,
          asaas_customer_id: asaasCustomerId,
          qr_code_image: qrCodeData.encodedImage || null,
          qr_code_payload: qrCodeData.payload || null,
          qr_code_expiration: qrCodeData.expirationDate || null,
          amount: payload.amount,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";

    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
