import { useState } from "react";
import ChatPanel from "./components/ChatPanel";
import ImageUpload from "./components/ImageUpload";
import CaseHistory from "./components/CaseHistory";
import "./App.css";

function generateThreadId() {
  return "thread-" + Math.random().toString(36).slice(2, 10);
}

export default function App() {
  const [threadId] = useState(generateThreadId);
  const [imageBase64, setImageBase64] = useState(null);
  const [activeTab, setActiveTab] = useState("chat");

  return (
    <div className="app">
      <header className="app-header">
        <h1>🏥 Medical AI Assistant</h1>
        <p className="header-sub">Session: {threadId}</p>
      </header>

      <nav className="tabs">
        <button
          className={activeTab === "chat" ? "tab active" : "tab"}
          onClick={() => setActiveTab("chat")}
        >
          Chat
        </button>
        <button
          className={activeTab === "history" ? "tab active" : "tab"}
          onClick={() => setActiveTab("history")}
        >
          Case History
        </button>
      </nav>

      <main className="app-main">
        {activeTab === "chat" && (
          <div className="chat-layout">
            <ImageUpload onImageReady={setImageBase64} currentImage={imageBase64} />
            <ChatPanel
              threadId={threadId}
              imageBase64={imageBase64}
              onImageSent={() => setImageBase64(null)}
            />
          </div>
        )}
        {activeTab === "history" && <CaseHistory />}
      </main>
    </div>
  );
}
