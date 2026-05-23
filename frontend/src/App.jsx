import { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import ReactMarkdown from 'react-markdown'; 
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import './App.css';

const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);

function App() {
  const [session, setSession] = useState(null);
  const [chat, setChat] = useState(() => {
    // FITUR: Ambil chat lama dari localstorage biar gak ilang pas refresh
    const savedChat = localStorage.getItem('hello_hack_session');
    return savedChat ? JSON.parse(savedChat) : [];
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [authData, setAuthData] = useState({ email: '', password: '', isRegister: false });
  const chatContainerRef = useRef(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSession(session));
    return () => subscription.unsubscribe();
  }, []);

  // FITUR: Simpan chat ke localstorage tiap kali ada update
  useEffect(() => {
    localStorage.setItem('hello_hack_session', JSON.stringify(chat));
    // Auto scroll ke paling bawah
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [chat, loading]);

  const handleAuth = async (e) => {
    e.preventDefault();
    const { email, password, isRegister } = authData;
    const { error } = isRegister 
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (error) alert(error.message);
  };

  const sendChat = async () => {
    if (!input.trim() || loading) return;
    
    const userMsg = { role: 'user', text: input, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    setChat(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput('');
    setLoading(true);

    try {
      // Pastikan backend lu jalan di port 5000
      const res = await axios.post('http://localhost:5000/api/chat', { 
        message: currentInput,
        history: chat.map(c => ({ role: c.role, text: c.text })) 
      });
      
      setChat(prev => [...prev, { 
        role: 'assistant', 
        text: res.data.reply, 
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
      }]);
    } catch (err) {
      setChat(prev => [...prev, { role: 'assistant', text: '❌ CORE ERROR: Gagal akses neural link (Backend/API Mati).', time: 'SYSTEM' }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if(window.confirm("Format database chat?")) {
      setChat([]);
      localStorage.removeItem('hello_hack_session');
    }
  };

  if (!session) {
    return (
      <div className="bg-[#050505] h-screen flex items-center justify-center text-white font-mono p-6">
        <form onSubmit={handleAuth} className="p-10 bg-[#0d0d0d] border border-white/5 rounded-[2.5rem] w-full max-w-md shadow-[0_0_50px_rgba(0,0,0,0.5)]">
          <h2 className="text-3xl font-black mb-2 italic tracking-tighter text-blue-600">AQUARIUS-AI</h2>
          <p className="text-[10px] text-gray-500 mb-8 tracking-[0.3em] uppercase">Secure Neural Interface v2.0</p>
          
          <div className="space-y-4">
            <input type="email" placeholder="ENCRYPTED_EMAIL" className="w-full p-4 bg-black border border-white/5 rounded-2xl focus:border-blue-600 outline-none transition-all placeholder:text-gray-700"
              onChange={(e) => setAuthData({...authData, email: e.target.value})} required />
            <input type="password" placeholder="ACCESS_KEY" className="w-full p-4 bg-black border border-white/5 rounded-2xl focus:border-blue-600 outline-none transition-all placeholder:text-gray-700"
              onChange={(e) => setAuthData({...authData, password: e.target.value})} required />
          </div>

          <button className="w-full mt-8 bg-blue-600 hover:bg-white hover:text-blue-600 p-4 rounded-2xl font-black transition-all shadow-[0_10px_20px_rgba(37,99,235,0.2)]">
            {authData.isRegister ? 'INITIALIZE REGISTER' : 'ESTABLISH LINK'}
          </button>
          
          <p className="mt-6 text-[10px] text-center cursor-pointer text-gray-600 hover:text-blue-400 tracking-widest uppercase transition-colors" 
             onClick={() => setAuthData({...authData, isRegister: !authData.isRegister})}>
            {authData.isRegister ? '> Back to Login' : '> No Access? Register'}
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#050505] flex flex-col text-white font-sans overflow-hidden">
      {/* Header */}
      <header className="px-8 py-5 border-b border-white/5 flex justify-between items-center bg-black/50 backdrop-blur-xl z-20">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-3 h-3 bg-blue-600 rounded-full animate-pulse"></div>
            <div className="absolute inset-0 w-3 h-3 bg-blue-600 rounded-full animate-ping opacity-50"></div>
          </div>
          <h1 className="font-black italic tracking-[0.3em] text-lg">AQUARIUS-AI</h1>
        </div>
        <div className="flex gap-4">
          <button onClick={clearChat} className="px-4 py-2 text-[10px] font-bold text-gray-500 hover:text-white transition-colors uppercase tracking-widest">Clear Log</button>
          <button onClick={() => supabase.auth.signOut()} className="px-6 py-2 bg-red-600/10 border border-red-600/20 text-red-500 rounded-full text-[10px] font-black hover:bg-red-600 hover:text-white transition-all uppercase tracking-widest">Terminate</button>
        </div>
      </header>

      {/* Chat Area */}
      <main ref={chatContainerRef} className="flex-1 overflow-y-auto p-6 md:p-12 space-y-10 scrollbar-hide">
        {chat.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-20">
            <h2 className="text-4xl font-black italic tracking-tighter mb-2">READY TO HACK</h2>
            <p className="text-xs tracking-[0.5em] uppercase">Waiting for input instruction...</p>
          </div>
        )}

        {chat.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
            <div className={`group relative max-w-[90%] md:max-w-[75%] p-6 rounded-[2rem] ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-[#0d0d0d] border border-white/5 text-gray-200 rounded-bl-none shadow-2xl'}`}>
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] font-black tracking-[0.2em] opacity-50 uppercase">{msg.role}</span>
                <span className="text-[9px] opacity-30 font-mono">{msg.time}</span>
              </div>
              
              {/* FITUR: Render Markdown & Code Highlighting */}
              <div className="text-sm md:text-base leading-relaxed overflow-x-auto">
                <ReactMarkdown components={{
                  code({inline, className, children, ...props}) {
                    const match = /language-(\w+)/.exec(className || '');
                    return !inline && match ? (
                      <div className="relative my-4">
                        <div className="absolute right-4 top-4 text-[10px] font-bold text-gray-600 uppercase z-10">{match[1]}</div>
                        <SyntaxHighlighter style={atomDark} language={match[1]} PreTag="div" className="!rounded-2xl !bg-black/80 !p-6 border border-white/5 !m-0" {...props}>
                          {String(children).replace(/\n$/, '')}
                        </SyntaxHighlighter>
                      </div>
                    ) : ( <code className="bg-white/10 px-1.5 py-0.5 rounded text-blue-400 font-mono text-sm" {...props}>{children}</code> )
                  }
                }}>{msg.text}</ReactMarkdown>
              </div>
            </div>
          </div>
        ))}
        
        {/* FITUR: Animasi Typing Indicator */}
        {loading && (
          <div className="flex justify-start animate-pulse">
            <div className="bg-[#0d0d0d] p-6 rounded-[2rem] rounded-bl-none border border-white/5 flex gap-2 items-center">
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce"></div>
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <span className="text-[10px] ml-2 font-black text-blue-500 tracking-widest uppercase italic">Analyzing...</span>
            </div>
          </div>
        )}
      </main>

      {/* Input Area */}
      <footer className="p-8 bg-gradient-to-t from-black via-black/80 to-transparent">
        <div className="max-w-5xl mx-auto relative group">
          <input 
            value={input} 
            onChange={(e) => setInput(e.target.value)} 
            onKeyDown={(e) => e.key === 'Enter' && sendChat()} 
            placeholder="Execute instruction line..." 
            className="w-full bg-[#0d0d0d] border border-white/10 py-5 pl-8 pr-32 rounded-full outline-none focus:border-blue-600/50 focus:ring-1 focus:ring-blue-600/20 transition-all shadow-2xl placeholder:text-gray-700 font-mono" 
          />
          <button 
            onClick={sendChat} 
            disabled={loading}
            className="absolute right-2 top-2 bottom-2 bg-blue-600 hover:bg-white hover:text-blue-600 px-8 rounded-full font-black text-[10px] tracking-[0.2em] transition-all active:scale-95 uppercase disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          >
            {loading ? 'BUSY' : 'EXECUTE'}
          </button>
        </div>
        <p className="text-center text-[9px] text-gray-700 mt-4 tracking-[0.3em] uppercase">Authorized Access Only • Hello.Hack.AI © 2026</p>
      </footer>
    </div>
  );
}

export default App;