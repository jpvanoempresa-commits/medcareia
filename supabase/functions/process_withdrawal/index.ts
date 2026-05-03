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

function detectPixKeyType(pixKey: string): string {
  const cleaned = pixKey.replace(/\D/g, "");

  if (cleaned.length === 11 && /^\d{11}$/.test(cleaned)) {
    return "CPF";
  }

  if (cleaned.length === 14 && /^\d{14}$/.test(cleaned)) {
    return "CNPJ";
  }

  if (cleaned.length === 11 && /^\d{2}9\d{8}$/.test(cleaned)) {
    return "PHONE";
  }

  if (pixKey.includes("@")) {
    return "EMAIL";
  }

  return "EVP";
}

function cleanPixKey(key: string, type: string): string {
  if (type === "CPF" || type === "CNPJ" || type === "PHONE") {
    return key.replace(/\D/g, "");
  }
  return key.trim();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { withdrawalId } = await req.json();

    if (!withdrawalId) {
      return new Response(
        JSON.stringify({ error: "withdrawalId is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Get withdrawal details with user info
    const { data: withdrawal, error: withdrawError } = await supabase
      .from("withdrawals")
      .select("*, users:user_id(email, full_name, cpf)")
      .eq("id", withdrawalId)
      .maybeSingle();

    if (withdrawError || !withdrawal) {
      throw new Error("Saque nao encontrado");
    }

    if (withdrawal.status !== "pending") {
      throw new Error("Saque nao esta com status pendente");
    }

    // Update withdrawal status to processing
    await supabase
      .from("withdrawals")
      .update({ status: "processing" })
      .eq("id", withdrawalId);

    // Detect PIX key type automatically
    const pixAddressKeyType = detectPixKeyType(withdrawal.pix_key);
    const pixAddressKey = cleanPixKey(withdrawal.pix_key, pixAddressKeyType);

    // Call Asaas API to create PIX transfer
    // Docs: https://docs.asaas.com/docs/transfer-to-accounts-at-another-institution-pix-ted
    const transferPayload: Record<string, unknown> = {
      value: withdrawal.amount,
      pixAddressKey: pixAddressKey,
      pixAddressKeyType: pixAddressKeyType,
      description: `Saque MediCare AI - ${withdrawal.users?.full_name || "Usuario"}`,
      operationType: "PIX",
    };

    const asaasResponse = await fetch(
      `${ASAAS_BASE_URL}/transfers`,
      {
        method: "POST",
        headers: {
          "accept": "application/json",
          "content-type": "application/json",
          "access_token": asaasApiKey,
        },
        body: JSON.stringify(transferPayload),
      }
    );

    if (!asaasResponse.ok) {
      const errorData = await asaasResponse.text();

      // Revert withdrawal status to failed
      await supabase
        .from("withdrawals")
        .update({
          status: "failed",
          error_message: `Asaas API error: ${errorData}`,
        })
        .eq("id", withdrawalId);

      // Refund balance to user
      const { data: wallet } = await supabase
        .from("wallets")
        .select("balance_available")
        .eq("user_id", withdrawal.user_id)
        .maybeSingle();

      if (wallet) {
        await supabase
          .from("wallets")
          .update({
            balance_available: wallet.balance_available + withdrawal.amount,
          })
          .eq("user_id", withdrawal.user_id);
      }

      throw new Error(`Erro na API Asaas: ${errorData}`);
    }

    const asaasData = await asaasResponse.json() as Record<string, unknown>;

    // Update withdrawal with Asaas transfer ID and success
    const { error: updateError } = await supabase
      .from("withdrawals")
      .update({
        status: "completed",
        asaas_transfer_id: (asaasData as Record<string, unknown>)?.id as string,
        processed_at: new Date().toISOString(),
      })
      .eq("id", withdrawalId);

    if (updateError) throw updateError;

    // Log AI usage for audit
    await supabase.from("ai_logs").insert({
      user_id: withdrawal.user_id,
      action: "withdrawal_processed",
      ai_model: "asaas",
      cost: 0,
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Saque processado com sucesso via PIX",
        data: {
          withdrawal_id: withdrawalId,
          asaas_transfer_id: (asaasData as Record<string, unknown>)?.id,
          pix_key_type: pixAddressKeyType,
          amount: withdrawal.amount,
          status: "completed",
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
