export default {
  async fetch(request, env, _ctx) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": env.FRONTEND_URL || "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    if (url.pathname === "/exchange" && request.method === "GET") {
      const code = url.searchParams.get("code");

      if (!code) {
        return jsonResponse({ error: "Missing code parameter" }, 400, env);
      }

      try {
        const tokenResponse = await exchangeCodeForToken(code, env);
        return jsonResponse(tokenResponse, 200, env);
      } catch (error) {
        console.error("Token exchange failed:", error);
        return jsonResponse(
          {
            error: "Token exchange failed",
            message: error.message,
          },
          500,
          env,
        );
      }
    }

    return jsonResponse({ error: "Not found" }, 404, env);
  },
};

async function exchangeCodeForToken(code, env) {
  const searchParams = new URLSearchParams({
    client_id: env.STRAVA_CLIENT_ID,
    client_secret: env.STRAVA_CLIENT_SECRET,
    code: code,
    grant_type: "authorization_code",
  });
  const tokenUrl = `https://www.strava.com/oauth/token?${searchParams}`;

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Strava API error ${response.status}: ${errorText}`);
  }

  return await response.json();
}

function jsonResponse(data, status, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": env.FRONTEND_URL || "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
