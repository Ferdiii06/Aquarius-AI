const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { GoogleGenerativeAI } = require("@google/generative-ai");
const model = genAI.getGenerativeModel({ model: "gemini-1.0-pro" });

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// Inisialisasi SDK dengan API Key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.post('/api/chat', async (req, res) => {
  const { message, history } = req.body;
  if (!message) return res.status(400).json({ error: 'Pesan kosong.' });

  try {
    // Gunakan getGenerativeModel tanpa parameter tambahan yang aneh
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const chat = model.startChat({
      history: (history || []).map(item => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: item.text }],
      })),
    });

    const result = await chat.sendMessage(message);
    const response = await result.response;
    res.json({ reply: response.text() });

  } catch (error) {
    console.error("❌ ERROR FINAL:", error);
    res.status(500).json({ error: "Gagal memanggil Gemini API." });
  }
});

app.listen(5000, () => console.log("🚀 Server running on port 5000"));