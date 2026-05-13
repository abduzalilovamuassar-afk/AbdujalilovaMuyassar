/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  Coffee, 
  Gamepad2, 
  MessageSquare, 
  Volume2, 
  VolumeX, 
  Send, 
  Leaf, 
  Brain, 
  CloudRain,
  Wind,
  Library,
  Users,
  ChevronRight,
  Info,
  Clock,
  Quote
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";

// --- Types ---
type Tab = 'chat' | 'library' | 'group' | 'zen' | 'game';

interface Message {
  role: 'user' | 'bot';
  text: string;
}

interface Reader {
  id: string;
  name: string;
  avatar: string;
  readingBook: string;
}

interface Book {
  id: string;
  title: string;
  author: string;
  desc: string;
  cover: string;
  category: string;
}

interface Category {
  id: string;
  title: string;
  icon: string;
  color: string;
  books: Book[];
}

// --- Data ---
const ALL_BOOKS: Book[] = [
  { id: '1', title: 'O\'tgan kunlar', author: 'Abdulla Qodiriy', category: 'Badiiy', desc: 'O\'zbek romanchiligining cho\'qqisi - sevgi va sadoqat qissasi.', cover: '📖' },
  { id: '2', title: 'Yulduzli tunlar', author: 'Pirimqul Qodirov', category: 'Tarixiy', desc: 'Boburning yurt sog\'inchi va saltanat tashvishlari haqida.', cover: '📜' },
  { id: '3', title: 'Kecha va kunduz', author: 'Cho\'lpon', category: 'Badiiy', desc: 'Jadid adabiyotining eng yirik namunalaridan biri.', cover: '📓' },
  { id: '4', title: 'Shum bola', author: 'G\'afur G\'ulom', category: 'Komediya', desc: 'O\'zbek kinosi va adabiyotining eng quvnoq qahramoni.', cover: '🧒' },
  { id: '5', title: 'Sariq devni minib', author: 'Xudoyberdi To\'xtaboyev', category: 'Komediya', desc: 'Sehrli qalpoqcha va qiziqarli sarguzashtlar.', cover: '🚲' },
  { id: '6', title: 'Alisher Navoiy', author: 'Uygun va Izzat Sulton', category: 'Drama', desc: 'Buyuk mutafakkir shoirning hayoti va ijodi.', cover: '🕯️' },
  { id: '7', title: 'Vatanparvar', author: 'G\'ulom Zafariy', category: 'Drama', desc: 'Tarixiy va ijtimoiy kurashlar tasviri.', cover: '⚔️' },
  { id: '8', title: 'Temur tuzuklari', author: 'Amir Temur', category: 'Tarixiy', desc: 'Buyuk sarkardaning boshqaruv qoidalari.', cover: '👑' },
  { id: '9', title: 'Boburnoma', author: 'Zahiriddin Muhammad Bobur', category: 'Tarixiy', desc: 'Esdaliklar, tabiat va insoniyat tarixi.', cover: '🗺️' },
  { id: '10', title: 'Iqrornoma', author: 'Lev Tolstoy', category: 'Falsafa', desc: 'Inson hayoti va ma\'nosi haqidagi chuqur o\'ylar.', cover: '🧠' },
  { id: '11', title: 'Jinoyat va jazo', author: 'Fedor Dostoyevskiy', category: 'Jahon', desc: 'Inson ruhiyatining eng tub qatlamlari.', cover: '⚖️' },
  { id: '12', title: 'Kichik shahzoda', author: 'Antuan de Sent-Ekzyuperi', category: 'Hikoya', desc: 'Kattalar va bolalar uchun birdek qadrli ertak.', cover: '🦊' }
];

const READERS_DATA: Reader[] = [
  { id: 'r1', name: 'Alisher', avatar: '👨‍🎓', readingBook: 'O\'tgan kunlar' },
  { id: 'r2', name: 'Malika', avatar: '👩‍🏫', readingBook: 'Yulduzli tunlar' },
  { id: 'r3', name: 'Jasur', avatar: '👨‍💻', readingBook: 'Boburnoma' },
  { id: 'r4', name: 'Sevara', avatar: '👩‍🔬', readingBook: 'Kichik shahzoda' },
  { id: 'r5', name: 'Bekzod', avatar: '👨‍🎨', readingBook: 'Shum bola' }
];

const LIBRARY_DATA: Category[] = [
  {
    id: 'featured',
    title: 'Kitoblar Xazinasi',
    icon: '💎',
    color: 'from-brand-brown-medium to-brand-brown-dark',
    books: ALL_BOOKS.slice(0, 12)
  },
  {
    id: 'badiiy',
    title: 'Badiiy Adabiyot',
    icon: '✨',
    color: 'from-brand-brown-medium/80 to-brand-brown-dark/80',
    books: ALL_BOOKS.filter(b => b.category === 'Badiiy' || b.category === 'Jahon')
  },
  {
    id: 'tarix',
    title: 'Tarixiy Meros',
    icon: '🏛️',
    color: 'from-brand-brown-dark to-brand-brown-deep',
    books: ALL_BOOKS.filter(b => b.category === 'Tarixiy')
  }
];

// --- Components ---

const LibrarianChat = () => {
  const [subView, setSubView] = useState<'chat' | 'readers'>('chat');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: 'Salom! Mening ismim Aqlli Hamroh. Bugun sizga kitob tanlashda yoki shunchaki dam olishda yordam beraman. Kutubxonamizda hozir ko\'plab do\'stlaringiz ham mutolaa qilishmoqda!' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, subView]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: "user", parts: [{ text: userMsg }] }],
        config: { systemInstruction: "Siz mehribon virtual kutubxonachisiz. O'zbek tilida gapiring." }
      });
      setMessages(prev => [...prev, { role: 'bot', text: response.text || "Kechirasiz, biroz tushunmadim." }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'bot', text: "Aloqa uzildi, birozdan so'ng urinib ko'ramiz." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-brand-brown-light rounded-3xl overflow-hidden shadow-sm">
      <div className="p-6 bg-brand-brown-deep text-white flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-brown-medium flex items-center justify-center">
              <Library size={24} />
            </div>
            <div>
              <h3 className="font-bold text-lg font-serif">Aqlli Hamroh</h3>
              <p className="text-xs text-brand-brown-muted/60">Onlayn muloqot</p>
            </div>
          </div>
          <div className="flex bg-brand-brown-dark p-1 rounded-xl">
            <button 
              onClick={() => setSubView('chat')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${subView === 'chat' ? 'bg-brand-brown-medium text-white shadow-lg' : 'text-brand-brown-muted/50 hover:text-white'}`}
            >
              CHAT
            </button>
            <button 
              onClick={() => setSubView('readers')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${subView === 'readers' ? 'bg-brand-brown-medium text-white shadow-lg' : 'text-brand-brown-muted/50 hover:text-white'}`}
            >
              O'QIYOTGANLAR
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          {subView === 'chat' ? (
            <motion.div 
              key="chat" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
              className="h-full flex flex-col"
            >
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] p-4 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-brand-brown-medium text-white rounded-tr-none' : 'bg-brand-brown-muted text-brand-brown-deep rounded-tl-none border border-brand-brown-muted'}`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isTyping && <div className="text-xs text-brand-brown-medium italic">Yozmoqda...</div>}
              </div>
              <div className="p-4 bg-brand-brown-light border-t border-brand-brown-muted flex gap-3">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Xabar yozing..."
                  className="flex-1 bg-brand-brown-muted/30 border-none rounded-2xl px-6 py-4 text-sm focus:ring-2 focus:ring-brand-brown-medium transition-all font-medium text-brand-brown-deep"
                />
                <button onClick={handleSend} className="w-14 h-14 bg-brand-brown-medium text-white rounded-2xl flex items-center justify-center hover:bg-brand-brown-dark transition-all">
                  <Send size={24} />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="readers" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="h-full p-8 overflow-y-auto scrollbar-hide"
            >
              <h4 className="text-2xl font-black text-brand-brown-deep mb-8 font-serif">Hozir kimlar o'qimoqda?</h4>
              <div className="grid gap-4">
                {READERS_DATA.map(reader => (
                  <div key={reader.id} className="flex items-center justify-between p-6 bg-brand-brown-muted/20 rounded-3xl border border-brand-brown-muted/40 group hover:bg-brand-brown-muted/50 transition-colors">
                    <div className="flex items-center gap-5">
                      <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-3xl shadow-sm">
                        {reader.avatar}
                      </div>
                      <div>
                        <p className="font-bold text-brand-brown-deep">{reader.name}</p>
                        <p className="text-sm text-brand-brown-medium font-bold">"{reader.readingBook}"</p>
                      </div>
                    </div>
                    <div className="px-4 py-2 bg-brand-brown-medium text-white text-[10px] font-black rounded-full uppercase tracking-widest">
                      O'qimoqda
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};


const LibraryView = () => {
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  return (
    <div className="h-full flex flex-col p-6 md:p-14 bg-brand-brown-light overflow-y-auto scrollbar-hide">
      <AnimatePresence mode="wait" initial={false}>
        {!selectedCategory ? (
          <motion.div 
            key="categories"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="space-y-10"
          >
            <div className="space-y-2 px-2">
              <h2 className="text-4xl font-black text-brand-brown-deep tracking-tight font-serif">Asosiy Katalog</h2>
              <p className="text-brand-brown-medium/70 text-lg">Sevimli janringizni tanlang va mutolaadan zavqlaning</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pb-10">
              {LIBRARY_DATA.map((cat) => (
                <button
                  key={cat.id}
                  id={`cat-${cat.id}`}
                  onClick={() => setSelectedCategory(cat)}
                  className={`group relative p-10 rounded-[3rem] bg-gradient-to-br ${cat.color} text-white shadow-2xl shadow-brand-brown-medium/10 text-left overflow-hidden transition-all duration-500 hover:scale-[1.03] active:scale-[0.97] cursor-pointer`}
                >
                  <div className="text-6xl mb-8 transform group-hover:scale-110 transition-transform duration-700">
                    {cat.icon}
                  </div>
                  <h3 className="text-2xl font-bold mb-3 font-serif">{cat.title}</h3>
                  <p className="text-xs opacity-80 uppercase tracking-[0.2em] font-black">
                    {cat.books.length} asarlar to'plami
                  </p>
                  <div className="absolute -right-6 -bottom-6 opacity-10 rotate-12 scale-150 transform group-hover:rotate-45 transition-transform duration-1000">
                    <BookOpen size={120} />
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        ) : !selectedBook ? (
          <motion.div 
            key="books"
            initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}
            className="flex flex-col h-full"
          >
            <button 
              onClick={() => setSelectedCategory(null)}
              className="flex items-center gap-4 text-brand-brown-medium font-black text-sm mb-12 hover:translate-x-[-6px] transition-all w-fit group"
            >
              <div className="w-10 h-10 rounded-2xl bg-brand-brown-muted flex items-center justify-center group-hover:bg-brand-brown-muted/80 transition-colors">
                <ChevronRight size={18} className="rotate-180" />
              </div>
              TOIFALARGA QAYTISH
            </button>
            <div className="flex items-center gap-6 mb-12">
              <span className="text-5xl drop-shadow-xl animate-bounce-slow">{selectedCategory.icon}</span>
              <h2 className="text-5xl font-black text-brand-brown-deep tracking-tight font-serif">{selectedCategory.title}</h2>
            </div>
            <div className="grid grid-cols-1 gap-6 pb-12">
              {selectedCategory.books.map((book) => (
                <button
                  key={book.id}
                  id={`book-${book.id}`}
                  onClick={() => setSelectedBook(book)}
                  className="w-full flex items-center gap-8 p-8 bg-brand-brown-muted/20 border border-brand-brown-muted/50 rounded-[2.5rem] hover:bg-white hover:border-brand-brown-medium/30 hover:shadow-2xl hover:shadow-brand-brown-medium/5 transition-all text-left group"
                >
                  <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center text-5xl shadow-xl border border-white group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                    {book.cover}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-black text-brand-brown-deep group-hover:text-brand-brown-medium transition-colors mb-1 font-serif">
                      {book.title}
                    </h4>
                    <p className="text-base text-brand-brown-medium/60 font-bold">{book.author}</p>
                  </div>
                  <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center text-brand-brown-medium opacity-0 group-hover:opacity-100 transition-all translate-x-10 group-hover:translate-x-0 shadow-lg">
                    <ChevronRight size={28} />
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="details"
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.1 }}
            className="flex flex-col h-full bg-brand-brown-muted/30 rounded-[4rem] p-12 border border-brand-brown-muted/50"
          >
            <button 
              onClick={() => setSelectedBook(null)}
              className="flex items-center gap-4 text-brand-brown-medium font-black text-sm mb-16 hover:translate-x-[-6px] transition-all w-fit group"
            >
              <div className="w-10 h-10 rounded-2xl bg-white shadow-xl flex items-center justify-center group-hover:bg-brand-brown-light transition-colors">
                <ChevronRight size={18} className="rotate-180" />
              </div>
              RO'YXATGA QAYTISH
            </button>
            <div className="flex flex-col items-center text-center">
              <motion.div 
                initial={{ rotate: -10, y: 20 }}
                animate={{ rotate: -3, y: 0 }}
                className="w-56 h-72 bg-white rounded-[2.5rem] flex items-center justify-center text-9xl shadow-[0_50px_100px_-20px_rgba(60,42,33,0.2)] mb-14 border-[10px] border-white relative"
              >
                {selectedBook.cover}
                <div className="absolute -inset-2 border-2 border-brand-brown-muted/30 rounded-[2.7rem] pointer-events-none" />
              </motion.div>
              <h2 className="text-5xl font-black text-brand-brown-deep mb-4 tracking-tight font-serif">{selectedBook.title}</h2>
              <p className="text-2xl font-black text-brand-brown-medium mb-12 uppercase tracking-widest">{selectedBook.author}</p>
              <div className="max-w-xl text-brand-brown-medium/70 leading-relaxed text-xl mb-16 font-medium italic">
                "{selectedBook.desc}"
              </div>
              <button className="px-16 py-6 bg-brand-brown-deep text-white rounded-[2rem] font-bold text-xl hover:bg-brand-brown-medium hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-brand-brown-medium/20 w-full max-w-sm">
                Mutolaani boshlash
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const GroupView = () => {
  const [selectedGroup, setSelectedGroup] = useState<any | null>(null);

  const groups = [
    { id: '1', icon: '👥', title: 'Savol-javob guruhi', members: '24', color: 'bg-brand-brown-muted/30', text: 'text-brand-brown-medium', desc: 'Darslardagi qiyin mavzularni birga tahlil qilamiz.', detail: 'Bu guruhda asosan aniq fanlar va ijtimoiy mavzularda bahs-munozaralar olib boriladi. Har kuni soat 20:00 da "Kunning asosiy savoli" rukni bo\'lib o\'tadi.' },
    { id: '2', icon: '☕', title: 'Kofe tanaffusi', members: '8', color: 'bg-brand-brown-muted/40', text: 'text-brand-brown-medium', desc: 'Shunchaki hayotiy suhbatlar va dam olish.', detail: 'Talabalar hayotidagi qiziqarli voqealar, xobbi va yangi rejalar haqida erkin suhbatlashish uchun qulay makon.' },
    { id: '3', icon: '🎨', title: 'Ijodiy ustaxona', members: '15', color: 'bg-brand-brown-muted/20', text: 'text-brand-brown-medium', desc: 'Kitoblar taqdimoti va ijodiy fikrlar almashinuvi.', detail: 'Yangi asarlar sharhi, she\'riyat kechalari va ijodiy loyihalar markazi. Har yakshanba "Hafta kitobi" muhokamasi bo\'ladi.' },
  ];

  return (
    <div className="h-full flex flex-col p-10 bg-brand-brown-light overflow-y-auto scrollbar-hide">
      <AnimatePresence mode="wait">
        {!selectedGroup ? (
          <motion.div 
            key="list" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="space-y-12"
          >
            <div className="space-y-2">
              <h2 className="text-4xl font-black text-brand-brown-deep tracking-tight font-serif">Jamoat Guruhlari</h2>
              <p className="text-brand-brown-medium/70 text-lg">Hamfikrlar bilan bir jamoa bo'lib tanaffus qiling</p>
            </div>
            <div className="grid gap-6">
              {groups.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedGroup(item)}
                  className={`p-10 ${item.color} rounded-[3rem] border border-white flex flex-col gap-6 group text-left hover:shadow-2xl hover:shadow-brand-brown-medium/10 transition-all`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-4xl shadow-sm group-hover:scale-110 transition-transform">
                      {item.icon}
                    </div>
                    <div className="px-6 py-2 bg-white rounded-full text-[10px] font-black uppercase tracking-widest text-brand-brown-medium/50">
                      {item.members} ONLAYN
                    </div>
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-brand-brown-deep mb-2 font-serif">{item.title}</h3>
                    <p className="text-brand-brown-medium/80 font-medium leading-relaxed">{item.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="detail" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }}
            className="h-full flex flex-col"
          >
            <button 
              onClick={() => setSelectedGroup(null)}
              className="flex items-center gap-4 text-brand-brown-medium font-black text-xs mb-12 hover:translate-x-[-6px] transition-all w-fit group"
            >
              <div className="w-10 h-10 rounded-2xl bg-brand-brown-muted/50 flex items-center justify-center group-hover:bg-brand-brown-muted">
                <ChevronRight size={18} className="rotate-180" />
              </div>
              RO'YXATGA QAYTISH
            </button>
            <div className={`p-12 ${selectedGroup.color} rounded-[4rem] border border-white space-y-10 shadow-2xl shadow-brand-brown-medium/5`}>
              <div className="w-24 h-24 bg-white rounded-[2rem] flex items-center justify-center text-5xl shadow-xl">
                {selectedGroup.icon}
              </div>
              <div>
                <h3 className="text-4xl font-black text-brand-brown-deep mb-4 font-serif">{selectedGroup.title}</h3>
                <p className="text-brand-brown-medium text-xl leading-relaxed font-medium">
                  {selectedGroup.detail}
                </p>
              </div>
              <div className="flex gap-4">
                <button className="flex-1 py-6 bg-brand-brown-deep text-white rounded-[2rem] font-black text-sm uppercase tracking-widest hover:bg-brand-brown-medium transition-all shadow-xl shadow-brand-brown-medium/10">
                  Guruhga Kirish
                </button>
                <button className="w-20 h-20 bg-white rounded-[2rem] flex items-center justify-center text-brand-brown-medium/50 hover:text-brand-brown-medium transition-all shadow-sm">
                  <Info size={28} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ZenZone = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mood, setMood] = useState<'rain' | 'ocean' | 'forest'>('forest');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const moods = {
    rain: { 
      icon: CloudRain, 
      label: 'Yomg\'ir', 
      desc: 'Sokin tomchilar',
      image: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&q=80&w=800',
      color: 'bg-blue-900/40',
      audio: 'https://actions.google.com/sounds/v1/water/rain_on_roof.ogg'
    },
    ocean: { 
      icon: Wind, 
      label: 'Dengiz', 
      desc: 'To\'lqinlar sadosi',
      image: 'https://images.unsplash.com/photo-1505118380757-91f5f45d8de4?auto=format&fit=crop&q=80&w=800',
      color: 'bg-cyan-900/40',
      audio: 'https://actions.google.com/sounds/v1/water/waves_crashing_on_shore.ogg'
    },
    forest: { 
      icon: Leaf, 
      label: 'O\'rmon', 
      desc: 'Tabiat nafasi',
      image: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&q=80&w=800',
      color: 'bg-emerald-900/40',
      audio: 'https://actions.google.com/sounds/v1/ambiences/forest_ambience.ogg'
    },
  };

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.loop = true;
    }

    const audio = audioRef.current;
    
    const handleCanPlay = () => setIsLoading(false);
    const handleLoadStart = () => setIsLoading(true);
    
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('loadstart', handleLoadStart);

    if (audio.src !== moods[mood].audio) {
      audio.src = moods[mood].audio;
      audio.load();
    }
    
    if (isPlaying) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(err => {
          console.log("Audio play blocked:", err);
          setIsPlaying(false);
        });
      }
    } else {
      audio.pause();
    }

    return () => {
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('loadstart', handleLoadStart);
    };
  }, [mood, isPlaying]);

  return (
    <div className="h-full flex flex-col gap-6 p-6 md:p-10 overflow-y-auto scrollbar-hide bg-brand-brown-light">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-brand-brown-deep tracking-tight font-serif">Sokinlik Meditatsiyasi</h2>
        <p className="text-sm text-brand-brown-medium/70">Zehningizni orom oldiruvchi manzaralar va tovushlar</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {(Object.entries(moods) as [keyof typeof moods, typeof moods['rain']][]).map(([key, data]) => (
          <button
            key={key}
            onClick={() => {
              setMood(key);
              if (!isPlaying) setIsPlaying(true);
            }}
            className={`flex flex-col items-center gap-3 p-4 rounded-3xl border transition-all duration-500 ${
              mood === key 
                ? 'bg-brand-brown-deep text-white border-brand-brown-deep shadow-xl scale-105' 
                : 'bg-white border-brand-brown-muted text-brand-brown-medium/60 hover:border-brand-brown-medium'
            }`}
          >
            <data.icon size={24} />
            <div className="text-center">
              <p className="text-[10px] font-black uppercase tracking-widest">{data.label}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-[300px] rounded-[3rem] relative overflow-hidden shadow-2xl group border-[8px] border-white">
        <AnimatePresence mode="wait">
          <motion.img
            key={mood}
            src={moods[mood].image}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 1 }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>
        
        <div className={`absolute inset-0 transition-colors duration-1000 ${moods[mood].color}`} />
        
        <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center text-white">
          <motion.div 
            animate={{ scale: isPlaying && !isLoading ? [1, 1.05, 1] : 1 }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="flex flex-col items-center gap-6"
          >
            <button 
              onClick={() => setIsPlaying(!isPlaying)}
              disabled={isLoading}
              className={`w-24 h-24 rounded-full bg-white/20 backdrop-blur-xl border border-white/30 flex items-center justify-center hover:bg-white/40 transition-all shadow-2xl active:scale-90 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isLoading ? (
                <div className="w-8 h-8 border-4 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isPlaying ? (
                <Volume2 size={40} />
              ) : (
                <VolumeX size={40} />
              )}
            </button>
            <div className="space-y-2">
              <h4 className="text-xl font-bold font-serif opacity-90">
                {isLoading ? 'Ovoz yuklanmoqda...' : isPlaying ? `${moods[mood].label} ovozi tinglanmoqda` : 'Tovushni yoqish'}
              </h4>
              <p className="text-xs font-medium opacity-70 max-w-[200px]">
                {moods[mood].desc} orqali diqqatni jamlang
              </p>
            </div>
          </motion.div>
        </div>

        {/* Ambient Floating Elements */}
        {isPlaying && (
          <div className="absolute inset-0 pointer-events-none">
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: "-100%", opacity: [0, 1, 0] }}
                transition={{ duration: 5 + i, repeat: Infinity, delay: i * 2 }}
                className="absolute text-white/20"
                style={{ left: `${15 + i * 15}%` }}
              >
                {mood === 'rain' ? <CloudRain size={20} /> : mood === 'ocean' ? <Wind size={20} /> : <Leaf size={20} />}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const GameRoom = () => {
  const [books, setBooks] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [target, setTarget] = useState('');
  const [gameState, setGameState] = useState<'start' | 'playing' | 'end'>('start');

  const icons = ['📘', '📙', '📗', '📓', '📒', '🎒', '📜', '🖊️'];

  const startGame = () => {
    const newBooks = Array.from({ length: 12 }, () => icons[Math.floor(Math.random() * icons.length)]);
    setBooks(newBooks);
    setTarget(newBooks[Math.floor(Math.random() * newBooks.length)]);
    setGameState('playing');
    setScore(0);
  };

  const handleBookClick = (book: string) => {
    if (book === target) {
      setScore(s => s + 1);
      const newBooks = Array.from({ length: 12 }, () => icons[Math.floor(Math.random() * icons.length)]);
      setBooks(newBooks);
      setTarget(newBooks[Math.floor(Math.random() * newBooks.length)]);
    } else {
      setGameState('end');
    }
  };

  return (
    <div className="h-full flex flex-col p-10 items-center justify-center text-center bg-brand-brown-light">
      <AnimatePresence mode="wait">
        {gameState === 'start' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.1 }}
            className="space-y-10"
          >
            <div className="w-32 h-32 bg-brand-brown-muted/30 border border-brand-brown-muted rounded-[2.5rem] flex items-center justify-center mx-auto text-brand-brown-medium shadow-xl shadow-brand-brown-medium/5">
              <Gamepad2 size={64} />
            </div>
            <div className="space-y-4">
              <h3 className="text-4xl font-black text-brand-brown-deep tracking-tight font-serif">Zavqli Lahzalar</h3>
              <p className="text-brand-brown-medium/70 max-w-sm mx-auto text-lg">Miyani biroz chalg'itib, tezkorlik va diqqatni yangilang</p>
            </div>
            <button 
              onClick={startGame}
              className="px-12 py-5 bg-brand-brown-deep text-white rounded-3xl font-bold hover:bg-brand-brown-medium transition-all shadow-2xl shadow-brand-brown-medium/20 text-xl"
            >
              Startni bosing
            </button>
          </motion.div>
        )}

        {gameState === 'playing' && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="w-full max-w-lg space-y-12"
          >
            <div className="flex justify-between items-center bg-white p-8 rounded-[3rem] border border-brand-brown-muted shadow-2xl shadow-brand-brown-medium/5">
              <div className="flex flex-col items-start gap-1">
                <span className="text-[10px] font-black text-brand-brown-medium uppercase tracking-widest leading-none">Nishon</span>
                <span className="text-5xl">{target}</span>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] font-black text-brand-brown-medium uppercase tracking-widest leading-none">Joriy ball</span>
                <span className="text-4xl font-black text-brand-brown-medium">{score}</span>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-6">
              {books.map((book, i) => (
                <motion.button
                  key={i}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleBookClick(book)}
                  className="aspect-square bg-brand-brown-muted/20 border border-brand-brown-muted rounded-[2rem] text-4xl flex items-center justify-center shadow-sm hover:border-brand-brown-medium/50 hover:bg-white hover:shadow-xl transition-all"
                >
                  {book}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {gameState === 'end' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.1 }}
            className="space-y-10"
          >
            <div className="text-8xl mb-8">💎</div>
            <h3 className="text-4xl font-black text-brand-brown-deep font-serif">Darsdan a'lo tanaffus!</h3>
            <div className="inline-block px-12 py-6 bg-brand-brown-muted/30 border border-brand-brown-muted rounded-[3rem]">
                <span className="text-6xl font-black text-brand-brown-medium">{score}</span>
                <span className="text-lg font-black text-brand-brown-medium/60 ml-4">OCHKO</span>
            </div>
            <div className="flex flex-col gap-4">
                <button 
                  onClick={startGame}
                  className="px-12 py-5 bg-brand-brown-deep text-white rounded-3xl font-bold shadow-2xl shadow-brand-brown-medium/20 text-xl active:scale-95"
                >
                  Yana urinish
                </button>
                <button 
                  onClick={() => setGameState('start')}
                  className="px-12 py-5 text-brand-brown-medium/60 font-bold hover:text-brand-brown-medium transition-colors"
                >
                  Asosiy sahifa
                </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('chat');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(true);

  const navItems = [
    { id: 'chat', label: 'Hamroh', icon: MessageSquare, desc: 'Do\'stona suhbat' },
    { id: 'library', label: 'Kutubxona', icon: Library, desc: 'Sara to\'plam' },
    { id: 'group', label: 'Davra', icon: Users, desc: 'Jamoaviy muhit' },
    { id: 'zen', label: 'Mediana', icon: Coffee, desc: 'Ambient sokinlik' },
    { id: 'game', label: 'Zavq', icon: Gamepad2, desc: 'Miyani chalg\'itish' },
  ];

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-brand-brown-light flex items-center justify-center p-0 md:p-10 font-sans selection:bg-brand-brown-medium selection:text-white leading-normal">
      {/* Dynamic Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] w-[60%] aspect-square rounded-full bg-brand-brown-muted/30 blur-[150px] animate-pulse" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[50%] aspect-square rounded-full bg-brand-brown-medium/10 blur-[120px]" />
      </div>

      <div className="w-full max-w-7xl h-screen md:h-[92vh] bg-brand-brown-light md:rounded-[4rem] shadow-[0_40px_120px_-20px_rgba(60,42,33,0.15)] flex flex-col md:flex-row overflow-hidden border-none md:border md:border-white/50 relative z-10 transition-all duration-700">
        
        {/* Navigation Sidebar */}
        <nav className={`w-full md:w-80 bg-brand-brown-light border-b md:border-b-0 md:border-r border-brand-brown-muted flex flex-col p-6 md:p-10 overflow-y-auto scrollbar-hide absolute md:relative z-30 h-full transition-transform duration-500 ease-in-out ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}>
          <div className="flex items-center justify-between mb-12 md:mb-12">
            <button 
              onClick={() => handleTabChange('library')}
              className="px-2 text-left hover:opacity-80 transition-opacity"
            >
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 rounded-3xl bg-brand-brown-dark flex items-center justify-center text-white shadow-2xl shadow-brand-brown-medium/20">
                  <Library size={28} />
                </div>
                <div>
                  <h1 className="text-2xl font-black text-brand-brown-deep tracking-tight leading-none font-serif">Mening</h1>
                  <p className="text-[10px] font-black text-brand-brown-medium uppercase tracking-[0.4em] mt-1">Kutubxonam</p>
                  <a 
                    href="https://drive.google.com/file/d/1IX1-3DCTg2Fktrz-JpEO0huqIeRCMeeO/view?usp=drivesdk" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-2 text-[9px] font-bold text-brand-brown-medium/60 hover:text-brand-brown-medium transition-colors"
                  >
                    Resurslarni ko'rish 
                    <svg size="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-2.5 h-2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                  </a>
                </div>
              </div>
            </button>
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="md:hidden w-12 h-12 rounded-2xl bg-brand-brown-muted/50 flex items-center justify-center text-brand-brown-deep"
            >
              <ChevronRight className="rotate-180" />
            </button>
          </div>

          <div className="flex-1 space-y-4">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id as Tab)}
                className={`w-full flex items-center gap-6 p-6 rounded-[2.5rem] transition-all duration-500 group relative ${
                  activeTab === item.id 
                    ? 'bg-brand-brown-dark text-white shadow-2xl shadow-brand-brown-medium/30 translate-x-3 scale-[1.02]' 
                    : 'text-brand-brown-medium/70 hover:bg-brand-brown-muted/50 hover:text-brand-brown-deep hover:translate-x-1'
                }`}
              >
                <div className={`p-4 rounded-2xl transition-all duration-500 ${
                    activeTab === item.id ? 'bg-brand-brown-deep scale-110' : 'bg-transparent'
                }`}>
                    <item.icon size={24} />
                </div>
                <div className="text-left">
                  <div className="text-sm font-black tracking-wide">{item.label}</div>
                  <div className={`text-[10px] font-bold opacity-50 uppercase tracking-widest mt-1 ${activeTab === item.id ? 'text-brand-brown-muted' : 'text-brand-brown-medium'}`}>
                    {item.desc}
                  </div>
                </div>
                {activeTab === item.id && (
                  <motion.div 
                    layoutId="active-indicator" 
                    className="absolute right-8 w-2 h-2 bg-brand-brown-medium rounded-full shadow-[0_0_12px_rgba(163,123,92,1)]" 
                  />
                )}
              </button>
            ))}
          </div>

          <div className="mt-12 pt-10 border-t border-brand-brown-muted">
            <div className="p-8 rounded-[3rem] bg-brand-brown-muted/30 border border-brand-brown-muted/50 flex flex-col gap-6">
               <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-brand-brown-medium uppercase tracking-widest">Aqliy quvvat</span>
                  <span className="text-xs font-black text-brand-brown-dark">94%</span>
               </div>
               <div className="w-full h-2 bg-white rounded-full overflow-hidden shadow-inner translate-y-0.5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: '94%' }}
                    transition={{ duration: 1.5, delay: 0.5, ease: "easeOut" }}
                    className="h-full bg-brand-brown-medium rounded-full" 
                  />
               </div>
               <p className="text-[11px] text-brand-brown-medium/80 font-medium leading-relaxed">
                 Sokin muhit bilim olish samaradorligini sezilarli darajada oshiradi.
               </p>
            </div>
          </div>
        </nav>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col min-h-0 bg-brand-brown-light relative">
          {/* Mobile Top Header */}
          <div className="md:hidden p-6 flex items-center justify-between bg-white border-b border-brand-brown-muted">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-3 bg-brand-brown-muted/30 rounded-2xl text-brand-brown-deep"
            >
              <Library size={24} />
            </button>
            <div className="text-center">
              <p className="text-[8px] font-black text-brand-brown-medium uppercase tracking-widest">ABDUJALILOVA MUYASSAR</p>
              <h2 className="text-xs font-black text-brand-brown-deep font-serif">KUTUBXONA EGASI</h2>
            </div>
            <div className="w-12 h-12 flex items-center justify-center text-brand-brown-medium">
              <Clock size={20} />
            </div>
          </div>

          {/* Platform Owner Banner (Desktop) */}
          <div className="hidden md:flex p-10 pb-0 items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-1 h-12 bg-brand-brown-medium rounded-full" />
              <div>
                <p className="text-[10px] font-black text-brand-brown-medium uppercase tracking-widest">Platforma Ma'muri</p>
                <h2 className="text-xl font-black text-brand-brown-deep font-serif">Kutubxona egasi: <span className="text-brand-brown-medium">Abdujalilova Muyassar</span></h2>
              </div>
            </div>
            <div className="flex items-center gap-6 px-8 py-4 bg-white rounded-3xl border border-brand-brown-muted shadow-sm">
               <div className="text-right">
                  <p className="text-[10px] font-black text-brand-brown-medium uppercase">Tizim holati</p>
                  <p className="text-xs font-bold text-green-500">ONLAYN</p>
               </div>
               <div className="w-10 h-10 rounded-2xl bg-green-50 flex items-center justify-center text-green-500">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-ping" />
               </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, scale: 0.98, filter: 'blur(10px)', x: 15 }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', x: 0 }}
              exit={{ opacity: 0, scale: 1.02, filter: 'blur(10px)', x: -15 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 h-full overflow-hidden"
            >
              {activeTab === 'chat' && <LibrarianChat />}
              {activeTab === 'library' && <LibraryView />}
              {activeTab === 'group' && <GroupView />}
              {activeTab === 'zen' && <ZenZone />}
              {activeTab === 'game' && <GameRoom />}
            </motion.div>
          </AnimatePresence>
        </main>

      </div>
    </div>
  );
}

