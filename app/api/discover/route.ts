import { discover } from '@/lib/radar';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'invalid json' }, { status: 400 });
  }

  // The `domain` field carries the reversal module id (one of the 10 registry ids,
  // e.g. 'class1c'); discover() validates it against the registry.
  const domain = (body as { domain?: unknown })?.domain;
  if (typeof domain !== 'string' || !domain.trim()) {
    return Response.json({ error: 'missing or invalid domain' }, { status: 400 });
  }

  try {
    const candidate = await discover(domain.trim());
    return Response.json({ candidate });
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    // Known-id validation surfaces as 400 with its specific message; any other
    // failure (e.g. a Foundry error) returns a generic 500 so no upstream
    // status text or internal detail leaks to the caller.
    if (message.startsWith('Unknown reversal id')) {
      return Response.json({ error: message }, { status: 400 });
    }
    return Response.json({ error: 'discovery failed' }, { status: 500 });
  }
}
