// Run once with `npm run google:token` to get GOOGLE_OAUTH_REFRESH_TOKEN.
// Sign in with the Google account that should own the response spreadsheets.
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";

// Access to files this app creates, and nothing else in the Drive.
const SCOPE = "https://www.googleapis.com/auth/drive.file";

// A "Web application" client must list this exact address under Authorized redirect URIs.
const PORT = 4571;
const redirectUri = `http://127.0.0.1:${PORT}/callback`;

const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error("Set GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET in .env.local first.");
  process.exit(1);
}

const state = randomBytes(16).toString("hex");

async function getRefreshToken(params) {
  if (params.get("error")) throw new Error(`Google sign-in was not completed: ${params.get("error")}`);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code: params.get("code") ?? "",
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`Google refused the request: ${data.error_description ?? data.error}`);
  if (!data.scope?.split(" ").includes(SCOPE)) throw new Error("Drive access was not granted. Run this again and allow it.");
  if (!data.refresh_token) throw new Error("Google sent no refresh token. Run this again.");
  return data.refresh_token;
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, redirectUri);
  if (url.pathname !== "/callback" || url.searchParams.get("state") !== state) {
    response.writeHead(404).end();
    return;
  }
  let message = "Done. Close this tab and go back to the terminal.";
  try {
    const token = await getRefreshToken(url.searchParams);
    console.log(`\nAdd this line to .env.local, and keep it secret:\n\nGOOGLE_OAUTH_REFRESH_TOKEN="${token}"\n`);
  } catch (error) {
    console.error(`\n${error.message}`);
    process.exitCode = 1;
    message = "That didn't work. The terminal says why.";
  }
  response.writeHead(200, { "Content-Type": "text/plain", Connection: "close" }).end(message);
  server.close();
});

server.on("error", (error) => {
  console.error(`Could not listen on port ${PORT}: ${error.message}`);
  process.exitCode = 1;
});

server.listen(PORT, "127.0.0.1", () => {
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent", // Without this, Google sends a refresh token only the first time.
    state,
  });
  console.log(`Open this link and sign in:\n\nhttps://accounts.google.com/o/oauth2/v2/auth?${query}\n\nWaiting...`);
});
