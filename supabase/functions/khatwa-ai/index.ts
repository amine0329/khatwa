const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type AIAction = 'chat' | 'generate_roadmap' | 'weekly_review';

interface RequestBody {
  action: AIAction;
  payload: Record<string, unknown>;
}

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

async function callGeminiJson(
  apiKey: string,
  systemInstruction: string,
  userPrompt: string
): Promise<Record<string, unknown>> {
  const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.5,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Empty response from Gemini API.');
  }

  return JSON.parse(rawText) as Record<string, unknown>;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'GEMINI_API_KEY is not configured.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as RequestBody;
    const { action, payload = {} } = body;

    if (action === 'chat') {
      const message = String(payload.message ?? '');
      const history = Array.isArray(payload.history) ? payload.history : [];
      const goalContext = String(payload.goalContext ?? '');

      const result = await callGeminiJson(
        apiKey,
        'You are Khatwa AI, a calm, proactive goal-planning partner. Keep replies concise (2-3 sentences), practical, and focused on breaking long-term goals into weekly/daily steps. Respond in JSON with keys: "reply" (string), "detectedGoal" (string summarizing the user goal if present), and "insight" (1 short sentence for Goal Analysis).',
        `Current goal context: ${goalContext}\nRecent conversation: ${JSON.stringify(history)}\nUser message: ${message}`
      );

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'generate_roadmap') {
      const goalText = String(payload.goalText ?? 'Build a meaningful long-term project');
      const metrics = Array.isArray(payload.metrics) ? payload.metrics : [];
      const startingPoint = String(payload.startingPoint ?? '');

      const result = await callGeminiJson(
        apiKey,
        'You are Khatwa AI. Generate a realistic 4-horizon roadmap in JSON with keys: "summary" (string), "insight" (string), and "horizons" (array of exactly 4 objects in order with level "vision", "annual", "monthly", "weekly"). Each horizon object must have: "level", "title", "shortLabel" (max 14 chars), "timeframe", and "description" (1 concise sentence).',
        `User goal: ${goalText}\nStarting point: ${startingPoint}\nVerifiable outcomes: ${JSON.stringify(metrics)}`
      );

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'weekly_review') {
      const completedCount = Number(payload.completedCount ?? 0);
      const carriedOverCount = Number(payload.carriedOverCount ?? 0);
      const activeDays = Number(payload.activeDays ?? 0);
      const incompleteTaskTitles = Array.isArray(payload.incompleteTaskTitles)
        ? payload.incompleteTaskTitles
        : [];
      const goalsSummary = String(payload.goalsSummary ?? '');

      const result = await callGeminiJson(
        apiKey,
        'You are Khatwa AI conducting a calm, non-judgmental weekly review. Respond in JSON with keys: "headline" (short sentence), "summary" (2 concise sentences), "suggestions" (array of 3 short actionable bullet strings), and "alignmentNote" (1 short reassuring sentence).',
        `Stats: ${completedCount} tasks done, ${carriedOverCount} tasks remaining/carried over, ${activeDays} active days.\nIncomplete today tasks: ${JSON.stringify(incompleteTaskTitles)}\nGoals: ${goalsSummary}`
      );

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: `Unsupported action: ${action}` }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
