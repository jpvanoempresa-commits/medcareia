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

    const { userId } = await req.json();

    if (!userId) {
      return new Response(
        JSON.stringify({ error: "userId is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Get user data from database
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (userError || !user) {
      throw new Error("Usuario nao encontrado");
    }

    // Check if user already has an Asaas customer ID
    if (user.asaas_customer_id) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "Cliente ja existe no Asaas",
          data: { asaas_customer_id: user.asaas_customer_id },
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Create customer in Asaas
    // Docs: https://docs.asaas.com/docs/create-new-customer
    const customerPayload = {
      name: user.full_name,
      email: user.email,
      cpfCnpj: user.cpf ? user.cpf.replace(/\D/g, "") : undefined,
      phone: user.phone ? user.phone.replace(/\D/g, "") : undefined,
      externalReference: user.id,
      notificationEnabled: true,
    };

    const asaasResponse = await fetch(
      `${ASAAS_BASE_URL}/customers`,
      {
        method: "POST",
        headers: {
          "accept": "application/json",
          "content-type": "application/json",
          "access_token": asaasApiKey,
        },
        body: JSON.stringify(customerPayload),
      }
    );

    if (!asaasResponse.ok) {
      const errorData = await asaasResponse.text();
      throw new Error(`Erro ao criar cliente no Asaas: ${errorData}`);
    }

    const asaasData = await asaasResponse.json() as Record<string, unknown>;

    // Save Asaas customer ID to user profile
    const { error: updateError } = await supabase
      .from("users")
      .update({ asaas_customer_id: (asaasData as Record<string, unknown>)?.id as string })
      .eq("id", userId);

    if (updateError) throw updateError;

    return new Response(
      JSON.stringify({
        success: true,
        message: "Cliente criado no Asaas com sucesso",
        data: {
          asaas_customer_id: (asaasData as Record<string, unknown>)?.id,
          name: user.full_name,
          email: user.email,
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
