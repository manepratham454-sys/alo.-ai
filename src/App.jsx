import { useState, useRef, useEffect } from 'react'
import { Send, Menu, MessageSquare, Sparkles, Image as ImageIcon, Code, Bot, Plus, ChevronDown, User, Loader2 } from 'lucide-react'
import ReactMarkdown from 'react-markdown';
import { CreateMLCEngine } from '@mlc-ai/web-llm';

// We use a small, fast model for the browser
const SELECTED_MODEL = "Llama-3-8B-Instruct-q4f32_1-MLC";

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [engineInitProgress, setEngineInitProgress] = useState(null);
  const [isEngineReady, setIsEngineReady] = useState(false);
  const engineRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, engineInitProgress]);

  // Initialize WebLLM engine on mount
  useEffect(() => {
    const initEngine = async () => {
      try {
        const engine = await CreateMLCEngine(SELECTED_MODEL, {
          initProgressCallback: (progressInfo) => {
            setEngineInitProgress(progressInfo.text);
          }
        });
        engineRef.current = engine;
        setIsEngineReady(true);
        setEngineInitProgress(null);
      } catch (err) {
        console.error("Failed to initialize WebLLM:", err);
        setEngineInitProgress("Failed to load AI model. Please check your internet connection or try a different browser.");
      }
    };
    
    initEngine();
  }, []);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userText = input;
    const newMessages = [...messages, { role: 'user', content: userText }];
    setMessages(newMessages);
    setInput('');
    setIsTyping(true);

    // Image Generation Check
    if (userText.toLowerCase().includes('image') || userText.toLowerCase().includes('draw') || userText.toLowerCase().includes('generate a picture')) {
      const promptText = encodeURIComponent(userText.replace(/generate an image of|draw|generate a picture of|image of/gi, '').trim() || "beautiful futuristic city");
      const imageUrl = `https://pollinations.ai/p/${promptText}?width=800&height=400&seed=${Math.floor(Math.random() * 1000)}`;
      
      const aiResponse = `Here is the image you requested:\n\n![Generated Image](${imageUrl})\n\n*(Generated for free using Pollinations.ai!)*`;
      setMessages([...newMessages, { role: 'ai', content: aiResponse }]);
      setIsTyping(false);
      return;
    }

    // WebLLM Text Generation Check
    if (!isEngineReady || !engineRef.current) {
      setMessages([...newMessages, { role: 'ai', content: "The AI model is still loading in your browser. Please wait a moment and try again!" }]);
      setIsTyping(false);
      return;
    }

    try {
      // Add a placeholder message for streaming
      let currentResponse = "";
      setMessages([...newMessages, { role: 'ai', content: "" }]);

      // Format history for WebLLM
      const chatHistory = newMessages.map(msg => ({
        role: msg.role === 'ai' ? 'assistant' : 'user',
        content: msg.content
      }));

      // Generate completion with streaming
      const chunks = await engineRef.current.chat.completions.create({
        messages: [
          { role: "system", content: "You are ALO, a highly capable AI assistant running directly in the user's browser. You are helpful, brilliant, and concise." },
          ...chatHistory
        ],
        stream: true,
      });

      for await (const chunk of chunks) {
        currentResponse += chunk.choices[0]?.delta?.content || "";
        setMessages([...newMessages, { role: 'ai', content: currentResponse }]);
      }
      
    } catch (err) {
      console.error(err);
      setMessages([...newMessages, { role: 'ai', content: "Sorry, I encountered an error while generating a response." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <div className="sidebar glass">
        <div className="sidebar-header">
          <div className="logo-icon">
            <Sparkles size={20} />
          </div>
          <div className="logo-text">ALO AI</div>
        </div>
        
        <button className="new-chat-btn" onClick={() => setMessages([])}>
          <Plus size={18} />
          New Chat
        </button>

        <div className="history-list">
          <div className="history-item">
            <MessageSquare size={16} />
            React Dashboard UI
          </div>
          <div className="history-item">
            <MessageSquare size={16} />
            Python Script Optimization
          </div>
          <div className="history-item">
            <MessageSquare size={16} />
            Generate Logo Ideas
          </div>
        </div>
      </div>

      {/* Main Area */}
      <div className="main-area">
        <div className="top-nav glass">
          <div className="model-selector" style={{ position: 'relative' }}>
            {isEngineReady ? 'ALO In-Browser (Free)' : 'Loading Model...'} <ChevronDown size={16} />
          </div>
          <div className="user-profile">
            <div className="avatar user">
              <User size={18} />
            </div>
          </div>
        </div>

        <div className="chat-container">
          {messages.length === 0 ? (
            <div className="welcome-screen animate-fade-in">
              <h1 className="welcome-title">How can I help you today?</h1>
              
              {engineInitProgress && (
                <div style={{ padding: '16px', background: 'rgba(139, 92, 246, 0.1)', borderRadius: '12px', border: '1px solid rgba(139, 92, 246, 0.3)', maxWidth: '600px', width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                  <Loader2 className="animate-spin text-accent" size={24} style={{ color: 'var(--accent-color)' }} />
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5' }}>
                    <strong>Downloading AI Model to your Browser...</strong><br/>
                    This only happens once. Please wait while we set up your free, private AI.<br/>
                    <span style={{ fontSize: '0.8rem', opacity: 0.8 }}>{engineInitProgress}</span>
                  </p>
                </div>
              )}

              <div className="suggestion-grid">
                <div className="suggestion-card" onClick={() => setInput("Write a React component for a pricing table")}>
                  <Code size={24} style={{color: 'var(--accent-color)'}} />
                  <div className="suggestion-title">Code Generation</div>
                  <div className="suggestion-desc">Write a React component for a pricing table</div>
                </div>
                <div className="suggestion-card" onClick={() => setInput("Generate an image of a futuristic city")}>
                  <ImageIcon size={24} style={{color: 'var(--accent-color)'}} />
                  <div className="suggestion-title">Image Generation</div>
                  <div className="suggestion-desc">Create a prompt for a futuristic cyber city</div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg, idx) => (
                <div key={idx} className={`message-wrapper ${msg.role} animate-fade-in`}>
                  <div className={`avatar ${msg.role}`}>
                    {msg.role === 'ai' ? <Bot size={20} /> : <User size={20} />}
                  </div>
                  <div className="message-content markdown-body">
                    {msg.content === "" && msg.role === 'ai' ? (
                       <div className="typing-indicator">
                         <div className="dot"></div>
                         <div className="dot"></div>
                         <div className="dot"></div>
                       </div>
                    ) : (
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    )}
                  </div>
                </div>
              ))}
              
              {isTyping && messages[messages.length - 1]?.role !== 'ai' && (
                <div className="message-wrapper ai animate-fade-in">
                  <div className="avatar ai">
                    <Bot size={20} />
                  </div>
                  <div className="message-content">
                    <div className="typing-indicator">
                      <div className="dot"></div>
                      <div className="dot"></div>
                      <div className="dot"></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        <div className="input-area">
          <div className="input-box glass">
            <button className="icon-btn">
              <Plus size={20} />
            </button>
            <div className="textarea-wrapper">
              <textarea 
                placeholder={isEngineReady ? "Message ALO AI..." : "Please wait while the AI model loads..."}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={!isEngineReady && messages.length === 0}
              />
            </div>
            <div className="action-buttons">
              <button className="icon-btn send-btn" onClick={handleSend} disabled={!input.trim() || (!isEngineReady && !input.toLowerCase().includes('image'))}>
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
