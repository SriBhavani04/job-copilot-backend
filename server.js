const express = require('express');
const cors = require('cors');
const Groq = require('groq-sdk');
const { YoutubeTranscript } = require('youtube-transcript');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

app.get('/test', (req, res) => {
  res.json({ message: 'Server is working!' });
});

app.post('/analyze', async (req, res) => {
  console.log('HIT /analyze');
  const { videoId, prompt } = req.body;

  try {
    let finalPrompt = prompt;

    if (videoId) {
      console.log('Fetching transcript for:', videoId);
      try {
        const transcript = await YoutubeTranscript.fetchTranscript(videoId);
        const text = transcript.map(t => t.text).join(' ').slice(0, 4000);
        console.log('Transcript fetched! Length:', text.length);
        finalPrompt = prompt + '\n\nVideo Transcript:\n' + text;
      } catch (e) {
        console.log('Transcript failed, using topic only:', e.message);
      }
    }

    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: finalPrompt }],
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1500
    });

    console.log('Done!');
    res.json({ result: completion.choices[0].message.content });
  } catch (err) {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(5000, () => console.log('✅ Backend running on port 5000'));