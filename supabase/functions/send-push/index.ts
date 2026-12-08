import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

type ServiceAccount = {
  client_email: string;
  private_key: string;
  project_id?: string;
};

type PushRecord = {
  id?: string;
  user_id?: string;
  type?: string;
  title?: string;
  body?: string;
  data?: Record<string, unknown>;
};

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

function base64url(value: string | Uint8Array): string {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  let binary = '';

  for (const byte of bytes) binary += String.fromCharCode(byte);

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToDer(pem: string): Uint8Array {
  const base64 = pem
    .replace('-----BEGIN PRIVATE KEY-----', '')
    .replace('-----END PRIVATE KEY-----', '')
    .replace(/\s/g, '');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

async function getAccessToken(account: ServiceAccount): Promise<string> {
  const issuedAt = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64url(
    JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: GOOGLE_TOKEN_URL,
      iat: issuedAt,
      exp: issuedAt + 3600,
    }),
  );
  const unsigned = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToDer(account.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsigned),
  );
  const assertion = `${unsigned}.${base64url(new Uint8Array(signature))}`;
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!response.ok) {
    throw new Error(`FCM auth failed: ${await response.text()}`);
  }

  const result = await response.json();

  return result.access_token as string;
}

function stringifyData(data: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      typeof value === 'string' ? value : JSON.stringify(value),
    ]),
  );
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  const secret = Deno.env.get('WEBHOOK_SECRET');

  if (secret && request.headers.get('x-webhook-secret') !== secret) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }

  const payload = await request.json().catch(() => null);
  const record = payload?.record as PushRecord | undefined;

  if (!record?.user_id) {
    return Response.json({ sent: 0, skipped: 'missing user_id' });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const rawAccount = Deno.env.get('FCM_SERVICE_ACCOUNT_JSON');

  if (!supabaseUrl || !serviceRoleKey || !rawAccount) {
    return Response.json({ error: 'missing secrets' }, { status: 500 });
  }

  const account = JSON.parse(rawAccount) as ServiceAccount;
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
  const { data: tokens, error } = await supabase
    .from('push_tokens')
    .select('id, token')
    .eq('user_id', record.user_id);

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  if (!tokens?.length) {
    return Response.json({ sent: 0, skipped: 'no tokens' });
  }

  const accessToken = await getAccessToken(account);
  const projectId = account.project_id ?? Deno.env.get('FCM_PROJECT_ID');

  if (!projectId) {
    return Response.json({ error: 'missing FCM project id' }, { status: 500 });
  }

  const title = record.title ?? 'imangocine';
  const body = record.body ?? '';
  const data = stringifyData({
    ...(record.data ?? {}),
    title,
    body,
    type: record.type ?? '',
  });
  let sent = 0;
  const staleIds: string[] = [];

  for (const item of tokens) {
    const response = await fetch(
      `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: {
            token: item.token,
            notification: { title, body },
            data,
          },
        }),
      },
    );

    if (response.ok) {
      sent += 1;
      continue;
    }

    console.error('FCM error', response.status, await response.text());

    if (response.status === 404 || response.status === 410) {
      staleIds.push(item.id);
    }
  }

  if (staleIds.length) {
    await supabase.from('push_tokens').delete().in('id', staleIds);
  }

  return Response.json({ sent, tokens: tokens.length, stale: staleIds.length });
});
