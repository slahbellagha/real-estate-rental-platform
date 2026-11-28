import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { describeFilters, parseSearchQuery } from '../utils/parseSearchQuery.js';

const WELCOME_MESSAGE = {
  from: 'bot',
  text: 'Hi! Tell me what you are looking for and I will set up the search for you.',
};

const SUGGESTIONS = ['Villa in Hammamet', 'S+2 in Tunis under 3500 TND', 'Office in Sousse'];

const NOT_UNDERSTOOD =
  'I could not find a city, property type, bedroom count or budget in that. Try "apartment in Sousse with 2 bedrooms".';

export default function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [draft, setDraft] = useState('');
  const messagesRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  const ask = (text) => {
    const question = text.trim();
    if (!question) return;

    const filters = parseSearchQuery(question);
    const understood = Object.keys(filters).length > 0;
    const reply = understood ? `Here are ${describeFilters(filters)}.` : NOT_UNDERSTOOD;

    setMessages((current) => [...current, { from: 'user', text: question }, { from: 'bot', text: reply }]);
    setDraft('');

    if (understood) navigate({ pathname: '/', search: `?${new URLSearchParams(filters)}` });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    ask(draft);
  };

  return (
    <>
      <button
        type="button"
        className="chat-fab"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? 'Close search assistant' : 'Open search assistant'}
        aria-expanded={open}
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>

      {open && (
        <section className="chat-window" aria-label="Search assistant">
          <header className="chat-window__header">
            <Sparkles size={18} />
            <div>
              <strong>Search Assistant</strong>
              <span>Describe your ideal place</span>
            </div>
          </header>

          <div className="chat-window__messages" ref={messagesRef}>
            {messages.map((message, index) => (
              <p key={index} className={`chat-message chat-message--${message.from}`}>
                {message.text}
              </p>
            ))}
            {messages.length === 1 && (
              <div className="chat-window__suggestions">
                {SUGGESTIONS.map((suggestion) => (
                  <button key={suggestion} type="button" className="pill" onClick={() => ask(suggestion)}>
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form className="chat-window__form" onSubmit={handleSubmit}>
            <input
              className="input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="e.g. Villa in Djerba, 4 bedrooms"
              aria-label="Message"
            />
            <button type="submit" className="btn btn--primary btn--icon" aria-label="Send" disabled={!draft.trim()}>
              <Send size={16} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
