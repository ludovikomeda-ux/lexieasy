const crypto = require("crypto");

exports.handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers, body: "" };

  const sessionId = event.queryStringParameters?.session_id;
  if (!sessionId) return { statusCode: 400, headers, body: JSON.stringify({ error: "Missing session_id" }) };

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const licenseSecret = process.env.LICENSE_SECRET;
  if (!stripeKey || !licenseSecret)
    return { statusCode: 500, headers, body: JSON.stringify({ error: "Server not configured" }) };

  try {
    const stripeRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=customer`,
      { headers: { Authorization: `Bearer ${stripeKey}` } }
    );
    if (!stripeRes.ok) {
      const err = await stripeRes.json();
      return { statusCode: 400, headers, body: JSON.stringify({ error: err.error?.message || "Invalid session" }) };
    }
    const session = await stripeRes.json();

    if (session.payment_status !== "paid")
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Payment not completed" }) };

    const email = session.customer_details?.email || session.customer?.email;
    if (!email) return { statusCode: 400, headers, body: JSON.stringify({ error: "No email found" }) };

    const expires = Date.now() + 35 * 24 * 60 * 60 * 1000; // 35 days
    const payload = Buffer.from(JSON.stringify({ email, expires, plan: "pro" })).toString("base64url");
    const sig = crypto.createHmac("sha256", licenseSecret).update(payload).digest("hex");

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ key: `${payload}.${sig}`, email, expires }),
    };
  } catch (e) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: e.message }) };
  }
};
