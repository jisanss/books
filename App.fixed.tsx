import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot, getDoc } from 'firebase/firestore';
import { 
  Plus, Settings, Search, BookOpen, Calendar, CheckCircle2, Loader2, Save, 
  Library, ChevronLeft, Camera, BookKey, MessageSquare, Sparkles, Trash2, 
  Bookmark, Award, Coffee, RefreshCw, Feather, Quote, Layers
} from 'lucide-react';

// Firebase 설정 (지선 님의 기존 프로젝트 연동 유지)
const firebaseConfig = {
  apiKey: "AIzaSyDEPLBPPaaJuaYCKwAZvQN4SakVsK28faQ",
  authDomain: "jisan-s-book.firebaseapp.com",
  projectId: "jisan-s-book",
  storageBucket: "jisan-s-book.firebasestorage.app",
  messagingSenderId: "1056282914754",
  appId: "1:1056282914754:web:8c201a294275d51971f05b",
  measurementId: "G-L7YZYEQSY4"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// 책 1쪽당 두께 (cm)
const PAGE_THICKNESS_CM = 0.005;

// 북적북적 스타일 높이 비교 마일스톤
const HEIGHT_COMPARISONS = [
  { max: 0, name: '아직 빈 책상', heightStr: '0cm', icon: '🪹', desc: '첫 책을 쌓아 올려보세요!' },
  { max: 5, name: '지우개', heightStr: '3cm', icon: '🧽', desc: '작지만 소중한 첫걸음' },
  { max: 10, name: '사과', heightStr: '8cm', icon: '🍎', desc: '새콤달콤한 독서 습관' },
  { max: 15, name: '머그컵', heightStr: '13.38cm', icon: '☕', desc: '따뜻한 커피 한 잔 높이' },
  { max: 22, name: '고양이', heightStr: '22cm', icon: '🐱', desc: '식빵 굽는 고양이 등 높이' },
  { max: 35, name: '아이패드', heightStr: '25cm', icon: '📱', desc: '태블릿 세로 높이 돌파!' },
  { max: 70, name: '모니터', heightStr: '45cm', icon: '🖥️', desc: '데스크탑 모니터만큼 읽었어요' },
  { max: 120, name: '황제펭귄', heightStr: '100cm', icon: '🐧', desc: '우직한 황제펭귄 키만큼!' },
  { max: 200, name: '성인 키', heightStr: '170cm', icon: '🧍', desc: '사람 한 명 키를 넘어섰어요' },
  { max: Infinity, name: '기린', heightStr: '400cm', icon: '🦒', desc: '서재의 전설적인 독서가' }
];

// 서재 감성 책등 컬러 팔레트 (따뜻한 레더, 린넨, 빈티지 톤)
const VINTAGE_SPINE_COLORS = [
  '#4A2E18', '#6E472A', '#8B5A2B', '#A2673F', '#B87D4B', 
  '#2C3E50', '#34495E', '#1B4D3E', '#2D5A27', '#4A5D4E',
  '#7A3030', '#8B0000', '#5B3256', '#4A3B32', '#C29B38', '#D4AF37'
];
const getRandomColor = () => VINTAGE_SPINE_COLORS[Math.floor(Math.random() * VINTAGE_SPINE_COLORS.length)];

// Gemini API 호출 공통 함수 (텍스트 및 멀티모달 비전 지원)
const callGeminiAPI = async (prompt: string, apiKey: string, imageBase64: string | null = null, history: any[] = []) => {
  if (!apiKey) return null;
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  
  let contents: any[] = [];
  if (history && history.length > 0) {
    contents = history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));
    contents.push({ role: 'user', parts: [{ text: prompt }] });
  } else if (imageBase64) {
    const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    contents = [{
      role: 'user',
      parts: [
        { text: prompt },
        { inlineData: { mimeType: 'image/jpeg', data: base64Data } }
      ]
    }];
  } else {
    contents = [{ parts: [{ text: prompt }] }];
  }

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents })
    });
    if (!response.ok) return null;
    const result = await response.json();
    return result.candidates?.[0]?.content?.parts?.[0]?.text || "";
  } catch (e) {
    console.error("Gemini API Error:", e);
    return null;
  }
};

// 도서 실제 쪽수 조회 (1단계: 구글 북스 -> 2단계: Gemini 지식 베이스 폴백 -> 기본 280)
const fetchAccuratePageCount = async (title: string, authors: string, apiKey: string): Promise<number> => {
  try {
    const cleanTitle = title.replace(/\[.*?\]|\(.*?\)|[:,-].*/g, '').trim();
    const query = `${cleanTitle} ${authors || ''}`.trim();
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=5`);
    const data = await res.json();
    if (data.items && data.items.length > 0) {
      for (const item of data.items) {
        const pages = item.volumeInfo?.pageCount;
        if (pages && pages > 20) return pages;
      }
    }
  } catch (e) {
    console.warn("Google Books page query failed, trying Gemini fallback:", e);
  }

  // 2단계: Gemini가 있을 경우 정확한 한국 단행본 페이지 수 질문
  if (apiKey) {
    try {
      const prompt = `도서 '${title}' (저자: ${authors || '미상'})의 한국어 정식 출판 단행본 총 페이지 수(쪽수)를 숫자만 한 줄로 알려줘. 부가 설명 없이 오직 숫자만 출력해. (예: 320)`;
      const res = await callGeminiAPI(prompt, apiKey);
      if (res) {
        const num = parseInt(res.replace(/[^0-9]/g, ''), 10);
        if (num && num > 20 && num < 2000) return num;
      }
    } catch {}
  }

  return 280; // 기본 평균 단행본 쪽수
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [books, setBooks] = useState<any[]>([]);
  const [currentTab, setCurrentTab] = useState<'tower' | 'desk' | 'search' | 'addForm' | 'detail' | 'record' | 'settings'>('tower');
  const [selectedBook, setSelectedBook] = useState<any>(null);
  
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [kakaoApiKey, setKakaoApiKey] = useState(localStorage.getItem('kakao_api_key') || '');
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  // 익명 로그인 초기화
  useEffect(() => {
    signInAnonymously(auth).catch(err => console.error("Firebase Auth Error:", err));
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // 도서 목록 실시간 동기화
  useEffect(() => {
    if (!user) return;
    const booksRef = collection(db, 'users', user.uid, 'books');
    const unsubscribeBooks = onSnapshot(booksRef, (snapshot) => {
      const list: any[] = [];
      snapshot.forEach(d => list.push({ ...d.data(), id: d.id }));
      setBooks(list);
    });

    const fetchKeys = async () => {
      try {
        const keysDoc = await getDoc(doc(db, 'users', user.uid, 'settings', 'keys'));
        if (keysDoc.exists()) {
          const data = keysDoc.data();
          if (data.gemini && !localStorage.getItem('gemini_api_key')) {
            setApiKey(data.gemini);
            localStorage.setItem('gemini_api_key', data.gemini);
          }
          if (data.kakao && !localStorage.getItem('kakao_api_key')) {
            setKakaoApiKey(data.kakao);
            localStorage.setItem('kakao_api_key', data.kakao);
          }
        }
      } catch {}
    };
    fetchKeys();

    return () => unsubscribeBooks();
  }, [user]);

  const saveKeys = async (gemini: string, kakao: string) => {
    localStorage.setItem('gemini_api_key', gemini);
    localStorage.setItem('kakao_api_key', kakao);
    setApiKey(gemini);
    setKakaoApiKey(kakao);
    if (user) {
      await setDoc(doc(db, 'users', user.uid, 'settings', 'keys'), { gemini, kakao }, { merge: true });
    }
  };

  const handleBookAddComplete = (newBook: any) => {
    setSelectedBook(newBook);
    setCurrentTab(newBook.status === 'reading' ? 'desk' : 'tower');
  };

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#1F140E] text-[#D4AF37]">
        <Loader2 className="animate-spin mb-3 w-10 h-10" />
        <p className="font-serif tracking-widest text-sm text-[#E2D4B7]">지산의 서재로 들어가는 중...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F2E7] text-[#2C1810] font-sans selection:bg-[#E2C275]/40 pb-28 md:pb-12">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700;800&family=Nanum+Pen+Script&family=Noto+Sans+KR:wght@300;400;500;700&display=swap');
        
        .font-serif-kr { font-family: 'Nanum Myeongjo', serif; }
        .font-hand { font-family: 'Nanum Pen Script', cursive; }
        
        /* 앤틱 우드 및 레더 질감 */
        .wood-shelf {
          background: linear-gradient(180deg, #5C3A21 0%, #3D2314 100%);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.4), inset 0 2px 3px rgba(255, 255, 255, 0.15);
        }
        .wood-desk {
          background: linear-gradient(135deg, #FBF8F1 0%, #F1E9D7 100%);
          border: 1px solid #D6C2A5;
        }
        .gold-border {
          border: 1px solid #C49A45;
        }
        
        /* 북적북적 3D 책등 효과 */
        .book-spine {
          position: relative;
          box-shadow: 2px 3px 6px rgba(0,0,0,0.35), inset 0 2px 2px rgba(255,255,255,0.25), inset 0 -2px 2px rgba(0,0,0,0.3);
          border-radius: 3px 5px 5px 3px;
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .book-spine:hover {
          transform: translateY(-2px) scale(1.01);
        }
        .editor-placeholder:empty::before {
          content: attr(data-placeholder);
          color: #A89078;
          pointer-events: none;
        }
        .book-spine::before {
          content: '';
          position: absolute;
          left: 12px;
          top: 0;
          bottom: 0;
          width: 3px;
          background: rgba(0, 0, 0, 0.2);
          box-shadow: 1px 0 0 rgba(255, 255, 255, 0.15);
        }
      `}</style>

      {/* 상단 앤틱 서재 헤더 */}
      <header className="sticky top-0 z-30 bg-[#2D1B12]/95 backdrop-blur-md border-b border-[#523321] text-[#EAD8B1] px-4 py-3 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div 
            onClick={() => setCurrentTab('tower')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-full bg-[#EAD8B1]/10 flex items-center justify-center border border-[#EAD8B1]/20 group-hover:scale-105 transition-transform">
              <Feather className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div>
              <h1 className="font-serif-kr font-bold text-lg md:text-xl tracking-wider text-[#F4ECD8] flex items-center gap-2">
                지산의 서재 <span className="text-[10px] font-sans px-1.5 py-0.5 rounded bg-[#D4AF37]/20 text-[#E2C275] border border-[#D4AF37]/30">Study</span>
              </h1>
              <p className="text-[10px] text-[#A89078] tracking-widest -mt-0.5">READING LOG & ARCHIVE</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(currentTab === 'detail' || currentTab === 'addForm' || currentTab === 'search') && (
              <button 
                onClick={() => setCurrentTab('tower')} 
                className="text-xs bg-[#42291B] hover:bg-[#523321] text-[#F4ECD8] px-3 py-1.5 rounded-lg border border-[#71472D] flex items-center gap-1 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> 서재로
              </button>
            )}
            <button 
              onClick={() => setCurrentTab('settings')}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${currentTab === 'settings' ? 'bg-[#D4AF37] text-[#2D1B12]' : 'text-[#D8C4A0] hover:bg-[#42291B]'}`}
              title="설정"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* 반응형 메인 영역: 모바일은 1열, PC/태블릿은 2열 서재 레이아웃 */}
      <main className="max-w-5xl mx-auto px-4 py-6">
        {currentTab === 'tower' && (
          <BookTowerView 
            books={books} 
            onSelect={(b: any) => { setSelectedBook(b); setCurrentTab('detail'); }} 
            onAdd={() => setCurrentTab('search')} 
            apiKey={apiKey}
            setTab={setCurrentTab}
          />
        )}
        {currentTab === 'desk' && (
          <DeskView 
            books={books} 
            onSelect={(b: any) => { setSelectedBook(b); setCurrentTab('detail'); }} 
            user={user} 
            setTab={setCurrentTab} 
          />
        )}
        {currentTab === 'search' && (
          <BookSearchView 
            kakaoApiKey={kakaoApiKey} 
            apiKey={apiKey}
            onSelectForAdd={async (b: any) => {
              const pages = await fetchAccuratePageCount(b.title, b.authors, apiKey);
              setSelectedBook({ ...b, pageCount: pages });
              setCurrentTab('addForm');
            }} 
          />
        )}
        {currentTab === 'addForm' && (
          <BookAddFormView 
            user={user} 
            initialBook={selectedBook} 
            onSaved={handleBookAddComplete} 
          />
        )}
        {currentTab === 'detail' && selectedBook && (
          <BookDetailView 
            key={selectedBook.id} 
            user={user} 
            book={selectedBook} 
            apiKey={apiKey} 
            onClose={() => setCurrentTab(selectedBook.status === 'reading' ? 'desk' : 'tower')} 
          />
        )}
        {currentTab === 'record' && <RecordView books={books} />}
        {currentTab === 'settings' && (
          <SettingsView 
            apiKey={apiKey} 
            kakaoApiKey={kakaoApiKey} 
            saveKeys={saveKeys} 
          />
        )}
      </main>

      {/* 하단 서재 네비게이션 바 */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-[#2D1B12]/95 backdrop-blur-md border-t border-[#523321] py-2 px-4 shadow-2xl max-w-lg mx-auto md:max-w-md md:rounded-t-2xl">
        <div className="flex justify-around items-center">
          <NavBtn 
            icon={<Library className="w-5 h-5" />} 
            label="내 서재" 
            active={currentTab === 'tower'} 
            onClick={() => setCurrentTab('tower')} 
          />
          <NavBtn 
            icon={<BookOpen className="w-5 h-5" />} 
            label="내 책상" 
            active={currentTab === 'desk'} 
            badge={books.filter(b => b.status === 'reading').length}
            onClick={() => setCurrentTab('desk')} 
          />
          <button 
            onClick={() => setCurrentTab('search')} 
            className="-mt-5 bg-gradient-to-br from-[#E2C275] to-[#B8860B] text-[#2C1810] p-3.5 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.4)] border-2 border-[#FFE8A3] active:scale-95 transition-transform hover:brightness-110 cursor-pointer"
            title="책 추가하기"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
          <NavBtn 
            icon={<Calendar className="w-5 h-5" />} 
            label="독서기록" 
            active={currentTab === 'record'} 
            onClick={() => setCurrentTab('record')} 
          />
          <NavBtn 
            icon={<Settings className="w-5 h-5" />} 
            label="설정" 
            active={currentTab === 'settings'} 
            onClick={() => setCurrentTab('settings')} 
          />
        </div>
      </nav>
    </div>
  );
}

const NavBtn = ({ icon, label, active, onClick, badge }: { icon: any, label: string, active: boolean, onClick: () => void, badge?: number }) => (
  <button 
    onClick={onClick} 
    className={`flex flex-col items-center gap-1 transition-all cursor-pointer relative py-1 px-3 rounded-lg ${active ? 'text-[#E2C275]' : 'text-[#A89078] hover:text-[#D8C4A0]'}`}
  >
    <div className="relative">
      {icon}
      {badge && badge > 0 ? (
        <span className="absolute -top-1 -right-2 bg-[#A83232] text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full">
          {badge}
        </span>
      ) : null}
    </div>
    <span className="text-[10px] font-medium tracking-tight">{label}</span>
  </button>
);

// [1] 북적북적 스타일 책탑 뷰 (서재 메인)
const BookTowerView = ({ books, onSelect, onAdd, apiKey, setTab }: any) => {
  const [periodFilter, setPeriodFilter] = useState<'all' | 'month' | 'year'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'finished' | 'abandoned'>('all');
  const [recommendModal, setRecommendModal] = useState(false);
  const [recommendText, setRecommendText] = useState('');
  const [isRecLoading, setIsRecLoading] = useState(false);

  // 책탑 대상: 완독 도서 + 읽다 만(중단) 도서
  const stackableBooks = books.filter((b: any) => b.status === 'finished' || b.status === 'abandoned');
  
  const filteredBooks = stackableBooks.filter((b: any) => {
    if (typeFilter !== 'all' && b.status !== typeFilter) return false;
    if (periodFilter === 'all') return true;
    const d = new Date(b.endDate || b.createdAt);
    const now = new Date();
    if (periodFilter === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    if (periodFilter === 'year') return d.getFullYear() === now.getFullYear();
    return true;
  });

  // 시간순 정렬 (아래부터 차곡차곡 위로 쌓기 위해)
  filteredBooks.sort((a: any, b: any) => new Date(a.endDate || a.createdAt).getTime() - new Date(b.endDate || b.createdAt).getTime());

  // 총 읽은 페이지 수 합산 (중단 도서는 읽은 쪽수만 계산)
  const totalPages = filteredBooks.reduce((sum: number, b: any) => {
    if (b.status === 'abandoned') return sum + (Number(b.currentPage) || 0);
    return sum + (Number(b.pageCount) || 280);
  }, 0);

  const totalHeight = totalPages * PAGE_THICKNESS_CM;
  const currentMilestone = HEIGHT_COMPARISONS.find(c => totalHeight <= c.max) || HEIGHT_COMPARISONS[HEIGHT_COMPARISONS.length - 1];

  const handleAiRecommend = async () => {
    if (!apiKey) return alert("설정 탭에서 Gemini API 키를 먼저 입력해 주세요!");
    setIsRecLoading(true);
    setRecommendModal(true);
    const titles = books.filter(b => b.status === 'finished').map(b => b.title).slice(-6).join(', ');
    const prompt = `사용자가 최근 읽은 책 목록: [${titles || '인문, 문학 등 다독가'}]. 이 독서 취향을 꿰뚫어 보고, 서재에 새로 꽂으면 좋을 도서 3권을 우아하고 다정한 서평과 함께 추천해줘.`;
    const res = await callGeminiAPI(prompt, apiKey);
    setRecommendText(res || "도서 추천을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
    setIsRecLoading(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* 좌측: 높이 통계 및 서재 브리핑 카드 */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-[#2D1B12] text-[#F4ECD8] p-6 rounded-2xl border border-[#523321] shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#D4AF37]/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-serif-kr text-[#C49A45] tracking-widest flex items-center gap-1.5">
              <Layers className="w-4 h-4" /> 서재 책탑 기록
            </span>
            <span className="text-xs bg-[#42291B] px-2.5 py-1 rounded-full text-[#EAD8B1] border border-[#5A3824]">
              총 {filteredBooks.length}권 기록
            </span>
          </div>

          <div className="my-2">
            <p className="text-xs text-[#A89078] mb-1">지금까지 쌓아 올린 책 높이</p>
            <div className="flex items-baseline gap-2">
              <span className="font-serif-kr text-4xl md:text-5xl font-bold text-[#E2C275]">
                {totalHeight.toFixed(2)}
              </span>
              <span className="text-lg font-medium text-[#C49A45]">cm</span>
              <span className="text-xs text-[#A89078] ml-2">({totalPages.toLocaleString()}쪽)</span>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#4A2D1C] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-3xl p-2 bg-[#1A0F0A] rounded-xl border border-[#42291B]">
                {currentMilestone.icon}
              </div>
              <div>
                <p className="text-[11px] text-[#A89078]">현재 높이 등급</p>
                <p className="font-serif-kr font-bold text-[#F4ECD8] text-base">{currentMilestone.name}</p>
              </div>
            </div>
            <p className="text-xs text-[#C49A45] italic">{currentMilestone.desc}</p>
          </div>
        </div>

        {/* AI 독서 추천 배너 */}
        <div className="bg-gradient-to-r from-[#ECE1CB] to-[#E3D4BA] p-4 rounded-xl border border-[#D1BE9C] flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#8B5A2B]" />
            <div>
              <p className="text-xs font-bold text-[#2C1810]">내 취향 맞춤 AI 도서 추천</p>
              <p className="text-[11px] text-[#634832]">다 읽은 책들을 분석해 새로운 책을 제안해요</p>
            </div>
          </div>
          <button 
            onClick={handleAiRecommend} 
            className="text-xs bg-[#2C1810] hover:bg-[#42291B] text-[#EAD8B1] px-3 py-2 rounded-lg font-serif-kr transition-colors cursor-pointer"
          >
            추천받기
          </button>
        </div>

        {/* 필터 탭 */}
        <div className="bg-[#EFE7D8] p-3 rounded-xl border border-[#DACDBD] space-y-2">
          <div className="flex gap-1.5">
            {(['all', 'month', 'year'] as const).map(p => (
              <button
                key={p}
                onClick={() => setPeriodFilter(p)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${periodFilter === p ? 'bg-[#2C1810] text-[#F4ECD8] shadow-sm' : 'text-[#634832] hover:bg-[#E4D9C7]'}`}
              >
                {p === 'all' ? '전체 기간' : p === 'month' ? '이번 달' : '올해'}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5 pt-1 border-t border-[#DACDBD]">
            {(['all', 'finished', 'abandoned'] as const).map(t => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`flex-1 py-1 text-[11px] font-medium rounded-lg transition-all cursor-pointer ${typeFilter === t ? 'bg-[#D4AF37] text-[#2C1810] font-bold shadow-sm' : 'text-[#7D5E46] hover:bg-[#E4D9C7]'}`}
              >
                {t === 'all' ? '모두 보기' : t === 'finished' ? '완독만 📚' : '읽다 만 책 🏳️'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 우측: 실제 3D 그래픽 책탑 (아래 원목 책상 위에 차곡차곡 쌓임) */}
      <div className="lg:col-span-7 flex flex-col items-center">
        {filteredBooks.length === 0 ? (
          <div className="w-full text-center py-20 px-6 bg-[#EFE7D8]/60 border-2 border-dashed border-[#D4C3AC] rounded-2xl">
            <BookOpen className="w-12 h-12 text-[#A89078] mx-auto mb-3 opacity-60" />
            <p className="font-serif-kr text-[#4A2D1C] font-bold text-base mb-1">쌓인 책이 아직 없어요</p>
            <p className="text-xs text-[#7A614E] mb-5">책을 읽고 기록하면 서재에 책등이 높게 쌓여요.</p>
            <button 
              onClick={onAdd}
              className="bg-[#2D1B12] text-[#EAD8B1] px-4 py-2.5 rounded-xl text-xs font-medium hover:bg-[#42291B] transition-colors cursor-pointer shadow"
            >
              + 첫 번째 책 기록하기
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center">
            {/* 책탑 목록 (아래부터 위로 쌓이는 시각적 효과를 위해 flex-col-reverse) */}
            <div className="w-full max-w-md flex flex-col-reverse items-center gap-1.5 pb-2 min-h-[380px] justify-start">
              {filteredBooks.map((book: any, idx: number) => {
                const isAbandoned = book.status === 'abandoned';
                const pageNum = isAbandoned ? (Number(book.currentPage) || 30) : (Number(book.pageCount) || 280);
                
                // 페이지 수에 비례한 현실적 책등 두께 (최소 26px ~ 최대 56px)
                const heightPx = Math.max(26, Math.min(56, Math.round(pageNum / 8.5)));
                // 자연스러운 책 크기 편차 (88% ~ 100%)
                const widthPercent = 88 + (book.id.charCodeAt(0) % 12);

                return (
                  <div
                    key={book.id}
                    onClick={() => onSelect(book)}
                    className={`book-spine w-full cursor-pointer flex items-center justify-between px-4 text-xs font-bold text-white select-none ${isAbandoned ? 'opacity-85 border-dashed border-2 border-[#D4AF37]' : ''}`}
                    style={{
                      backgroundColor: book.spineColor || '#5C3A21',
                      width: `${widthPercent}%`,
                      height: `${heightPx}px`,
                      zIndex: idx + 1
                    }}
                    title={`${book.title} (${pageNum}쪽)`}
                  >
                    <span className="truncate pr-3 tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] font-serif-kr">
                      {book.displayTitle || book.title}
                    </span>
                    
                    <div className="flex items-center gap-2 flex-shrink-0 text-[10px]">
                      {isAbandoned ? (
                        <span className="bg-[#1A0F0A]/70 text-[#FFD700] px-1.5 py-0.5 rounded border border-[#FFD700]/30 font-sans">
                          {book.currentPage}p 중단
                        </span>
                      ) : (
                        <span className="opacity-70 font-sans font-normal">
                          {book.pageCount}p
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 원목 책상 선반 베이스 그래픽 */}
            <div className="w-full max-w-lg wood-shelf h-7 rounded-sm flex items-center justify-center border-t border-[#8B5A2B]/40">
              <span className="text-[10px] font-serif-kr tracking-widest text-[#D4AF37]/60">
                JISAN'S BOOKSHELF
              </span>
            </div>
            <div className="w-[96%] max-w-md h-3 bg-[#1A0F0A]/20 blur-sm rounded-full -mt-1" />
          </div>
        )}
      </div>

      {/* AI 책 추천 모달 */}
      {recommendModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#F7F2E7] text-[#2C1810] max-w-lg w-full p-6 rounded-2xl border border-[#D1BE9C] shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between mb-4 border-b border-[#D6C2A5] pb-3">
              <h3 className="font-serif-kr font-bold text-lg flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#B8860B]" /> 서재지기 AI의 맞춤 도서 추천
              </h3>
              <button onClick={() => setRecommendModal(false)} className="text-gray-500 hover:text-black text-sm">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto text-sm leading-relaxed whitespace-pre-wrap font-serif-kr p-3 bg-[#FAF6EE] rounded-xl border border-[#E5DAC8]">
              {isRecLoading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Loader2 className="animate-spin text-[#8B5A2B]" size={32} />
                  <p className="text-xs text-[#7A614E]">지금까지 읽으신 책들의 결을 분석하고 있어요...</p>
                </div>
              ) : recommendText}
            </div>
            <button 
              onClick={() => setRecommendModal(false)} 
              className="mt-4 w-full bg-[#2C1810] text-[#EAD8B1] py-3 rounded-xl text-xs font-serif-kr cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// [2] 내 책상 (읽고 있는 책 뷰)
const DeskView = ({ books, onSelect, user, setTab }: any) => {
  const readingBooks = books.filter((b: any) => b.status === 'reading');
  const [abandonModal, setAbandonModal] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState('');
  const [reason, setReason] = useState('');

  // 잠시 덮어두기 (읽다 만 책 처리)
  const handleAbandon = async () => {
    if (!user || !abandonModal) return;
    const bookRef = doc(db, 'users', user.uid, 'books', abandonModal.id);
    await setDoc(bookRef, {
      status: 'abandoned',
      currentPage: Number(currentPage) || 0,
      abandonReason: reason || '잠시 덮어둠',
      endDate: new Date().toISOString().split('T')[0]
    }, { merge: true });
    setAbandonModal(null);
    setTab('tower');
  };

  // 완독 처리 (책상 -> 서재로)
  const handleFinish = async (book: any) => {
    if (!user) return;
    const bookRef = doc(db, 'users', user.uid, 'books', book.id);
    await setDoc(bookRef, {
      status: 'finished',
      endDate: new Date().toISOString().split('T')[0]
    }, { merge: true });
    setTab('tower');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between border-b border-[#DACDBD] pb-3">
        <div>
          <h2 className="font-serif-kr font-bold text-xl text-[#2C1810] flex items-center gap-2">
            <Coffee className="w-5 h-5 text-[#8B5A2B]" /> 내 책상 (읽는 중인 책)
          </h2>
          <p className="text-xs text-[#7A614E] mt-0.5">현재 읽고 있는 책들을 책상 위에 펼쳐두었어요.</p>
        </div>
        <button 
          onClick={() => setTab('search')} 
          className="text-xs bg-[#2C1810] text-[#EAD8B1] px-3 py-1.5 rounded-lg font-serif-kr hover:bg-[#42291B] cursor-pointer"
        >
          + 책 꺼내기
        </button>
      </div>

      {readingBooks.length === 0 ? (
        <div className="text-center py-16 px-6 bg-white/50 border-2 border-dashed border-[#D4C3AC] rounded-2xl">
          <BookOpen className="w-10 h-10 text-[#A89078] mx-auto mb-2 opacity-50" />
          <p className="font-serif-kr font-bold text-[#4A2D1C] text-sm">지금 책상 위에 펼쳐진 책이 없어요.</p>
          <p className="text-xs text-[#7A614E] mt-1 mb-4">읽기 시작한 책을 추가해 진도를 기록해보세요.</p>
          <button 
            onClick={() => setTab('search')} 
            className="text-xs bg-[#2C1810] text-[#EAD8B1] px-4 py-2 rounded-xl font-medium cursor-pointer"
          >
            새 책 등록하기
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {readingBooks.map((book: any) => {
            const pages = Number(book.pageCount) || 280;
            const cur = Number(book.currentPage) || 0;
            const progressPct = Math.min(100, Math.round((cur / pages) * 100));

            return (
              <div 
                key={book.id} 
                className="bg-white p-5 rounded-2xl border border-[#D9CDBF] shadow-sm hover:shadow-md transition-shadow flex flex-col gap-4"
              >
                <div className="flex gap-4 cursor-pointer" onClick={() => onSelect(book)}>
                  {book.thumbnail ? (
                    <img src={book.thumbnail} alt="cover" className="w-16 h-24 object-cover rounded shadow border border-black/10 flex-shrink-0" />
                  ) : (
                    <div className="w-16 h-24 bg-[#EFE7D8] rounded flex items-center justify-center text-[10px] text-[#7A614E] flex-shrink-0">
                      표지 없음
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif-kr font-bold text-base truncate mb-1 text-[#2C1810]">{book.title}</h3>
                    <p className="text-xs text-[#7A614E] truncate mb-2">{book.authors} | {book.publisher}</p>
                    
                    <div className="space-y-1.5 mt-2">
                      <div className="flex justify-between text-xs text-[#7A614E]">
                        <span>진도율</span>
                        <span className="font-bold text-[#2C1810]">{cur} / {pages}쪽 ({progressPct}%)</span>
                      </div>
                      <div className="w-full bg-[#EFE7D8] h-2 rounded-full overflow-hidden">
                        <div className="bg-[#D4AF37] h-full rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#EFE7D8]">
                  <button 
                    onClick={() => setAbandonModal(book)} 
                    className="flex-1 py-2 text-xs font-medium text-[#7A614E] hover:bg-[#F7F2E7] rounded-lg transition-colors cursor-pointer border border-[#E5DAC8]"
                  >
                    잠시 덮어두기 🏳️
                  </button>
                  <button 
                    onClick={() => handleFinish(book)} 
                    className="flex-1 py-2 text-xs font-bold text-[#1B4D3E] bg-[#1B4D3E]/10 hover:bg-[#1B4D3E]/20 rounded-lg transition-colors cursor-pointer border border-[#1B4D3E]/20"
                  >
                    다 읽었어요 📚
                  </button>
                  <button 
                    onClick={() => onSelect(book)} 
                    className="flex-1 py-2 text-xs font-bold text-[#2C1810] bg-[#D4AF37] hover:bg-[#C49A45] rounded-lg transition-colors cursor-pointer shadow-sm"
                  >
                    기록하기 ✏️
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 잠시 덮어두기 모달 */}
      {abandonModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#F7F2E7] text-[#2C1810] max-w-sm w-full p-6 rounded-2xl border border-[#D1BE9C] shadow-2xl">
            <h3 className="font-serif-kr font-bold text-lg mb-2">책 잠시 덮어두기 🏳️</h3>
            <p className="text-xs text-[#7A614E] mb-4">
              언제든 서재에서 다시 펼칠 수 있어요. 지금까지 읽은 쪽수만큼 서재 책탑에 반영됩니다.
            </p>
            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-bold mb-1 text-[#4A2D1C]">몇 쪽까지 읽으셨나요?</label>
                <input 
                  type="number" 
                  value={currentPage} 
                  onChange={e => setCurrentPage(e.target.value)} 
                  placeholder={`예: 85 (총 ${abandonModal.pageCount || 280}쪽)`} 
                  className="w-full p-2.5 bg-white border border-[#D1BE9C] rounded-lg text-sm" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1 text-[#4A2D1C]">덮어두는 이유 (선택)</label>
                <input 
                  type="text" 
                  value={reason} 
                  onChange={e => setReason(e.target.value)} 
                  placeholder="예: 문체가 안 맞아서, 나중에 다시 읽으려고" 
                  className="w-full p-2.5 bg-white border border-[#D1BE9C] rounded-lg text-sm" 
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setAbandonModal(null)} 
                className="flex-1 py-2.5 bg-white border border-[#D1BE9C] rounded-xl text-xs font-medium cursor-pointer"
              >
                취소
              </button>
              <button 
                onClick={handleAbandon} 
                className="flex-1 py-2.5 bg-[#8B3A3A] text-white rounded-xl text-xs font-bold hover:bg-[#732B2B] cursor-pointer"
              >
                서재로 보내기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// [3] 도서 검색 뷰 (API 키 없어도 구글 북스로 검색 가능하도록 개선)
const BookSearchView = ({ kakaoApiKey, apiKey, onSelectForAdd }: any) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthor, setManualAuthor] = useState('');
  const [manualPages, setManualPages] = useState(280);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim()) performSearch(query);
      else setResults([]);
    }, 450);
    return () => clearTimeout(timer);
  }, [query]);

  const performSearch = async (q: string) => {
    setIsSearching(true);
    try {
      // 1순위: 카카오 도서 검색 (API 키가 있을 경우)
      if (kakaoApiKey) {
        const res = await fetch(`https://dapi.kakao.com/v3/search/book?query=${encodeURIComponent(q)}&size=10`, {
          headers: { 'Authorization': `KakaoAK ${kakaoApiKey}` }
        });
        const data = await res.json();
        if (data.documents && data.documents.length > 0) {
          const list = data.documents.map((item: any, idx: number) => ({
            id: `k_${Date.now()}_${idx}`,
            isbn: item.isbn,
            title: item.title || '제목 없음',
            authors: item.authors?.join(', ') || '작자 미상',
            publisher: item.publisher || '출판사 모름',
            thumbnail: item.thumbnail?.replace('http:', 'https:') || null
          }));
          setResults(list);
          setIsSearching(false);
          return;
        }
      }

      // 2순위 (무키 폴백): 구글 북스 검색 (API 키 없이도 바로 검색 가능!)
      const gRes = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=10`);
      const gData = await gRes.json();
      if (gData.items && gData.items.length > 0) {
        const list = gData.items.map((item: any, idx: number) => ({
          id: `g_${Date.now()}_${idx}`,
          isbn: item.volumeInfo.industryIdentifiers?.[0]?.identifier || '',
          title: item.volumeInfo.title || '제목 없음',
          authors: item.volumeInfo.authors?.join(', ') || '작자 미상',
          publisher: item.volumeInfo.publisher || '출판사 모름',
          thumbnail: item.volumeInfo.imageLinks?.thumbnail?.replace('http:', 'https:') || null,
          pageCount: item.volumeInfo.pageCount || null
        }));
        setResults(list);
      } else {
        setResults([]);
      }
    } catch (err) {
      console.error("Search error:", err);
    }
    setIsSearching(false);
  };

  const handleManualAdd = () => {
    if (!manualTitle.trim()) return alert("책 제목을 입력해주세요!");
    onSelectForAdd({
      title: manualTitle,
      authors: manualAuthor || '작자 미상',
      publisher: '직접 입력',
      thumbnail: null,
      pageCount: Number(manualPages) || 280
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="border-b border-[#DACDBD] pb-3 flex items-center justify-between">
        <div>
          <h2 className="font-serif-kr font-bold text-xl text-[#2C1810] flex items-center gap-2">
            <Search className="w-5 h-5 text-[#8B5A2B]" /> 서재에 책 등록하기
          </h2>
          <p className="text-xs text-[#7A614E] mt-0.5">책 제목이나 저자를 검색하세요. (카카오 키 없이도 즉시 검색 가능)</p>
        </div>
        <button 
          onClick={() => setManualMode(!manualMode)} 
          className="text-xs text-[#8B5A2B] underline hover:text-[#2C1810] cursor-pointer"
        >
          {manualMode ? '검색 모드로' : '직접 입력하기'}
        </button>
      </div>

      {manualMode ? (
        <div className="bg-white p-6 rounded-2xl border border-[#D9CDBF] space-y-4">
          <h3 className="font-serif-kr font-bold text-sm text-[#2C1810]">도서 정보 직접 입력</h3>
          <div>
            <label className="block text-xs font-bold text-[#4A2D1C] mb-1">책 제목 *</label>
            <input 
              type="text" 
              value={manualTitle} 
              onChange={e => setManualTitle(e.target.value)} 
              placeholder="예: 참을 수 없는 존재의 가벼움" 
              className="w-full p-2.5 bg-[#FAF6EE] border border-[#D1BE9C] rounded-lg text-sm" 
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#4A2D1C] mb-1">저자</label>
            <input 
              type="text" 
              value={manualAuthor} 
              onChange={e => setManualAuthor(e.target.value)} 
              placeholder="예: 밀란 쿤데라" 
              className="w-full p-2.5 bg-[#FAF6EE] border border-[#D1BE9C] rounded-lg text-sm" 
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#4A2D1C] mb-1">총 페이지 수 (쪽수)</label>
            <input 
              type="number" 
              value={manualPages} 
              onChange={e => setManualPages(Number(e.target.value))} 
              className="w-full p-2.5 bg-[#FAF6EE] border border-[#D1BE9C] rounded-lg text-sm" 
            />
          </div>
          <button 
            onClick={handleManualAdd} 
            className="w-full py-3 bg-[#2C1810] text-[#EAD8B1] rounded-xl text-xs font-serif-kr font-bold hover:bg-[#42291B] cursor-pointer"
          >
            책 정보 작성으로 이동
          </button>
        </div>
      ) : (
        <>
          <div className="relative">
            <input 
              type="text" 
              value={query} 
              onChange={e => setQuery(e.target.value)} 
              placeholder="책 제목 또는 저자를 입력해보세요..." 
              className="w-full bg-white border-2 border-[#D1BE9C] focus:border-[#8B5A2B] rounded-xl py-3.5 pl-11 pr-4 text-sm focus:outline-none shadow-sm" 
            />
            <Search className="absolute left-4 top-4 w-4 h-4 text-[#A89078]" />
          </div>

          {isSearching ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <Loader2 className="animate-spin text-[#8B5A2B]" size={32} />
              <p className="text-xs text-[#7A614E]">도서 정보를 탐색 중입니다...</p>
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((book) => (
                <div key={book.id} className="bg-white p-4 rounded-xl border border-[#D9CDBF] flex items-center justify-between gap-4 hover:border-[#8B5A2B] transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    {book.thumbnail ? (
                      <img src={book.thumbnail} alt="cover" className="w-12 h-16 object-cover rounded shadow-sm flex-shrink-0" />
                    ) : (
                      <div className="w-12 h-16 bg-[#EFE7D8] rounded flex items-center justify-center text-[10px] text-[#7A614E] flex-shrink-0">
                        표지 없음
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-serif-kr font-bold text-sm truncate text-[#2C1810]">{book.title}</h4>
                      <p className="text-xs text-[#7A614E] truncate mt-0.5">{book.authors} | {book.publisher}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => onSelectForAdd(book)} 
                    className="bg-[#2C1810] hover:bg-[#42291B] text-[#EAD8B1] px-3.5 py-2 rounded-lg text-xs font-serif-kr whitespace-nowrap cursor-pointer"
                  >
                    선택
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

// [4] 책 정보 작성 뷰 (책등 컬러 커스텀 및 상태 선택)
const BookAddFormView = ({ user, initialBook, onSaved }: any) => {
  const [bookData, setBookData] = useState({
    title: initialBook?.title || '',
    displayTitle: initialBook?.title || '',
    authors: initialBook?.authors || '',
    publisher: initialBook?.publisher || '',
    pageCount: initialBook?.pageCount || 280,
    spineColor: getRandomColor(),
    textColor: '#FFFFFF',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    thumbnail: initialBook?.thumbnail || null
  });
  
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (status: 'finished' | 'reading') => {
    if (!user) return alert("로그인 정보를 확인해주세요.");
    setIsSaving(true);
    try {
      const newBookRef = doc(collection(db, 'users', user.uid, 'books'));
      const finalBook = {
        ...bookData,
        id: newBookRef.id,
        status,
        currentPage: status === 'reading' ? 0 : bookData.pageCount,
        rating: 0,
        review: '',
        noteHtml: '',
        createdAt: Date.now()
      };
      await setDoc(newBookRef, finalBook);
      onSaved(finalBook);
    } catch (e) {
      console.error(e);
      alert("도서 저장에 실패했습니다.");
    }
    setIsSaving(false);
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="border-b border-[#DACDBD] pb-3">
        <h2 className="font-serif-kr font-bold text-xl text-[#2C1810] flex items-center gap-2">
          <BookKey className="w-5 h-5 text-[#8B5A2B]" /> 서재 등록 정보 작성
        </h2>
        <p className="text-xs text-[#7A614E] mt-0.5">책등의 색상과 쪽수를 확인하고 원하는 위치에 꽂아주세요.</p>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-[#D9CDBF] shadow-sm space-y-5">
        {/* 책등 미리보기 */}
        <div className="flex flex-col items-center justify-center p-4 bg-[#FAF6EE] rounded-xl border border-[#E5DAC8] gap-3">
          <span className="text-[11px] text-[#7A614E]">서재에 꽂힐 책등 미리보기</span>
          <div 
            className="book-spine w-full max-w-xs h-10 flex items-center justify-center px-4"
            style={{ backgroundColor: bookData.spineColor }}
          >
            <span className="font-serif-kr font-bold text-sm truncate" style={{ color: bookData.textColor }}>
              {bookData.displayTitle || bookData.title}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#4A2D1C] mb-1">책등 표시 제목 (너무 길면 줄여주세요)</label>
          <input 
            type="text" 
            value={bookData.displayTitle} 
            onChange={e => setBookData({ ...bookData, displayTitle: e.target.value })} 
            className="w-full p-2.5 bg-[#FAF6EE] border border-[#D1BE9C] rounded-lg text-sm font-serif-kr" 
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#4A2D1C] mb-1">책등 배경색</label>
            <input 
              type="color" 
              value={bookData.spineColor} 
              onChange={e => setBookData({ ...bookData, spineColor: e.target.value })} 
              className="w-full h-10 bg-white border border-[#D1BE9C] rounded-lg p-1 cursor-pointer" 
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#4A2D1C] mb-1">글자색</label>
            <input 
              type="color" 
              value={bookData.textColor} 
              onChange={e => setBookData({ ...bookData, textColor: e.target.value })} 
              className="w-full h-10 bg-white border border-[#D1BE9C] rounded-lg p-1 cursor-pointer" 
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-[#4A2D1C]">총 페이지 수 (쪽수)</label>
            <div className="flex gap-1">
              <button 
                type="button"
                onClick={() => setBookData(p => ({ ...p, pageCount: Math.max(10, p.pageCount - 10) }))}
                className="text-[10px] bg-[#EFE7D8] px-2 py-0.5 rounded border border-[#DACDBD]"
              >
                -10
              </button>
              <button 
                type="button"
                onClick={() => setBookData(p => ({ ...p, pageCount: p.pageCount + 10 }))}
                className="text-[10px] bg-[#EFE7D8] px-2 py-0.5 rounded border border-[#DACDBD]"
              >
                +10
              </button>
            </div>
          </div>
          <input 
            type="number" 
            value={bookData.pageCount} 
            onChange={e => setBookData({ ...bookData, pageCount: Number(e.target.value) })} 
            className="w-full p-2.5 bg-[#FAF6EE] border border-[#D1BE9C] rounded-lg text-sm font-bold" 
          />
        </div>

        <div className="pt-4 border-t border-[#EFE7D8] space-y-2">
          <button 
            onClick={() => handleSave('finished')} 
            disabled={isSaving}
            className="w-full bg-[#2C1810] hover:bg-[#42291B] text-[#EAD8B1] py-3.5 rounded-xl font-serif-kr font-bold text-sm shadow cursor-pointer flex items-center justify-center gap-2"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            다 읽은 책으로 꽂기 (서재 책탑으로)
          </button>
          <button 
            onClick={() => handleSave('reading')} 
            disabled={isSaving}
            className="w-full bg-[#EFE7D8] hover:bg-[#E5DAC8] text-[#2C1810] py-3.5 rounded-xl font-serif-kr font-bold text-sm border border-[#D1BE9C] cursor-pointer flex items-center justify-center gap-2"
          >
            지금 읽기 시작하기 (내 책상으로)
          </button>
        </div>
      </div>
    </div>
  );
};

// [5] 도서 상세 뷰 (독서노트, AI 대화 요약 연동, 영수증 방명록)
const BookDetailView = ({ user, book, apiKey, onClose }: any) => {
  const [activeTab, setActiveTab] = useState<'note' | 'info' | 'aiChat' | 'receipt'>('note');
  const [noteHtml, setNoteHtml] = useState(book.noteHtml || '');
  const [rating, setRating] = useState(book.rating || 0);
  const [review, setReview] = useState(book.review || '');
  const [startDate, setStartDate] = useState(book.startDate || '');
  const [endDate, setEndDate] = useState(book.endDate || '');
  const [isSaved, setIsSaved] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);

  const handleSaveAll = async () => {
    if (!user || !book) return;
    try {
      const currentHtml = editorRef.current ? editorRef.current.innerHTML : noteHtml;
      const bookRef = doc(db, 'users', user.uid, 'books', book.id);
      await setDoc(bookRef, {
        noteHtml: currentHtml, rating, review, startDate, endDate
      }, { merge: true });
      
      setNoteHtml(currentHtml);
      setIsSaved(true);
      setTimeout(() => { setIsSaved(false); onClose(); }, 700);
    } catch (e) {
      console.error(e);
      alert("기록 저장 중 오류가 발생했습니다.");
    }
  };

  const handleDelete = async () => {
    if (window.confirm("이 책의 모든 독서 기록을 서재에서 삭제할까요?")) {
      await deleteDoc(doc(db, 'users', user.uid, 'books', book.id));
      onClose();
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between border-b border-[#DACDBD] pb-3">
        <h2 className="font-serif-kr font-bold text-lg text-[#2C1810] truncate max-w-xs md:max-w-md">
          {book.title}
        </h2>
        <button 
          onClick={handleSaveAll}
          className="bg-[#2C1810] hover:bg-[#42291B] text-[#EAD8B1] px-4 py-2 rounded-xl text-xs font-serif-kr font-bold shadow flex items-center gap-1.5 cursor-pointer"
        >
          {isSaved ? "저장 완료! ✔️" : <><Save className="w-3.5 h-3.5" /> 기록 저장</>}
        </button>
      </div>

      {/* 탭 버튼들 */}
      <div className="flex gap-1.5 border-b border-[#D6C2A5] pb-2">
        <button 
          onClick={() => setActiveTab('note')} 
          className={`flex-1 py-2 text-xs font-serif-kr font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'note' ? 'bg-[#2C1810] text-[#EAD8B1]' : 'bg-[#EFE7D8] text-[#7A614E]'}`}
        >
          독서 노트 & 발췌
        </button>
        <button 
          onClick={() => setActiveTab('aiChat')} 
          className={`flex-1 py-2 text-xs font-serif-kr font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'aiChat' ? 'bg-[#2C1810] text-[#EAD8B1]' : 'bg-[#EFE7D8] text-[#7A614E]'}`}
        >
          AI 독서 모임 💬
        </button>
        <button 
          onClick={() => setActiveTab('info')} 
          className={`flex-1 py-2 text-xs font-serif-kr font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'info' ? 'bg-[#2C1810] text-[#EAD8B1]' : 'bg-[#EFE7D8] text-[#7A614E]'}`}
        >
          책 평가 및 일자
        </button>
        <button 
          onClick={() => setActiveTab('receipt')} 
          className={`flex-1 py-2 text-xs font-serif-kr font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'receipt' ? 'bg-[#2C1810] text-[#EAD8B1]' : 'bg-[#EFE7D8] text-[#7A614E]'}`}
        >
          감성 영수증
        </button>
      </div>

      <div className="min-h-[420px]">
        {activeTab === 'note' && (
          <NoteEditor 
            apiKey={apiKey} 
            initialHtml={noteHtml} 
            editorRef={editorRef} 
          />
        )}

        {activeTab === 'aiChat' && (
          <AIChatView 
            apiKey={apiKey} 
            book={book} 
            noteHtml={noteHtml} 
            review={review}
            onApplyToNote={(summaryText: string) => {
              if (editorRef.current) {
                editorRef.current.innerHTML += `<br><div class="ai-note" style="border-left: 3px solid #D4AF37; padding: 8px 12px; background: #FAF6EE; margin: 8px 0; font-family: serif;"><strong>[AI 독서 모임 정리]</strong><br>${summaryText.replace(/\n/g, '<br>')}</div><br>`;
              }
              setActiveTab('note');
              alert("독서 모임 대화 요약이 노트에 쏙 반영되었습니다!");
            }}
          />
        )}

        {activeTab === 'info' && (
          <div className="bg-white p-6 rounded-2xl border border-[#D9CDBF] space-y-5">
            <div>
              <label className="block text-xs font-bold text-[#4A2D1C] mb-1.5">별점</label>
              <div className="flex gap-1 items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button 
                    key={star} 
                    type="button" 
                    onClick={() => setRating(star)} 
                    className="text-2xl text-[#E2C275] focus:outline-none"
                  >
                    {rating >= star ? '★' : '☆'}
                  </button>
                ))}
                <span className="ml-2 text-xs font-bold text-[#7A614E]">{rating}점</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4A2D1C] mb-1.5">한줄평</label>
              <input 
                type="text" 
                value={review} 
                onChange={e => setReview(e.target.value)} 
                placeholder="이 책을 한 줄로 요약한다면?" 
                className="w-full p-3 bg-[#FAF6EE] border border-[#D1BE9C] rounded-lg text-sm" 
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#4A2D1C] mb-1">읽기 시작한 날</label>
                <input 
                  type="date" 
                  value={startDate} 
                  onChange={e => setStartDate(e.target.value)} 
                  className="w-full p-2 bg-[#FAF6EE] border border-[#D1BE9C] rounded-lg text-xs" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A2D1C] mb-1">다 읽은 날</label>
                <input 
                  type="date" 
                  value={endDate} 
                  onChange={e => setEndDate(e.target.value)} 
                  className="w-full p-2 bg-[#FAF6EE] border border-[#D1BE9C] rounded-lg text-xs" 
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#EFE7D8]">
              <button 
                onClick={handleDelete} 
                className="w-full py-2.5 text-xs text-red-700 bg-red-50 hover:bg-red-100 rounded-lg font-bold border border-red-200 cursor-pointer"
              >
                🗑️ 이 책 기록 삭제하기
              </button>
            </div>
          </div>
        )}

        {activeTab === 'receipt' && (
          <div className="bg-white p-6 max-w-sm mx-auto rounded-xl border border-dashed border-gray-400 font-mono text-xs space-y-3 shadow">
            <div className="text-center border-b border-dashed border-gray-400 pb-3">
              <h4 className="font-bold text-sm tracking-wider">JISAN'S READING RECEIPT</h4>
              <p className="text-[10px] text-gray-500 mt-0.5">{new Date().toLocaleDateString()}</p>
            </div>
            <div>
              <p className="font-bold text-sm">{book.title}</p>
              <p className="text-gray-500">{book.authors}</p>
              <p className="text-gray-500">총 {book.pageCount}쪽 완독</p>
            </div>
            <div className="border-t border-dashed border-gray-300 pt-2 flex justify-between font-bold">
              <span>RATING</span>
              <span>{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</span>
            </div>
            {review && (
              <div className="border-t border-dashed border-gray-300 pt-2">
                <span className="text-[10px] text-gray-400 block mb-0.5">ONE-LINE REVIEW</span>
                <p className="italic bg-gray-50 p-2 rounded">"{review}"</p>
              </div>
            )}
            <div className="text-center pt-3 border-t border-dashed border-gray-400 text-[10px] text-gray-400">
              THANK YOU FOR READING
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// [6] AI 독서 모임 뷰 (대화 후 감상문 자동 반영 기능 탑재)
const AIChatView = ({ apiKey, book, noteHtml, review, onApplyToNote }: any) => {
  const [messages, setMessages] = useState<any[]>([{
    role: 'model',
    content: `안녕하세요! "${book.title}"에 대해 도란도란 이야기를 나눠볼까요? 어떤 문장이 가장 마음에 남으셨나요?`
  }]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || !apiKey) return;
    const userMsg = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const cleanNote = (noteHtml || '').replace(/<[^>]*>?/gm, '');
    const contextPrompt = `너는 나와 "${book.title}" (저자: ${book.authors})로 따뜻하고 깊이 있는 독서 모임을 진행하는 파트너야. 내가 적어둔 독서 노트: "${cleanNote}", 내 한줄평: "${review}". 이 맥락을 바탕으로 다정하고 사려 깊게 1~2문장으로 답하며 생각을 물어봐줘. 내 말: ${input}`;

    const res = await callGeminiAPI(contextPrompt, apiKey, null, messages.slice(1));
    setMessages(prev => [...prev, { role: 'model', content: res || '네트워크나 API 설정을 확인해주세요.' }]);
    setIsTyping(false);
  };

  // 대화 내용을 한 번에 감상문으로 추출해 독서 노트에 반영
  const handleSummarizeToNote = async () => {
    if (!apiKey || messages.length < 2) return alert("대화를 먼저 한두 마디 나누어 주세요!");
    setIsSummarizing(true);
    const chatTranscript = messages.map(m => `${m.role === 'user' ? '나' : '파트너'}: ${m.content}`).join('\n');
    const prompt = `우리가 나눈 "${book.title}" 독서 대화 내용이야:\n${chatTranscript}\n\n이 대화에서 내가 느낀 핵심 감상과 사유를 우아한 문장의 독서 노트(3~4줄 내외)로 깔끔하게 정리해줘.`;
    
    const summary = await callGeminiAPI(prompt, apiKey);
    setIsSummarizing(false);
    if (summary) onApplyToNote(summary);
  };

  return (
    <div className="flex flex-col h-[480px] bg-white rounded-2xl border border-[#D9CDBF] overflow-hidden">
      <div className="bg-[#FAF6EE] p-3 border-b border-[#E5DAC8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#8B5A2B]" />
          <span className="text-xs font-serif-kr font-bold text-[#2C1810]">서재지기 AI와의 독서 살롱</span>
        </div>
        <button 
          onClick={handleSummarizeToNote} 
          disabled={isSummarizing || !apiKey}
          className="text-[11px] bg-[#D4AF37] hover:bg-[#C49A45] text-[#2C1810] font-serif-kr font-bold px-3 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 disabled:opacity-50"
        >
          {isSummarizing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
          대화로 독서노트 쓰기
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 font-serif-kr text-sm">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[82%] p-3 rounded-2xl ${m.role === 'user' ? 'bg-[#2C1810] text-[#F4ECD8] rounded-tr-none' : 'bg-[#FAF6EE] text-[#2C1810] border border-[#E5DAC8] rounded-tl-none'}`}>
              {m.content}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-[#FAF6EE] p-3 rounded-2xl border border-[#E5DAC8] text-xs text-[#7A614E] flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> 생각을 가다듬는 중...
            </div>
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      <div className="p-3 border-t border-[#EFE7D8] bg-[#FAF6EE] flex gap-2">
        <input 
          type="text" 
          value={input} 
          onChange={e => setInput(e.target.value)} 
          onKeyDown={e => e.key === 'Enter' && handleSend()} 
          placeholder={apiKey ? "책에 대한 감상을 나눠보세요..." : "설정에서 Gemini API 키를 먼저 입력해주세요"} 
          className="flex-1 p-2.5 bg-white border border-[#D1BE9C] rounded-xl text-sm focus:outline-none" 
          disabled={!apiKey || isTyping} 
        />
        <button 
          onClick={handleSend} 
          disabled={!input.trim() || !apiKey || isTyping}
          className="bg-[#2C1810] text-[#EAD8B1] px-4 rounded-xl text-xs font-serif-kr cursor-pointer disabled:opacity-50"
        >
          전송
        </button>
      </div>
    </div>
  );
};

// [7] 독서 노트 에디터 (사진 속 형광펜/밑줄 감지 멀티모달 OCR 탑재)
const NoteEditor = ({ apiKey, initialHtml, editorRef }: any) => {
  const fileInputRef = useRef<any>(null);
  const [isOcrLoading, setIsOcrLoading] = useState(false);

  useEffect(() => {
    if (editorRef.current && initialHtml && editorRef.current.innerHTML === '') {
      editorRef.current.innerHTML = initialHtml;
    }
  }, [initialHtml]);

  const exec = (cmd: string, val: any = null) => {
    document.execCommand(cmd, false, val);
    editorRef.current?.focus();
  };

  // 사진 속 형광펜 / 밑줄 친 문장 정밀 추출 OCR
  const handleHighlighterOcr = (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!apiKey) return alert("설정 탭에서 Gemini API 키를 먼저 입력해 주세요!");

    setIsOcrLoading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      const prompt = `이 책 페이지 사진에서 노란색/연두색 등 형광펜이 칠해져 있거나 손으로 그은 밑줄이 있는 문장만 찾아내서 텍스트로 정확히 추출해줘. 주변의 강조되지 않은 글자는 모두 배제하고, 오직 강조된 핵심 구절만 인용문 형태로 출력해줘. 밑줄이나 형광펜이 안 보인다면 사진 속 가장 중심 문단을 추출해줘. 앞뒤 설명이나 부연 없이 오직 추출된 본문만 출력해.`;

      const text = await callGeminiAPI(prompt, apiKey, base64);
      if (text && editorRef.current) {
        const quoteHtml = `
          <br>
          <div style="background: #FFFBEB; border-left: 4px solid #F59E0B; padding: 10px 14px; border-radius: 4px; margin: 10px 0; font-family: serif; color: #451A03;">
            <span style="font-size: 11px; color: #B45309; font-weight: bold; display: block; margin-bottom: 4px;">📖 형광펜 발췌 구절</span>
            <span style="background: rgba(254, 240, 138, 0.7); padding: 1px 3px;">"${text.replace(/\n/g, '<br>')}"</span>
          </div>
          <br>
        `;
        editorRef.current.innerHTML += quoteHtml;
      } else {
        alert("형광펜 문장을 인식하지 못했습니다. 조명이 밝은 곳에서 다시 촬영해 주세요.");
      }
      setIsOcrLoading(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#D9CDBF] overflow-hidden flex flex-col h-[480px]">
      <div className="bg-[#FAF6EE] p-2.5 border-b border-[#E5DAC8] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <button onClick={() => exec('bold')} className="p-1.5 px-2 bg-white border border-[#D1BE9C] rounded text-xs font-bold">B</button>
          <button onClick={() => exec('hiliteColor', '#FEF08A')} className="p-1.5 px-2 bg-[#FEF08A] border border-[#D1BE9C] rounded text-xs font-bold">형광펜</button>
          <button onClick={() => exec('insertUnorderedList')} className="p-1.5 px-2 bg-white border border-[#D1BE9C] rounded text-xs">• 목록</button>
        </div>
        
        <div>
          <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleHighlighterOcr} />
          <button 
            onClick={() => fileInputRef.current?.click()} 
            disabled={isOcrLoading}
            className="flex items-center gap-1.5 bg-[#2C1810] text-[#EAD8B1] px-3 py-1.5 rounded-lg text-xs font-serif-kr cursor-pointer hover:bg-[#42291B] disabled:opacity-50"
          >
            {isOcrLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
            사진 형광펜 발췌 (OCR)
          </button>
        </div>
      </div>

      <div 
        ref={editorRef} 
        contentEditable 
        className="editor-placeholder flex-1 p-5 overflow-y-auto focus:outline-none font-serif-kr text-sm leading-relaxed text-[#2C1810]" 
        data-placeholder="이 책에서 느낀 감상이나 좋은 문장을 자유롭게 기록해보세요..." 
      />
    </div>
  );
};

// [8] 독서 통계 및 기록 목록
const RecordView = ({ books }: any) => {
  const finished = books.filter((b: any) => b.status === 'finished');
  const abandoned = books.filter((b: any) => b.status === 'abandoned');
  const reading = books.filter((b: any) => b.status === 'reading');

  const totalPagesRead = books.reduce((sum: number, b: any) => {
    if (b.status === 'finished') return sum + (Number(b.pageCount) || 280);
    if (b.status === 'abandoned') return sum + (Number(b.currentPage) || 0);
    if (b.status === 'reading') return sum + (Number(b.currentPage) || 0);
    return sum;
  }, 0);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="border-b border-[#DACDBD] pb-3">
        <h2 className="font-serif-kr font-bold text-xl text-[#2C1810] flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#8B5A2B]" /> 서재 통계 및 연대기
        </h2>
        <p className="text-xs text-[#7A614E] mt-0.5">차곡차곡 쌓여온 지산 님의 독서 발자취입니다.</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-xl border border-[#D9CDBF] text-center">
          <span className="text-xs text-[#7A614E]">완독한 책</span>
          <p className="font-serif-kr font-bold text-2xl text-[#1B4D3E] mt-1">{finished.length}권</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9CDBF] text-center">
          <span className="text-xs text-[#7A614E]">읽는 중</span>
          <p className="font-serif-kr font-bold text-2xl text-[#B8860B] mt-1">{reading.length}권</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9CDBF] text-center">
          <span className="text-xs text-[#7A614E]">읽다 만 책</span>
          <p className="font-serif-kr font-bold text-2xl text-[#8B3A3A] mt-1">{abandoned.length}권</p>
        </div>
      </div>

      <div className="bg-[#2D1B12] text-[#F4ECD8] p-5 rounded-xl border border-[#523321] flex justify-between items-center">
        <div>
          <p className="text-xs text-[#A89078]">서재 전체 누적 독서량</p>
          <p className="font-serif-kr text-2xl font-bold text-[#E2C275] mt-0.5">
            총 {totalPagesRead.toLocaleString()} 쪽
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-[#A89078]">책탑 높이</p>
          <p className="font-serif-kr text-xl font-bold text-[#EAD8B1]">
            {(totalPagesRead * PAGE_THICKNESS_CM).toFixed(1)} cm
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-serif-kr font-bold text-sm text-[#2C1810]">도서별 상세 내역</h3>
        {books.map((b: any) => (
          <div key={b.id} className="bg-white p-4 rounded-xl border border-[#D9CDBF] flex items-center justify-between">
            <div>
              <h4 className="font-serif-kr font-bold text-sm text-[#2C1810]">{b.title}</h4>
              <p className="text-xs text-[#7A614E] mt-0.5">{b.authors} | {b.pageCount}쪽</p>
            </div>
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md ${b.status === 'finished' ? 'bg-[#1B4D3E]/10 text-[#1B4D3E]' : b.status === 'reading' ? 'bg-[#D4AF37]/20 text-[#8B5A2B]' : 'bg-[#8B3A3A]/10 text-[#8B3A3A]'}`}>
              {b.status === 'finished' ? '완독' : b.status === 'reading' ? '읽는 중' : '중단'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// [9] 설정 뷰
const SettingsView = ({ apiKey, kakaoApiKey, saveKeys }: any) => {
  const [gKey, setGKey] = useState(apiKey);
  const [kKey, setKKey] = useState(kakaoApiKey);
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = () => {
    saveKeys(gKey, kKey);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="border-b border-[#DACDBD] pb-3">
        <h2 className="font-serif-kr font-bold text-xl text-[#2C1810] flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#8B5A2B]" /> 서재 연동 설정
        </h2>
        <p className="text-xs text-[#7A614E] mt-0.5">Gemini AI와 도서 검색 API 키를 설정합니다.</p>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-[#D9CDBF] space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#4A2D1C] mb-1">
            Gemini API 키 (독서 모임 대화, 쪽수 추론, 사진 형광펜 OCR용)
          </label>
          <input 
            type="password" 
            value={gKey} 
            onChange={e => setGKey(e.target.value)} 
            placeholder="AI Studio에서 발급받은 Gemini API 키" 
            className="w-full p-2.5 bg-[#FAF6EE] border border-[#D1BE9C] rounded-lg text-xs font-mono" 
          />
          <p className="text-[11px] text-[#7A614E] mt-1">Google AI Studio에서 무료로 발급받을 수 있어요.</p>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#4A2D1C] mb-1">
            카카오 도서 검색 REST API 키 (선택 사항)
          </label>
          <input 
            type="text" 
            value={kKey} 
            onChange={e => setKKey(e.target.value)} 
            placeholder="비워두셔도 구글 북스를 통해 기본 검색됩니다" 
            className="w-full p-2.5 bg-[#FAF6EE] border border-[#D1BE9C] rounded-lg text-xs font-mono" 
          />
        </div>

        <button 
          onClick={handleSave} 
          className="w-full py-3 bg-[#2C1810] hover:bg-[#42291B] text-[#EAD8B1] rounded-xl text-xs font-serif-kr font-bold cursor-pointer transition-colors shadow"
        >
          {isSaved ? '✔️ 기기 및 클라우드에 저장 완료!' : '키 저장하기'}
        </button>
      </div>

      <p className="text-center text-xs text-[#7A614E]">
        지산의 서재 v2.0 (개선판)<br />
        모든 독서 데이터는 Firebase Firestore에 안전하게 보관됩니다.
      </p>
    </div>
  );
};
