import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { analyzeComplaint, sendChatMessage } from "../features/complaints/complaintsSlice";

const STAGE_MESSAGES = [
  "Extracting complaint fields...",
  "Summarizing the complaint...",
  "Running AI Copilot risk assessment...",
];

function AnalyzingIndicator({ chatStatus }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (chatStatus !== "analyzing") {
      setStage(0);
      return;
    }
    const interval = setInterval(() => setStage((s) => (s + 1) % STAGE_MESSAGES.length), 1300);
    return () => clearInterval(interval);
  }, [chatStatus]);

  if (chatStatus === "analyzing") {
    return <div className="chat-bubble chat-assistant chat-typing">{STAGE_MESSAGES[stage]}</div>;
  }
  if (chatStatus === "thinking") {
    return <div className="chat-bubble chat-assistant chat-typing">Thinking...</div>;
  }
  return null;
}

export default function AIAssistantPanel() {
  const dispatch = useDispatch();
  const hasAnalyzed = useSelector((state) => state.complaints.hasAnalyzed);
  const chatMessages = useSelector((state) => state.complaints.chatMessages);
  const chatStatus = useSelector((state) => state.complaints.chatStatus);

  const [message, setMessage] = useState("");
  const fileInputRef = useRef(null);
  const threadRef = useRef(null);

  const isBusy = chatStatus === "analyzing" || chatStatus === "thinking";

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [chatMessages, chatStatus]);

  const handleSend = () => {
    const trimmed = message.trim();
    if (!trimmed || isBusy) return;
    if (!hasAnalyzed) {
      dispatch(analyzeComplaint({ text: trimmed }));
    } else {
      dispatch(sendChatMessage({ message: trimmed }));
    }
    setMessage("");
  };

  const handleAttachClick = () => {
    if (isBusy) return;
    fileInputRef.current?.click();
  };

  const handleFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (file) dispatch(analyzeComplaint({ file, text: "" }));
    e.target.value = "";
  };

  return (
    <section className="card assistant-card">
      <div className="assistant-header">
        <span className="assistant-icon">✦</span>
        <div className="assistant-header-text">
          <h2>AI Copilot</h2>
          <p className="muted small">Drop complaint files or paste text below.</p>
        </div>
        <span className={hasAnalyzed ? "status-dot status-dot-ready" : "status-dot"} />
      </div>

      <div className="chat-thread" ref={threadRef}>
        <div className="ai-message">
          <span className="ai-avatar">✦</span>
          <p>
            Ready to process new complaints. You can paste the raw email from the customer, or upload a PDF /
            DOCX / EML of the complaint report. I will extract the data and run the initial risk assessment.
          </p>
        </div>

        {chatMessages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "chat-bubble chat-user" : "chat-bubble chat-assistant"}>
            {m.attachment && <div className="attachment-chip">📄 {m.attachment}</div>}
            {m.content}
          </div>
        ))}

        <AnalyzingIndicator chatStatus={chatStatus} />
      </div>

      <div className="chat-input-row">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt,.eml"
          style={{ display: "none" }}
          onChange={handleFileSelected}
        />
        <button className="btn-attach" onClick={handleAttachClick} disabled={isBusy} title="Attach a file">
          📎
        </button>
        <input
          type="text"
          placeholder="Type a message or paste a complaint..."
          value={message}
          disabled={isBusy}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
        />
        <button className="btn-send" onClick={handleSend} disabled={isBusy || !message.trim()}>
          ✓
        </button>
      </div>
      <p className="muted tiny">AI responses may contain errors. Please verify information.</p>
    </section>
  );
}
