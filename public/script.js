const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Array untuk menyimpan riwayat percakapan biar chatbot-nya punya ingatan (multi-turn)
let conversationHistory = [];

form.addEventListener('submit', async function (e) {
    e.preventDefault();

    const userMessage = input.value.trim();
    if (!userMessage) return;

    // 1. Tampilkan pesan user ke layar chat
    appendMessage('user', userMessage);
    input.value = '';

    // Masukkan pesan user ke riwayat percakapan
    conversationHistory.push({ role: 'user', text: userMessage });

    // 2. Buat elemen pesan sementara untuk animasi loading bot
    const botMessageElement = document.createElement('div');
    botMessageElement.classList.add('message', 'bot');
    botMessageElement.textContent = 'Gemini is thinking...';
    chatBox.appendChild(botMessageElement);
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        // 3. Tembak endpoint API backend /api/chat menggunakan fetch()
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                conversation: conversationHistory // Mengirim seluruh riwayat chat
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            const errorMessage = errorData?.error || response.statusText;
            throw new Error(`Server error: ${errorMessage}`);
        }

        const data = await response.json();
        
        // 4. Jika ada jawaban dari AI, ganti teks loading dengan balasan asli
        if (data && data.result) {
            botMessageElement.textContent = data.result;
            // Masukkan balasan AI ke riwayat percakapan agar obrolan terus nyambung
            conversationHistory.push({ role: 'model', text: data.result });
        } else {
            botMessageElement.textContent = 'Sorry, no response received.';
        }

    } catch (error) {
        console.error('Error fetching response:', error);
        botMessageElement.textContent = 'Failed to get response from server.';
    } finally {
        // Pastikan layar otomatis scroll ke baris paling bawah
        chatBox.scrollTop = chatBox.scrollHeight;
    }
});

// Fungsi pembantu untuk mencetak balon chat di layar
function appendMessage(sender, text) {
    const msg = document.createElement('div');
    msg.classList.add('message', sender);
    msg.textContent = text;
    chatBox.appendChild(msg);
    chatBox.scrollTop = chatBox.scrollHeight;
}