exports.handler = async function (event) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: "Method Not Allowed" }) };
  }

  try {
    const apiKey = process.env.FAST2SMS_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          ok: false,
          error: "FAST2SMS_API_KEY missing in Netlify Environment Variables"
        })
      };
    }

    const body = JSON.parse(event.body || "{}");
    const cleanPhone = String(body.phone || "").replace(/\D/g, "").slice(-10);
    const otp = String(body.otp || "").replace(/\D/g, "").slice(0, 6);

    if (cleanPhone.length !== 10 || otp.length < 4) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ ok: false, error: "Invalid phone or OTP" })
      };
    }

    const params = new URLSearchParams({
      route: "otp",
      variables_values: otp,
      numbers: cleanPhone
    });

    const response = await fetch("https://www.fast2sms.com/dev/bulkV2?" + params.toString(), {
      method: "GET",
      headers: {
        authorization: apiKey
      }
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.return === false) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({
          ok: false,
          error: result.message || "Fast2SMS API failed"
        })
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, message: "OTP sent via Fast2SMS", data: result })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ ok: false, error: err.message || "Server error" })
    };
  }
};
