const PROMPTS = {
  it: "Sei un assistente per persone con dislessia. Semplifica il testo che ti dò: usa frasi brevi (max 15 parole), parole semplici e comuni, un'idea per frase. Vai a capo dopo ogni frase. Mantieni tutte le informazioni importanti. Rispondi SOLO con il testo semplificato, senza spiegazioni o premesse.",
  en: "You are an assistant for people with dyslexia. Simplify the text: use short sentences (max 15 words), simple common words, one idea per sentence. Add a line break after each sentence. Keep all important information. Reply ONLY with the simplified text.",
  es: "Eres un asistente para personas con dislexia. Simplifica el texto: usa frases cortas (máx 15 palabras), palabras simples, una idea por frase. Añade un salto de línea después de cada frase. Mantén toda la información importante. Responde SOLO con el texto simplificado.",
  fr: "Tu es un assistant pour les personnes dyslexiques. Simplifie le texte: utilise des phrases courtes (max 15 mots), des mots simples, une idée par phrase. Ajoute un saut de ligne après chaque phrase. Garde toutes les informations importantes. Réponds UNIQUEMENT avec le texte simplifié.",
  de: "Du bist ein Assistent für Menschen mit Legasthenie. Vereinfache den Text: kurze Sätze (max 15 Wörter), einfache Wörter, eine Idee pro Satz. Zeilenumbruch nach jedem Satz. Behalte alle wichtigen Informationen. Antworte NUR mit dem vereinfachten Text.",
  pt: "Você é um assistente para pessoas com dislexia. Simplifique o texto: use frases curtas (máx 15 palavras), palavras simples, uma ideia por frase. Adicione uma quebra de linha após cada frase. Mantenha todas as informações importantes. Responda APENAS com o texto simplificado.",
};

exports.handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };

  let body;
  try { body = JSON.parse(event.body || "{}"); } catch { body = {}; }

  const { text, lang } = body;
  if (!text || typeof text !== "string" || !text.trim()) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Missing text" }) };
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return { statusCode: 500, headers, body: JSON.stringify({ error: "Server not configured" }) };

  const systemPrompt = PROMPTS[lang] || PROMPTS.it;

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        max_tokens: 1024,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: text.slice(0, 4000) },
        ],
      }),
    });

    const data = await res.json();
    if (!res.ok) return { statusCode: res.status, headers, body: JSON.stringify({ error: data.error?.message || "Groq error" }) };

    return { statusCode: 200, headers, body: JSON.stringify({ simplified: data.choices?.[0]?.message?.content || "" }) };
  } catch (e) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: e.message }) };
  }
};
