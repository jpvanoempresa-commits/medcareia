import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface AsaasWebhookEvent {
  event: string;
  transfer?: {
    id: string;
    status: "PENDING" | "BANK_CONFIRMED" | "BANK_PROCESSING" | "CREDITED" | "FAILED" | "CANCELLED";
    value: number;
    pixAddressKey?: string;
    description?: string;
  };
  payment?: {
    id: string;
    status: "CONFIRMED" | "RECEIVED" | "OVERDUE" | "PENDING";
    value: number;
    billingType: string;
    customer: string;
    externalReference?: string;
  };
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
    const payload: AsaasWebhookEvent = await req.json();

    // Handle PAYMENT events (PIX payments received)
    const paymentEvents = [
      "PAYMENT_CONFIRMED",
      "PAYMENT_RECEIVED",
    ];

    if (paymentEvents.includes(payload.event) && payload.payment) {
      const paymentId = payload.payment.id;
      const paymentStatus = payload.payment.status;

      // Find payment by asaas_payment_id
      const { data: payment, error: findError } = await supabase
        .from("payments")
        .select("*")
        .eq("asaas_payment_id", paymentId)
        .maybeSingle();

      if (findError || !payment) {
        // Try finding by abacatepay_id (legacy field)
        const { data: legacyPayment } = await supabase
          .from("payments")
          .select("*")
          .eq("abacatepay_id", paymentId)
          .maybeSingle();

        if (!legacyPayment) {
          console.error("Payment not found for Asaas payment:", paymentId);
          return new Response(
            JSON.stringify({ success: true, message: "Payment not found, ignored" }),
            {
              status: 200,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }
      }

      const dbPayment = payment || (await supabase
        .from("payments")
        .select("*")
        .eq("abacatepay_id", paymentId)
        .maybeSingle()).data;

      if (!dbPayment) {
        return new Response(
          JSON.stringify({ success: true, message: "Payment not found" }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Update payment status
      const { error: updateError } = await supabase
        .from("payments")
        .update({
          status: "completed",
          paid_at: new Date().toISOString(),
        })
        .eq("id", dbPayment.id);

      if (updateError) throw updateError;

      // Add balance to user wallet
      const { data: wallet, error: walletError } = await supabase
        .from("wallets")
        .select("balance_available, total_earned")
        .eq("user_id", dbPayment.user_id)
        .maybeSingle();

      if (!walletError && wallet) {
        await supabase
          .from("wallets")
          .update({
            balance_available: wallet.balance_available + dbPayment.amount,
            total_earned: wallet.total_earned + dbPayment.amount,
          })
          .eq("user_id", dbPayment.user_id);
      }

      // Activate subscription if applicable
      if (dbPayment.subscription_id) {
        await supabase
          .from("subscriptions")
          .update({ status: "active" })
          .eq("id", dbPayment.subscription_id);
      }

      // Audit log
      await supabase.from("ai_logs").insert({
        user_id: dbPayment.user_id,
        action: `asaas_payment_${payload.event}`,
        ai_model: "asaas",
        cost: 0,
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: "Payment confirmed and balance updated",
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Handle TRANSFER events (withdrawals)
    const transferEvents = [
      "TRANSFER_CONFIRMED",
      "TRANSFER_FAILED",
      "TRANSFER_CANCELLED",
      "TRANSFER_CREDITED",
    ];

    if (transferEvents.includes(payload.event) && payload.transfer) {
      const transferId = payload.transfer.id;
      const transferStatus = payload.transfer.status;

      const { data: withdrawal, error: findError } = await supabase
        .from("withdrawals")
        .select("*")
        .eq("asaas_transfer_id", transferId)
        .maybeSingle();

      if (findError || !withdrawal) {
        console.error("Withdrawal not found for transfer:", transferId);
        return new Response(
          JSON.stringify({ error: "Withdrawal not found" }),
          {
            status: 404,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const statusMap: Record<string, string> = {
        PENDING: "processing",
        BANK_CONFIRMED: "processing",
        BANK_PROCESSING: "processing",
        CREDITED: "completed",
        FAILED: "failed",
        CANCELLED: "failed",
      };

      const newStatus = statusMap[transferStatus] || "processing";

      const updateData: Record<string, unknown> = { status: newStatus };

      if (newStatus === "completed") {
        updateData.processed_at = new Date().toISOString();
      }

      if (newStatus === "failed") {
        updateData.error_message = `Transferencia falhou no Asaas: ${transferStatus}`;
      }

      const { error: updateError } = await supabase
        .from("withdrawals")
        .update(updateData)
        .eq("id", withdrawal.id);

      if (updateError) throw updateError;

      // Refund balance if transfer failed
      if (newStatus === "failed") {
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
      }

      await supabase.from("ai_logs").insert({
        user_id: withdrawal.user_id,
        action: `asaas_webhook_${payload.event}`,
        ai_model: "asaas",
        cost: 0,
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: `Transfer status updated to ${newStatus}`,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({ success: true, message: "Event ignored" }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";

    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
