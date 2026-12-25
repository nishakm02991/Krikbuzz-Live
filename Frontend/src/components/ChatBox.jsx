
import { useState } from "react";
import { Send, MessageCircle } from "lucide-react";

function ChatBox() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  const handleSend = (e) => {
    e.preventDefault();

    if (!message.trim()) return;

    const newMessage = {
      id: Date.now(),
      text: message.trim(),
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, newMessage]);
    setMessage("");
  };

  return (
    <section className="chat-box">
      <div className="chat-header">
        <MessageCircle size={20} />
        <h2>Fan Chat</h2>
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <p className="chat-empty">No messages yet. Start the conversation!</p>
        ) : (
          messages.map((item) => (
            <div className="chat-message" key={item.id}>
              <p>{item.text}</p>
              <small>{item.time}</small>
            </div>
          ))
        )}
      </div>

      <form className="chat-form" onSubmit={handleSend}>
        <input
          type="text"
          placeholder="Write your message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={300}
        />

        <button type="submit" disabled={!message.trim()}>
          <Send size={18} />
        </button>
      </form>
    </section>
  );
}

export default ChatBox;
