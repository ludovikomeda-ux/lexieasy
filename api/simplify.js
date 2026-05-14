const PROMPTS = {
  it: "Sei un assistente per persone con dislessia. Semplifica il testo che ti dò: usa frasi brevi (max 15 parole), parole semplici e comuni, un'idea per frase. Vai a capo dopo ogni frase. Mantieni tutte le informazioni importanti. Rispondi SOLO con il testo semplificato, senza spiegazioni o premesse.",
  en: "You are an assistant for people with dyslexia. Simplify the text: use short sentences (max 15 words), simple common words, one idea per sentence. Add a line break after each sentence. Keep all important information. Reply ONLY with the simplified text.",
  es: "Eres un asistente para personas con dislexia. Simplifica el texto: usa frases cortas (máx 15 palabras), palabras simples, una idea por frase. Añade un salto de línea después de cada frase. Mantén toda la información importante. Responde SOLO con el texto simplificado.",
  fr: "Tu es un assistant pour les personnes dyslexiques. Simplifie le texte: utilise des phrases courtes (max 15 mots), des mots simples, une idée par phrase. Ajoute un saut de ligne après chaque phrase. Garde toutes les informations importantes. Réponds UNIQUEMENT avec le texte simplifié.",
  de: "Du bist ein Assistent für Menschen mit Legasthenie. Vereinfache den Text: kurze Sätze (max 15 Wörter), einfache Wörter, eine Idee pro Satz. Zeilenumbruch nach jedem Satz. Behalte alle wichtigen Informationen. Antworte NUR mit dem vereinfachten Text.",
  pt: "Você é um assistente para pessoas com dislexia. Simplifique o texto: use frases curtas (máx 15 palavras), palavras simples, uma ideia por frase. Adicione uma quebra de linha após cada frase. Mantenha todas as informações importantes. Responda APENAS com o texto simplificado.",
};

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { text, lang } = req.body || {};
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return res.status(400).json({ error: "Missing text" });
  }

  const systemPrompt = PROMPTS[lang] || PROMPTS.it;
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: "Server not configured" });
  }

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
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

    const data = await groqRes.json();

    if (!groqRes.ok) {
      return res.status(groqRes.status).json({ error: data.error?.message || "Groq error" });
    }

    const simplified = data.choices?.[0]?.message?.content || "";
    return res.status(200).json({ simplified });

  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
