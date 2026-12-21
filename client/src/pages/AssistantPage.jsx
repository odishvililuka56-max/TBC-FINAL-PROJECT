import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, BookmarkCheck, Clock3, GitCompareArrows, Plus, Sparkles, Trash2 } from 'lucide-react';
import api from '../api';
import { getError } from '../utils';
import { useAuth } from '../context/AuthContext';
import AssistantBuildForm from '../components/assistant/AssistantBuildForm';
import AssistantComparePanel from '../components/assistant/AssistantComparePanel';
import AssistantError from '../components/assistant/AssistantError';
import AssistantInput from '../components/assistant/AssistantInput';
import AssistantLoading from '../components/assistant/AssistantLoading';
import AssistantMessage from '../components/assistant/AssistantMessage';
import SuggestionButtons from '../components/assistant/SuggestionButtons';
import './assistant.css';

const welcome = {
  role: 'assistant',
  text: 'გამარჯობა! მე DevShop Smart Assistant ვარ. ვარჩევ მხოლოდ შენს კატალოგში არსებულ აქტიურ პროდუქტებს და მარაგს. მითხარი რა გჭირდება, სასურველი ფასი ან გამოყენების მიზანი.',
};

export default function AssistantPage() {
  const { user, loading: authLoading } = useAuth();
  const [messages, setMessages] = useState([welcome]);
  const [suggestions, setSuggestions] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [savedBuilds, setSavedBuilds] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingBuild, setSavingBuild] = useState(false);
  const [pageError, setPageError] = useState('');
  const [pageNotice, setPageNotice] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    let active = true;
    api.get('/assistant/suggestions')
      .then(({ data }) => { if (active) setSuggestions(data.suggestions); })
      .catch(error => { if (active) setPageError(getError(error)); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (authLoading) return () => { active = false; };
    if (!user) {
      setConversations([]);
      setSavedBuilds([]);
      setConversationId(null);
      setMessages([welcome]);
      return () => { active = false; };
    }
    setConversationId(null);
    setMessages([welcome]);

    Promise.all([
      api.get('/assistant/conversations'),
      api.get('/assistant/saved-builds'),
    ]).then(([historyResponse, buildsResponse]) => {
      if (!active) return;
      setConversations(historyResponse.data.items);
      setSavedBuilds(buildsResponse.data.items);
    }).catch(error => {
      if (active) setPageError(getError(error));
    });
    return () => { active = false; };
  }, [user, authLoading]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const appendResult = (text, result) => setMessages(current => [...current, { role: 'assistant', text, result }]);

  const refreshConversations = async () => {
    const { data } = await api.get('/assistant/conversations');
    setConversations(data.items);
  };

  const send = async (value = input) => {
    const message = value.trim();
    if (!message || loading) return;
    setMessages(current => [...current, { role: 'user', text: message }]);
    setInput('');
    setLoading(true);
    setPageError('');
    try {
      const { data } = await api.post('/assistant/recommend', {
        message,
        ...(conversationId ? { conversationId } : {}),
      });
      if (data.conversationId) setConversationId(data.conversationId);
      appendResult(data.message, data);
      if (user) refreshConversations().catch(error => setPageError(getError(error)));
    } catch (error) {
      appendResult(getError(error));
    } finally {
      setLoading(false);
    }
  };

  const runBuild = async preferences => {
    const prompt = `PC Build: ${preferences.budget} GEL, ${preferences.useCase}`;
    setMessages(current => [...current, { role: 'user', text: prompt }]);
    setLoading(true);
    setPageError('');
    try {
      const { data } = await api.post('/assistant/build', {
        ...preferences,
        ...(conversationId ? { conversationId } : {}),
      });
      if (data.conversationId) setConversationId(data.conversationId);
      appendResult(data.message || 'კონფიგურაციის შედეგი', data);
      if (user) refreshConversations().catch(error => setPageError(getError(error)));
    } catch (error) {
      appendResult(getError(error));
    } finally {
      setLoading(false);
    }
  };

  const compare = async productIds => {
    const prompt = `შედარება: ${productIds.length} პროდუქტი`;
    setMessages(current => [...current, { role: 'user', text: prompt }]);
    setLoading(true);
    setPageError('');
    try {
      const { data } = await api.post('/assistant/compare', {
        productIds,
        ...(conversationId ? { conversationId } : {}),
      });
      if (data.conversationId) setConversationId(data.conversationId);
      appendResult(data.message, data);
      if (user) refreshConversations().catch(error => setPageError(getError(error)));
    } catch (error) {
      appendResult(getError(error));
    } finally {
      setLoading(false);
    }
  };

  const openConversation = async id => {
    if (loading) return;
    setLoading(true);
    setPageError('');
    setPageNotice('');
    try {
      const { data } = await api.get(`/assistant/conversations/${id}`);
      setConversationId(data.conversation.id);
      setMessages(data.conversation.messages.length ? data.conversation.messages : [welcome]);
      setMode('');
    } catch (error) {
      setPageError(getError(error));
    } finally {
      setLoading(false);
    }
  };

  const deleteConversation = async (event, id) => {
    event.stopPropagation();
    if (!window.confirm('წავშალოთ ჩატის ისტორია?')) return;
    setPageError('');
    try {
      await api.delete(`/assistant/conversations/${id}`);
      setConversations(items => items.filter(item => item.id !== id));
      if (conversationId === id) {
        setConversationId(null);
        setMessages([welcome]);
      }
    } catch (error) {
      setPageError(getError(error));
    }
  };

  const saveBuild = async buildInput => {
    if (!user || savingBuild) return;
    setSavingBuild(true);
    setPageError('');
    setPageNotice('');
    try {
      const { data } = await api.post('/assistant/saved-builds', buildInput);
      setSavedBuilds(items => [data.build, ...items]);
      setPageNotice('PC Build შენახულია შენს ანგარიშში.');
    } catch (error) {
      setPageError(getError(error));
    } finally {
      setSavingBuild(false);
    }
  };

  const openSavedBuild = build => {
    setMessages(current => [...current, {
      role: 'assistant',
      text: `${build.name} · შენახული კონფიგურაცია. გაითვალისწინე, რომ ფასები და მარაგი შეიძლება შეცვლილი იყოს.`,
      result: { status: 'ready', configuration: build.configuration, buildInput: build.input },
    }]);
  };

  const deleteSavedBuild = async id => {
    setPageError('');
    try {
      await api.delete(`/assistant/saved-builds/${id}`);
      setSavedBuilds(items => items.filter(item => item.id !== id));
    } catch (error) {
      setPageError(getError(error));
    }
  };

  const startNewConversation = () => {
    setConversationId(null);
    setMessages([welcome]);
    setInput('');
    setMode('');
    setPageError('');
    setPageNotice('');
  };

  const selectSuggestion = suggestion => {
    if (suggestion.action === 'compare') setMode('compare');
    else send(suggestion.message);
  };

  return (
    <main className="assistant-page">
      <div className="assistant-page-glow"/>
      <div className="container assistant-layout">
        <header className="assistant-hero">
          <div className="assistant-brand-icon"><Sparkles size={23}/></div>
          <div>
            <span className="assistant-kicker">DATABASE-DRIVEN · NO EXTERNAL AI API</span>
            <h1>DEVSHOP SMART ASSISTANT</h1>
            <p>წესებზე დაფუძნებული პროდუქტის შერჩევა და კონფიგურაცია შენი MongoDB კატალოგიდან.</p>
          </div>
          <span className="assistant-live"><i/> კატალოგთან დაკავშირებული</span>
        </header>

        <div className="assistant-quick-actions">
          <button type="button" className={mode === 'build' ? 'active' : ''} onClick={() => setMode(mode === 'build' ? '' : 'build')}><Bot size={16}/> PC კონფიგურაცია</button>
          <button type="button" className={mode === 'compare' ? 'active' : ''} onClick={() => setMode(mode === 'compare' ? '' : 'compare')}><GitCompareArrows size={16}/> პროდუქტების შედარება</button>
          <span>რეკომენდაციები ეყრდნობა მხოლოდ კატალოგში არსებულ ფასსა და სპეციფიკაციებს.</span>
        </div>

        {user ? (
          <section className="assistant-library">
            <header>
              <div><span className="assistant-kicker">YOUR DEVSHOP</span><h2>ჩატის ისტორია და შენახული Build-ები</h2></div>
              <button type="button" onClick={startNewConversation}><Plus size={15}/> ახალი ჩატი</button>
            </header>
            <div className="assistant-library-columns">
              <div className="assistant-library-list">
                <h3><Clock3 size={15}/> ჩატის ისტორია <small>{conversations.length}/50</small></h3>
                {conversations.length ? conversations.map(item => (
                  <div className={`assistant-library-row ${conversationId === item.id ? 'selected' : ''}`} key={item.id}>
                    <button type="button" onClick={() => openConversation(item.id)} disabled={loading}>
                      <strong>{item.title}</strong><small>{item.preview}</small>
                    </button>
                    <button className="assistant-library-delete" type="button" aria-label="ჩატის წაშლა" onClick={event => deleteConversation(event, item.id)}><Trash2 size={14}/></button>
                  </div>
                )) : <p className="assistant-library-empty">შენახული ჩატი ჯერ არ გაქვს.</p>}
              </div>
              <div className="assistant-library-list">
                <h3><BookmarkCheck size={15}/> შენახული PC Build-ები <small>{savedBuilds.length}/20</small></h3>
                {savedBuilds.length ? savedBuilds.map(build => (
                  <div className="assistant-library-row" key={build.id}>
                    <button type="button" onClick={() => openSavedBuild(build)}>
                      <strong>{build.name}</strong><small>{build.configuration.parts.length} კომპონენტი · {new Intl.NumberFormat('ka-GE').format(build.configuration.total)} ₾</small>
                    </button>
                    <button className="assistant-library-delete" type="button" aria-label="Build-ის წაშლა" onClick={() => deleteSavedBuild(build.id)}><Trash2 size={14}/></button>
                  </div>
                )) : <p className="assistant-library-empty">შენახული Build ჯერ არ გაქვს.</p>}
              </div>
            </div>
          </section>
        ) : !authLoading ? (
          <div className="assistant-account-hint">
            <span>შესვლა შეინახავს ჩატის ისტორიასა და შენს PC Build-ებს ანგარიშში.</span>
            <Link to="/login">შესვლა / რეგისტრაცია</Link>
          </div>
        ) : null}

        {mode === 'build' && <AssistantBuildForm onSubmit={runBuild} loading={loading}/>}
        {mode === 'compare' && <AssistantComparePanel onCompare={compare} loading={loading}/>}

        <section className="assistant-chat-shell" aria-label="Smart Assistant ჩატი">
          <div className="assistant-chat-heading"><span><Bot size={18}/></span><div><strong>DevShop Smart Assistant</strong><small>პროდუქტების მონაცემები MongoDB კატალოგიდან</small></div><i/></div>
          <div className="assistant-chat-messages">
            {messages.map((message, index) => (
              <AssistantMessage
                key={`${index}-${message.text.slice(0, 20)}`}
                message={message}
                canSaveBuild={Boolean(user)}
                savingBuild={savingBuild}
                onSaveBuild={saveBuild}
              />
            ))}
            {loading && <AssistantLoading/>}
            <div ref={scrollRef}/>
          </div>
          {suggestions.length > 0 && <SuggestionButtons suggestions={suggestions} onSelect={selectSuggestion} disabled={loading}/>}
          {pageError && <AssistantError>{pageError}</AssistantError>}
          {pageNotice && <p className="assistant-notice">{pageNotice}</p>}
          <AssistantInput value={input} onChange={setInput} onSubmit={event => { event.preventDefault(); send(); }} disabled={loading}/>
          <p className="assistant-disclaimer">ეს არის deterministic recommendation სისტემა და არა generative AI მოდელი. დემო ფასი ან მარაგი რეალურ შეთავაზებას არ ადასტურებს.</p>
        </section>
      </div>
    </main>
  );
}
