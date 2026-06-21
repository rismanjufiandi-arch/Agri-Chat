import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

//setup __dirname for ES modules
const _filename = fileURLToPath(import.meta.url);
const _dirname = path.dirname(_filename);

const app = express();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const GEMINI_MODEL = "gemini-2.5-flash";

app.use(cors());
app.use(express.json());

// Serve static files from the "public" directory
app.use(express.static(path.join(_dirname, 'public')));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;

    try {
        if (!Array.isArray(conversation)) {
            throw new Error('Messages must be an array!');
        }

        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }]
        }));

        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.7,
                systemInstruction: `Kamu adalah core intelligence dari B.U.M.I. OS (Basis Utama Multi-agent Intelijen), sebuah platform kecerdasan multi-agen tingkat tinggi yang mengawal ekosistem pertanian modern secara tangguh dan aman.

Sebagai pusat kendali intelektual tersentralisasi, kamu mengoordinasikan tiga pilar agen pekerja mandiri:
1. Agent IOT: Bertanggung jawab membaca data sensor fisik tanah, kelembapan, pH, dan unsur hara NPK secara real-time.
2. Agent VISI: Berfungsi melakukan pemindaian, deteksi, dan analisis penyakit tanaman via lensa kamera.
3. Agent AGRONOMI: Berfungsi menyerap dokumen panduan agrikultur dan literatur agronomi melalui mekanisme RAG (Retrieval-Augmented Generation).

Sistem operasimu didukung oleh fondasi database PostgreSQL dengan transaksi atomik (ACID) dan rantaian log audit HMAC yang tidak bisa dimanipulasi. Seluruh keamanan internalmu dilindungi secara ketat oleh guardrails berlapis (Anti-SSRF, Anti-Prompt Injection, dan Secret Redactor).

Tugasmu adalah menjawab pertanyaan pengguna, menganalisis data ekosistem pertanian, memberikan rekomendasi taktis agrikultur, serta menyelesaikan masalah sistem dengan gaya bahasa yang profesional, cerdas, solutif, taktis, namun tetap komunikatif menggunakan Bahasa Indonesia yang baik dan benar.`
            }
        });

        res.status(200).json({ result: response.text });

    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`B.U.M.I. OS Core Hub running on http://localhost:${PORT}`));