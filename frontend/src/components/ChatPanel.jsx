import { useState, useRef, useEffect } from "react";

const API = "http://localhost:8000";
const DISCLAIMER = "⚠️ This is not a medical diagnosis. Consult a doctor.";

export default function ChatPanel({ threadId, imageBase64, onImageSent }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage() {
    const text = input.trim();
    if (!text && !imageBase64) return;

    const userMsg = {
      role: "user",
      text,
      image: imageBase64 ? `data:image/jpeg;base64,${imageBase64}` : null,
    };
    
    const aiMsgId = Date.now();
    setMessages((prev) => [...prev, userMsg, { id: aiMsgId, role: "ai", text: "", summary: "", insights: "", disclaimer: "", streaming: true }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thread_id: threadId, message: text, image_base64: imageBase64 }),
      });
      
      if (!res.ok) {
        throw new Error("Server error");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      
      let done = false;
      let streamedText = "";
      
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunkString = decoder.decode(value, { stream: true });
          const lines = chunkString.split("\n").filter(line => line.trim() !== "");
          
          for (const line of lines) {
            try {
              const data = JSON.parse(line);
              if (data.chunk) {
                streamedText += data.chunk;
                setMessages(prev => prev.map(msg => 
                  msg.id === aiMsgId ? { ...msg, text: streamedText } : msg
                ));
              }
              if (data.final) {
                setMessages(prev => prev.map(msg => 
                  msg.id === aiMsgId ? { 
                    ...msg, 
                    summary: data.final.summary, 
                    insights: data.final.insights, 
                    disclaimer: data.final.disclaimer, 
                    streaming: false 
                  } : msg
                ));
              }
              if (data.error) {
                 throw new Error(data.error);
              }
            } catch (e) {
              console.error("Parse error:", e);
            }
          }
        }
      }
      onImageSent();
    } catch (err) {
      setMessages((prev) => prev.map(msg => 
        msg.id === aiMsgId ? { ...msg, text: "Error: " + err.message, streaming: false, disclaimer: DISCLAIMER } : msg
      ));
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="chat-panel">
      <div className="messages">
        {messages.length === 0 && (
          <p className="empty-hint">Describe your symptoms or upload an MRI scan to get started.</p>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`bubble ${msg.role}`}>
            {msg.role === "user" ? (
              <>
                {msg.image && <img src={msg.image} alt="uploaded scan" className="thumb" />}
                <p>{msg.text}</p>
              </>
            ) : (
              <>
                {msg.streaming && <p>{msg.text}</p>}
                {!msg.streaming && msg.summary && <p><strong>Summary:</strong> {msg.summary}</p>}
                {!msg.streaming && msg.insights && <p><strong>Insights:</strong> {msg.insights}</p>}
                {msg.disclaimer && <p className="disclaimer">{msg.disclaimer}</p>}
              </>
            )}
          </div>
        ))}
        {loading && !messages.find(m => m.streaming) && <div className="bubble ai"><p>Analyzing...</p></div>}
        <div ref={bottomRef} />
      </div>

      <div className="input-row">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Describe symptoms, ask about results, or request a hospital search..."
          rows={2}
          disabled={loading}
        />
        <button onClick={sendMessage} disabled={loading || (!input.trim() && !imageBase64)}>
          Send
        </button>
      </div>
    </div>
  );
}
