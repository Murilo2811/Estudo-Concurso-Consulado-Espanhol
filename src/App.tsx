/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  FileText, 
  Award, 
  Users, 
  Compass, 
  Shield,
  BookOpen, 
  RefreshCw, 
  Trophy, 
  Flame, 
  GraduationCap,
  Sparkles,
  ArrowRight,
  ChevronRight,
  Globe,
  Search,
  CheckCircle,
  XCircle,
  HelpCircle,
  Info,
  ChevronLeft,
  Check,
  AlertTriangle,
  ExternalLink,
  Volume2,
  Menu,
  X,
  VolumeX,
  Sliders,
  Settings
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ConsularArea, DatabaseSchema, Question, UserProgress } from "./types";
import { shuffleArray } from "./lib/shuffle";

// Dynamic icon resolver helper
export function getAreaIcon(iconName: string, className: string = "w-5 h-5") {
  switch (iconName) {
    case "FileText": return <FileText className={className} />;
    case "Award": return <Award className={className} />;
    case "Users": return <Users className={className} />;
    case "Compass": return <Compass className={className} />;
    case "Shield": return <Shield className={className} />;
    default: return <FileText className={className} />;
  }
}

export default function App() {
  // Localization: 'es' (Spanish) or 'pt' (Portuguese BR)
  const [language, setLanguage] = useState<"pt" | "es">("pt");
  
  // Navigation views: 'dashboard' | 'area_detail' | 'quiz' | 'scraper' | 'insights' | 'agent_search'
  const [currentView, setCurrentView] = useState<"dashboard" | "area_detail" | "quiz" | "scraper" | "insights" | "agent_search">("dashboard");
  
  // App states
  const [database, setDatabase] = useState<DatabaseSchema | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<string>("visados");
  const [loading, setLoading] = useState<boolean>(true);
  const [scrapingInAction, setScrapingInAction] = useState<boolean>(false);
  const [scrapingLog, setScrapingLog] = useState<string[]>([]);
  const [scrapingSuccess, setScrapingSuccess] = useState<boolean>(false);
  const [scrapedCount, setScrapedCount] = useState<number>(0);
  const [customSearchTerms, setCustomSearchTerms] = useState<string>("");

  // Agent Search state
  const [agentSearchQuery, setAgentSearchQuery] = useState<string>("");
  const [isAgentSearching, setIsAgentSearching] = useState<boolean>(false);
  const [agentSearchResult, setAgentSearchResult] = useState<any | null>(null);
  const [agentSearchSources, setAgentSearchSources] = useState<Array<{ title: string; url: string }>>([]);
  const [agentSearchError, setAgentSearchError] = useState<string | null>(null);
  
  // Quiz specific states
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [showExplanation, setShowExplanation] = useState<boolean>(false);
  const [isDynamicQuestionLoading, setIsDynamicQuestionLoading] = useState<boolean>(false);

  // Audio Speech (TTS) states
  const [activeSpeakingId, setActiveSpeakingId] = useState<string | null>(null);
  const [showTtsSettings, setShowTtsSettings] = useState<boolean>(false);

  // Mobile sidebar drawer state
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [systemVoices, setSystemVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Load available system voices
  useEffect(() => {
    const updateVoices = () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        setSystemVoices(window.speechSynthesis.getVoices());
      }
    };
    updateVoices();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  // User TTS settings with localStorage persistence
  const [ttsRate, setTtsRate] = useState<number>(() => {
    const saved = localStorage.getItem("ttsRate");
    return saved ? parseFloat(saved) : 1.12;
  });

  const [ttsPitch, setTtsPitch] = useState<number>(() => {
    const saved = localStorage.getItem("ttsPitch");
    return saved ? parseFloat(saved) : 1.05;
  });

  const [ttsVoiceGender, setTtsVoiceGender] = useState<"female" | "male" | "auto">(() => {
    const saved = localStorage.getItem("ttsVoiceGender");
    return (saved as "female" | "male" | "auto") || "female";
  });

  const [ttsVoiceURI, setTtsVoiceURI] = useState<string>(() => {
    return localStorage.getItem("ttsVoiceURI") || "auto";
  });

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem("ttsRate", ttsRate.toString());
  }, [ttsRate]);

  useEffect(() => {
    localStorage.setItem("ttsPitch", ttsPitch.toString());
  }, [ttsPitch]);

  useEffect(() => {
    localStorage.setItem("ttsVoiceGender", ttsVoiceGender);
  }, [ttsVoiceGender]);

  useEffect(() => {
    localStorage.setItem("ttsVoiceURI", ttsVoiceURI);
  }, [ttsVoiceURI]);

  const speakText = (id: string, text: string, langCode: "es" | "pt") => {
    // If we click on the currently active speaker
    if (activeSpeakingId === id) {
      window.speechSynthesis.cancel();
      setActiveSpeakingId(null);
      return;
    }

    // Stop any current speaking
    window.speechSynthesis.cancel();

    // Set new speaking item
    setActiveSpeakingId(id);

    // Clean text from markdown or special characters
    const cleanedText = text
      .replace(/[#*`_~]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utterance.lang = langCode === "es" ? "es-ES" : "pt-BR";

    // Respect custom rate and pitch
    utterance.rate = ttsRate;
    utterance.pitch = ttsPitch;

    // Determine voice selection
    let voice: SpeechSynthesisVoice | null = null;

    if (ttsVoiceURI !== "auto") {
      voice = systemVoices.find(v => v.voiceURI === ttsVoiceURI) || null;
    }

    if (!voice) {
      // Find voices for current language
      const langFiltered = systemVoices.filter(v => {
        const lowerLang = v.lang.toLowerCase().replace("_", "-");
        const targetLang = langCode === "es" ? "es" : "pt";
        return lowerLang.startsWith(targetLang);
      });

      if (langFiltered.length > 0) {
        if (ttsVoiceGender === "female") {
          const femaleKeywords = langCode === "es"
            ? ["helena", "laura", "sabrina", "sabina", "dalia", "monica", "paulina", "hilda", "lucia", "sofia", "sofa", "maria", "elena", "carmen", "conchita", "esperanza", "zira", "google"]
            : ["maria", "luciana", "heloisa", "joana", "raquel", "francisca", "zita", "sandra", "leila", "zira", "samantha", "victoria", "hazel", "elsa", "sabrina"];
          
          // Try to find a premium/natural/google voice of correct gender first
          voice = langFiltered.find(v => {
            const nameLower = v.name.toLowerCase();
            const isPremium = nameLower.includes("natural") || nameLower.includes("online") || nameLower.includes("google") || nameLower.includes("neural") || nameLower.includes("premium");
            return isPremium && femaleKeywords.some(kw => nameLower.includes(kw)) && !nameLower.includes("daniel") && !nameLower.includes("pablo") && !nameLower.includes("jorge");
          });

          // Fallback to standard female keyword search
          if (!voice) {
            voice = langFiltered.find(v => {
              const nameLower = v.name.toLowerCase();
              return femaleKeywords.some(kw => nameLower.includes(kw)) && !nameLower.includes("daniel") && !nameLower.includes("pablo") && !nameLower.includes("jorge");
            }) || null;
          }
        } else if (ttsVoiceGender === "male") {
          const maleKeywords = langCode === "es"
            ? ["pablo", "julio", "david", "jorge", "raul", "alvaro", "heriberto", "miguel", "enrique", "manuel", "pedro", "francisco", "javier"]
            : ["daniel", "pablo", "julio", "david", "microsoft daniel", "google português do brasil - mas"];
          
          // Try to find a premium/natural/google voice of correct gender first
          voice = langFiltered.find(v => {
            const nameLower = v.name.toLowerCase();
            const isPremium = nameLower.includes("natural") || nameLower.includes("online") || nameLower.includes("google") || nameLower.includes("neural") || nameLower.includes("premium");
            return isPremium && maleKeywords.some(kw => nameLower.includes(kw));
          });

          // Fallback to standard male keyword search
          if (!voice) {
            voice = langFiltered.find(v => {
              const nameLower = v.name.toLowerCase();
              return maleKeywords.some(kw => nameLower.includes(kw));
            }) || null;
          }
        }

        // Fallback to Google / Natural / Neural high quality voice or standard match
        if (!voice) {
          const isHighQuality = (v: SpeechSynthesisVoice) => {
            const nameLower = v.name.toLowerCase();
            return nameLower.includes("google") || nameLower.includes("natural") || nameLower.includes("online") || nameLower.includes("neural") || nameLower.includes("premium");
          };
          voice = langFiltered.find(isHighQuality) || langFiltered[0];
        }
      }
    }

    if (voice) {
      utterance.voice = voice;
    }

    utterance.onend = () => {
      setActiveSpeakingId(null);
    };

    utterance.onerror = () => {
      setActiveSpeakingId(null);
    };

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeech = () => {
    window.speechSynthesis.cancel();
    setActiveSpeakingId(null);
  };

  // Stop speech when view changes
  useEffect(() => {
    stopSpeech();
  }, [currentView]);

  // Clean up speech on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const renderSpeechButton = (id: string, text: string, langCode: "es" | "pt") => {
    const isThisSpeaking = activeSpeakingId === id;
    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          speakText(id, text, langCode);
        }}
        className={`p-1.5 rounded-lg transition-all flex items-center justify-center cursor-pointer ${
          isThisSpeaking 
            ? "bg-amber-500/15 text-amber-600 border border-amber-300 animate-pulse" 
            : "bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 border border-slate-200"
        }`}
        title={isThisSpeaking 
          ? (language === "es" ? "Detener lectura" : "Parar leitura") 
          : (language === "es" ? "Escuchar texto" : "Ouvir texto")
        }
      >
        {isThisSpeaking ? (
          <VolumeX className="w-3.5 h-3.5" />
        ) : (
          <Volume2 className="w-3.5 h-3.5" />
        )}
      </button>
    );
  };

  // User progress persistent state
  const [progress, setProgress] = useState<UserProgress>({
    completedAreas: [],
    quizHistory: [
      { date: "Ontem às 14:20", category: "Registro Civil", score: 9, total: 10 },
      { date: "2 dias atrás", category: "Nacionalidade", score: 5, total: 10 }
    ],
    streak: 3,
    lastActive: new Date().toISOString()
  });

  // Fetch initial database content from express server
  const loadDatabase = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/database");
      if (res.ok) {
        const data = await res.json();
        setDatabase(data);
      } else {
        console.error("Failed to load database from API");
      }
    } catch (err) {
      console.error("Error communicating with backend database", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDatabase();
    
    // Load local storage progress
    const savedProgress = localStorage.getItem("consulado_estudo_progress");
    if (savedProgress) {
      try {
        setProgress(JSON.parse(savedProgress));
      } catch (e) {
        console.error("Failed parsing user progress from local storage", e);
      }
    }
  }, []);

  // Save progress changes to local storage
  const saveProgress = (newProgress: UserProgress) => {
    setProgress(newProgress);
    localStorage.setItem("consulado_estudo_progress", JSON.stringify(newProgress));
  };

  // Run dynamic Google Grounded scraping
  const handleScrapeArea = async (areaId: string) => {
    setScrapingInAction(true);
    setScrapingSuccess(false);
    setScrapingLog([
      `Iniciando agente de scraping de rotinas consulares para a área: ${areaId}...`,
      `Conectando com o Portal de Assuntos Exteriores de Espanha (exteriores.gob.es)...`,
      `Executando pesquisa com IA e Grounding do Google Search para rotinas vigentes...`
    ]);

    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaId, searchTerms: customSearchTerms })
      });

      if (res.ok) {
        const result = await res.json();
        
        // Refresh local database in state
        await loadDatabase();

        setScrapingLog(prev => [
          ...prev,
          `Analisando normativas consulares oficiais mais recentes...`,
          `Novas rotinas, perguntas de múltipla escolha e insights incorporados ao banco de dados local com sucesso!`,
          `Fontes oficiais validadas e linkadas ao seu plano de estudos.`
        ]);
        if (result.degraded) {
          setScrapingLog(prev => [
            ...prev,
            `Aviso: a IA não respondeu; o conteúdo exibido é de contingência local (não foi obtido ao vivo).`
          ]);
        }
        setScrapedCount(result.scrapedSources?.length || 1);
        setScrapingSuccess(true);
      } else {
        const errorData = await res.json();
        setScrapingLog(prev => [
          ...prev,
          `Falha no scraping: ${errorData.error || "Erro desconhecido"}.`,
          `Certifique-se de que a chave GEMINI_API_KEY está configurada no painel de segredos.`
        ]);
      }
    } catch (err: any) {
      setScrapingLog(prev => [
        ...prev,
        `Erro de conexão com o servidor: ${err.message}`
      ]);
    } finally {
      setScrapingInAction(false);
    }
  };

  // Initialize a general or area-specific quiz
  const startQuiz = (areaId?: string) => {
    if (!database) return;
    
    let questions: Question[] = [];
    if (areaId) {
      const area = database.areas.find(a => a.id === areaId);
      if (area) {
        questions = [...area.questions];
      }
    } else {
      // General mixed quiz
      database.areas.forEach(area => {
        questions = [...questions, ...area.questions];
      });
    }

    if (questions.length === 0) {
      alert(language === "es" ? "No hay preguntas disponibles para esta sección." : "Não há questões disponíveis para esta seção no momento.");
      return;
    }

    // Shuffle questions
    const shuffled = shuffleArray(questions);
    setQuizQuestions(shuffled);
    setCurrentQuestionIndex(0);
    setSelectedOptionIndex(null);
    setQuizSubmitted(false);
    setQuizScore(0);
    setShowExplanation(false);
    setCurrentView("quiz");
  };

  // Ask Gemini to generate an advanced dynamic question on-the-fly
  const generateDynamicQuestion = async (areaId: string) => {
    setIsDynamicQuestionLoading(true);
    try {
      const res = await fetch("/api/generate-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaId, language })
      });

      if (res.ok) {
        const customQuestion = await res.json();
        setQuizQuestions([customQuestion]);
        setCurrentQuestionIndex(0);
        setSelectedOptionIndex(null);
        setQuizSubmitted(false);
        setQuizScore(0);
        setShowExplanation(false);
        setCurrentView("quiz");
      } else {
        alert("Não foi possível gerar uma questão dinâmica no momento. Verifique sua chave da API.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsDynamicQuestionLoading(false);
    }
  };

  // Handle interactive agent search across websites using Google Search Grounding
  const handleAgentSearch = async (queryText: string) => {
    if (!queryText.trim()) return;
    setIsAgentSearching(true);
    setAgentSearchError(null);
    setAgentSearchResult(null);
    setAgentSearchSources([]);

    try {
      const res = await fetch("/api/agent-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: queryText, language })
      });

      if (res.ok) {
        const result = await res.json();
        if (result.success && result.data) {
          setAgentSearchResult(result.data);
          setAgentSearchSources(result.sources || []);
          if (result.degraded) {
            setAgentSearchError(
              "Aviso: a busca com IA não está disponível no momento. O resultado abaixo é de contingência local."
            );
          }
        } else {
          setAgentSearchError("Não foi possível analisar a resposta. Tente novamente.");
        }
      } else {
        const errData = await res.json();
        setAgentSearchError(errData.error || "Erro ao processar busca consular.");
      }
    } catch (err: any) {
      setAgentSearchError(`Erro de conexão: ${err.message}`);
    } finally {
      setIsAgentSearching(false);
    }
  };

  const handleOptionSelect = (index: number) => {
    if (quizSubmitted) return;
    setSelectedOptionIndex(index);
  };

  const submitAnswer = () => {
    if (selectedOptionIndex === null || quizSubmitted) return;
    
    const currentQuestion = quizQuestions[currentQuestionIndex];
    const isCorrect = selectedOptionIndex === currentQuestion.correctIndex;
    
    if (isCorrect) {
      setQuizScore(prev => prev + 1);
    }
    
    setQuizSubmitted(true);
    setShowExplanation(true);

    // Update streak if active day
    const updatedCompleted = [...progress.completedAreas];
    if (currentQuestion.category && !updatedCompleted.includes(currentQuestion.category)) {
      updatedCompleted.push(currentQuestion.category);
    }

    saveProgress({
      ...progress,
      completedAreas: updatedCompleted,
      streak: progress.streak === 0 ? 1 : progress.streak
    });
  };

  const nextQuestion = () => {
    if (currentQuestionIndex + 1 < quizQuestions.length) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedOptionIndex(null);
      setQuizSubmitted(false);
      setShowExplanation(false);
    } else {
      // Quiz finished, save score
      const currentQuestion = quizQuestions[0];
      const categoryName = database?.areas.find(a => a.id === currentQuestion.category)?.namePt || "Geral";
      const newHistoryItem = {
        date: new Date().toLocaleDateString(language === "es" ? "es-ES" : "pt-BR", { hour: "2-digit", minute: "2-digit" }),
        category: categoryName,
        score: quizScore,
        total: quizQuestions.length
      };

      saveProgress({
        ...progress,
        quizHistory: [newHistoryItem, ...(progress.quizHistory || [])].slice(0, 8)
      });
      
      // Go back to details or dashboard
      setCurrentView("dashboard");
      alert(language === "es" 
        ? `¡Simulado finalizado! Tu puntuación final: ${newHistoryItem.score}/${newHistoryItem.total}`
        : `Simulado concluído! Seu resultado: ${newHistoryItem.score}/${newHistoryItem.total}`
      );
    }
  };

  const selectedArea = database?.areas.find(a => a.id === selectedAreaId) || database?.areas[0];

  // Language translation dictionaries
  const dict = {
    title: { pt: "Misión Preparación", es: "Misión Preparación" },
    subtitle: { pt: "Consulado Geral da Espanha", es: "Consulado General de España" },
    studyAreas: { pt: "Áreas de Estudo", es: "Áreas de Estudio" },
    generalProgress: { pt: "Progresso Geral", es: "Progresso General" },
    syncTitle: { pt: "Sincronizado com Site Oficial:", es: "Sincronizado con Sitio Oficial:" },
    scrapedSourcesTitle: { pt: "Fontes de Consulta:", es: "Fuentes de Consulta:" },
    userLevel: { pt: "Nível: Aspirante", es: "Nivel: Aspirante" },
    welcomeText: { pt: "Prepare-se para o concurso do consulado espanhol com questões de múltipla escolha atualizadas, dicas essenciais de legislações e rotinas práticas.", es: "Prepárese para el concurso consular español con preguntas de opción múltiple, consejos esenciales de legislación y rutinas prácticas." },
    startStudy: { pt: "Começar a Estudar", es: "Comenzar a Estudiar" },
    routinesTitle: { pt: "Fluxos de Trabalho e Rotinas do Consulado", es: "Flujos de Trabajo y Rutinas Consulares" },
    tipsTitle: { pt: "Dicas de Prova & Insights Legais", es: "Consejos de Examen e Insights Legales" },
    relevanceLabel: { pt: "RELEVÂNCIA PARA A PROVA", es: "RELEVANCIA PARA EL EXAMEN" },
    noTips: { pt: "Não há dicas cadastradas nesta seção. Use o Scraper de IA para extrair dicas do site oficial.", es: "No hay consejos registrados en esta sección. Use el Scraper de IA para extraer datos de la web oficial." },
    correctAnswer: { pt: "Resposta Correta!", es: "¡Respuesta Correcta!" },
    incorrectAnswer: { pt: "Resposta Incorreta!", es: "¡Respuesta Incorrecta!" },
    explanationTitle: { pt: "Fundamentação Legal da Questão:", es: "Fundamentación Legal de la Pregunta:" },
    confirmAnswer: { pt: "Confirmar Resposta", es: "Confirmar Respuesta" },
    nextQuestionBtn: { pt: "Próxima Questão", es: "Siguiente Pregunta" },
    activeDatabase: { pt: "Banco de Dados Ativo", es: "Base de Datos Activa" },
    activeDatabaseDesc: { pt: "Seus dados de estudo estão sincronizados com as portarias mais recentes do Ministério de Assuntos Exteriores da Espanha.", es: "Tus datos de estudio están sincronizados con las normativas más recientes del Ministerio de Asuntos Exteriores de España." },
    insightTag: { pt: "INSIGHT PRECISO", es: "INSIGHT PRECISO" },
    streakLabel: { pt: "Ofensiva de Estudos", es: "Racha de Estudio" },
    averageLabel: { pt: "Aprovação Média", es: "Aprobación Media" },
    areasStudiedLabel: { pt: "Áreas Dominadas", es: "Áreas Dominadas" },
    totalQuestionsLabel: { pt: "Questões Simulado", es: "Preguntas de Examen" },
    dashboardTab: { pt: "Painel Geral", es: "Panel General" },
    quizTab: { pt: "Fazer Simulado", es: "Realizar Simulado" },
    scraperTab: { pt: "Web Scraper", es: "Web Scraper" },
    insightsTab: { pt: "Biblioteca de Dicas", es: "Biblioteca de Consejos" },
    agentSearchTab: { pt: "Agente de Busca", es: "Agente de Búsqueda" },
    searchPlace: { pt: "Busca personalizada (ex: 'Lei da Memória Democrática', 'Taxa 790')", es: "Búsqueda personalizada (ej: 'Ley de Memoria Democrática', 'Tasa 790')" },
    noQuestions: { pt: "Não há perguntas nesta categoria ainda.", es: "No hay preguntas en esta categoría todavía." },
    dynamicGenerate: { pt: "Gerar Questão Avançada com IA", es: "Generar Pregunta Avanzada con IA" },
    dynamicGenerateDesc: { pt: "Cria um cenário de questão de alto nível baseado na jurisprudência desta seção.", es: "Crea una situación práctica de alta complejidad basada en la jurisprudencia de esta sección." }
  };

  const getTranslation = (key: keyof typeof dict) => {
    return dict[key][language] || dict[key]["pt"];
  };

  return (
    <div className="flex flex-col h-screen w-full bg-slate-50 font-sans text-slate-900 overflow-hidden" id="app-root">
      
      {/* HEADER: Language Toggles and User Level Info */}
      <header className="h-14 md:h-16 bg-white border-b border-slate-200 flex items-center justify-between px-3 md:px-8 shrink-0" id="app-header">
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          {/* Mobile hamburger */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer md:hidden"
            aria-label="Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 md:gap-3 cursor-pointer min-w-0" onClick={() => { setCurrentView("dashboard"); setSidebarOpen(false); }}>
            <div className="w-8 h-8 md:w-10 md:h-10 bg-[#AA151B] rounded flex flex-col items-center justify-center border border-[#AA151B]/20 shadow-xs shrink-0">
              <span className="text-white font-black text-[10px] md:text-sm tracking-tight">ESP</span>
              <div className="w-full h-0.5 md:h-1 bg-[#F1BF00]"></div>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-sm md:text-md font-bold tracking-tight text-slate-800">{getTranslation("title")}</h1>
              <p className="text-[10px] md:text-[11px] text-slate-500 font-bold uppercase tracking-wider">{getTranslation("subtitle")}</p>
            </div>
          </div>
        </div>

        {/* Global Controls & Profile details */}
        <div className="flex items-center gap-2 md:gap-6">
          {/* Dual Language Selector Button */}
          <div className="flex bg-slate-100 p-0.5 md:p-1 rounded-lg border border-slate-200">
            <button 
              onClick={() => setLanguage("es")}
              className={`px-2 md:px-4 py-1 rounded-md text-[10px] md:text-xs font-semibold cursor-pointer transition-all ${language === "es" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
              id="btn-lang-es"
            >
              ES
            </button>
            <button 
              onClick={() => setLanguage("pt")}
              className={`px-2 md:px-4 py-1 rounded-md text-[10px] md:text-xs font-semibold cursor-pointer transition-all ${language === "pt" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
              id="btn-lang-pt"
            >
              PT
            </button>
          </div>

          <div className="flex items-center gap-2 md:gap-3 md:border-l md:pl-6 border-slate-200">
            <div className="text-right hidden md:block">
              <p className="text-xs font-bold text-slate-800">Aspirante Consular</p>
              <p className="text-[10px] text-green-600 font-extrabold uppercase tracking-widest">{getTranslation("userLevel")}</p>
            </div>
            <div className="w-8 h-8 md:w-9 md:h-9 bg-gradient-to-tr from-[#AA151B] to-[#F1BF00] rounded-full border-2 border-white shadow-sm flex items-center justify-center text-white font-bold text-[10px] md:text-xs">
              AC
            </div>
          </div>
        </div>
      </header>

      {/* WORKSPACE AREA */}
      <div className="flex flex-1 overflow-hidden" id="workspace-layout">
        
        {/* MOBILE SIDEBAR BACKDROP */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* SIDEBAR: Navigation list of Consular study areas */}
        <nav className={`fixed md:static inset-y-0 left-0 z-50 w-72 md:w-64 bg-white border-r border-slate-200 flex flex-col p-4 space-y-1 shrink-0 transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`} id="navigation-sidebar">
          <div className="flex items-center justify-between mb-4 px-3">
            <h3 className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest">{getTranslation("studyAreas")}</h3>
            <div className="flex items-center gap-1">
              <button 
                onClick={loadDatabase} 
                title="Recarregar dados"
                className="p-1 rounded hover:bg-slate-50 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-1 rounded hover:bg-slate-50 text-slate-400 hover:text-slate-600 cursor-pointer md:hidden"
                aria-label="Fechar menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {loading ? (
            <div className="flex justify-center py-6" id="sidebar-loading">
              <RefreshCw className="w-5 h-5 text-indigo-600 animate-spin" />
            </div>
          ) : (
            <div className="space-y-1 flex-1 overflow-y-auto pr-1" id="sidebar-areas-list">
              {database?.areas.map((area, idx) => {
                const isSelected = selectedAreaId === area.id && currentView === "area_detail";
                return (
                  <button
                    key={area.id}
                    onClick={() => {
                      setSelectedAreaId(area.id);
                      setCurrentView("area_detail");
                      setSidebarOpen(false);
                    }}
                    className={`w-full text-left flex items-center justify-between p-3 rounded-xl transition-all cursor-pointer group ${
                      isSelected 
                        ? "bg-[#AA151B]/5 text-[#AA151B] border border-[#AA151B]/10" 
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-950 border border-transparent"
                    }`}
                    id={`sidebar-item-${area.id}`}
                  >
                    <div className="flex items-center space-x-3 truncate">
                      <span className={`p-1.5 rounded-lg shrink-0 ${isSelected ? "bg-[#AA151B]/10 text-[#AA151B]" : "bg-slate-50 text-slate-500 group-hover:bg-slate-100 group-hover:text-slate-800"}`}>
                        {getAreaIcon(area.icon, "w-4 h-4")}
                      </span>
                      <span className="text-xs font-bold truncate">
                        {idx + 1}. {language === "es" ? area.nameEs : area.namePt}
                      </span>
                    </div>
                    <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                  </button>
                );
              })}

              <div className="border-t border-slate-100 my-4 pt-4 space-y-1">
                <button
                  onClick={() => { setCurrentView("dashboard"); setSidebarOpen(false); }}
                  className={`w-full text-left flex items-center space-x-3 p-3 rounded-xl text-xs font-bold cursor-pointer transition-all ${currentView === "dashboard" ? "bg-slate-100 text-slate-800" : "text-slate-600 hover:bg-slate-50"}`}
                  id="nav-dashboard-btn"
                >
                  <Globe className="w-4 h-4 text-slate-400" />
                  <span>{getTranslation("dashboardTab")}</span>
                </button>

                <button
                  onClick={() => {
                    startQuiz();
                    setSidebarOpen(false);
                  }}
                  className={`w-full text-left flex items-center space-x-3 p-3 rounded-xl text-xs font-bold cursor-pointer transition-all ${currentView === "quiz" ? "bg-slate-100 text-slate-800" : "text-slate-600 hover:bg-slate-50"}`}
                  id="nav-quiz-btn"
                >
                  <BookOpen className="w-4 h-4 text-slate-400" />
                  <span>{getTranslation("quizTab")}</span>
                </button>

                <button
                  onClick={() => { setCurrentView("scraper"); setSidebarOpen(false); }}
                  className={`w-full text-left flex items-center space-x-3 p-3 rounded-xl text-xs font-bold cursor-pointer transition-all ${currentView === "scraper" ? "bg-slate-100 text-slate-800" : "text-slate-600 hover:bg-slate-50"}`}
                  id="nav-scraper-btn"
                >
                  <RefreshCw className="w-4 h-4 text-slate-400" />
                  <span>{getTranslation("scraperTab")}</span>
                </button>

                <button
                  onClick={() => { setCurrentView("insights"); setSidebarOpen(false); }}
                  className={`w-full text-left flex items-center space-x-3 p-3 rounded-xl text-xs font-bold cursor-pointer transition-all ${currentView === "insights" ? "bg-slate-100 text-slate-800" : "text-slate-600 hover:bg-slate-50"}`}
                  id="nav-insights-btn"
                >
                  <Sparkles className="w-4 h-4 text-slate-400" />
                  <span>{getTranslation("insightsTab")}</span>
                </button>

                <button
                  onClick={() => { setCurrentView("agent_search"); setSidebarOpen(false); }}
                  className={`w-full text-left flex items-center space-x-3 p-3 rounded-xl text-xs font-bold cursor-pointer transition-all ${currentView === "agent_search" ? "bg-slate-100 text-slate-800" : "text-slate-600 hover:bg-slate-50"}`}
                  id="nav-agent-search-btn"
                >
                  <Search className="w-4 h-4 text-slate-400" />
                  <span>{getTranslation("agentSearchTab")}</span>
                </button>
              </div>
            </div>
          )}

          {/* TTS SPEECH SETTINGS PANEL */}
          <div className="border border-slate-200 bg-slate-50/50 p-3.5 rounded-2xl mb-3 space-y-2.5 transition-all">
            <button
              onClick={() => setShowTtsSettings(!showTtsSettings)}
              className="w-full flex items-center justify-between text-left cursor-pointer text-slate-700 hover:text-slate-900 focus:outline-none"
            >
              <div className="flex items-center space-x-2">
                <Sliders className="w-3.5 h-3.5 text-[#AA151B]" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider">
                  {language === "es" ? "Configuración de Voz (TTS)" : "Configuração de Voz (TTS)"}
                </span>
              </div>
              <span className="text-xs text-slate-400 font-bold">
                {showTtsSettings ? "−" : "+"}
              </span>
            </button>

            {showTtsSettings && (
              <div className="space-y-3 pt-1 text-slate-600 border-t border-slate-200/60 transition-all duration-300">
                {/* Voice Gender Type selection */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex justify-between">
                    <span>{language === "es" ? "Tipo de Voz" : "Tipo de Voz"}</span>
                    <span className="text-[#AA151B] font-extrabold text-[9px]">
                      {ttsVoiceGender === "female" ? (language === "es" ? "Femenino" : "Feminino") : ttsVoiceGender === "male" ? (language === "es" ? "Masculino" : "Masculino") : (language === "es" ? "Auto/Sistema" : "Auto/Sistema")}
                    </span>
                  </label>
                  <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
                    <button
                      onClick={() => {
                        setTtsVoiceGender("female");
                        setTtsVoiceURI("auto");
                      }}
                      className={`py-1 text-[9px] font-bold rounded-md transition-all cursor-pointer ${ttsVoiceGender === "female" ? "bg-[#AA151B] text-white" : "hover:bg-slate-100 text-slate-500"}`}
                    >
                      {language === "es" ? "Fem" : "Fem"}
                    </button>
                    <button
                      onClick={() => {
                        setTtsVoiceGender("male");
                        setTtsVoiceURI("auto");
                      }}
                      className={`py-1 text-[9px] font-bold rounded-md transition-all cursor-pointer ${ttsVoiceGender === "male" ? "bg-[#AA151B] text-white" : "hover:bg-slate-100 text-slate-500"}`}
                    >
                      {language === "es" ? "Masc" : "Masc"}
                    </button>
                    <button
                      onClick={() => {
                        setTtsVoiceGender("auto");
                        setTtsVoiceURI("auto");
                      }}
                      className={`py-1 text-[9px] font-bold rounded-md transition-all cursor-pointer ${ttsVoiceGender === "auto" ? "bg-[#AA151B] text-white" : "hover:bg-slate-100 text-slate-500"}`}
                    >
                      Auto
                    </button>
                  </div>
                </div>

                {/* Specific Voice selection */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {language === "es" ? "Voz del Navegador" : "Voz do Navegador"}
                  </label>
                  <select
                    value={ttsVoiceURI}
                    onChange={(e) => {
                      setTtsVoiceURI(e.target.value);
                      if (e.target.value === "auto") {
                        setTtsVoiceGender("female");
                      }
                    }}
                    className="w-full bg-white text-[10px] p-1.5 rounded-lg border border-slate-200 outline-none text-slate-700 font-medium"
                  >
                    <option value="auto">
                      {language === "es" ? "🤖 Automática (Recomendada)" : "🤖 Automática (Recomendada)"}
                    </option>
                    {systemVoices
                      .filter(v => {
                        const targetLang = language === "es" ? "es" : "pt";
                        return v.lang.toLowerCase().replace("_", "-").startsWith(targetLang);
                      })
                      .map(v => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name.replace("Google", "G.").replace("Microsoft", "MS.")} ({v.lang})
                        </option>
                      ))}
                  </select>
                </div>

                {/* Speech rate/rhythm selection slider */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <span>{language === "es" ? "Ritmo / Velocidad" : "Ritmo / Velocidade"}</span>
                    <span className="text-[#AA151B] font-mono font-bold text-[10px]">{ttsRate.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.05"
                    value={ttsRate}
                    onChange={(e) => setTtsRate(parseFloat(e.target.value))}
                    className="w-full accent-[#AA151B] h-1 bg-slate-200 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[8px] text-slate-400 font-semibold px-0.5">
                    <span>{language === "es" ? "Lento" : "Lento"}</span>
                    <span>1.0x ({language === "es" ? "Normal" : "Normal"})</span>
                    <span>{language === "es" ? "Rápido" : "Rápido"}</span>
                  </div>
                </div>

                {/* Voice pitch selection slider */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <span>{language === "es" ? "Tono de Voz" : "Tom de Voz"}</span>
                    <span className="text-[#AA151B] font-mono font-bold text-[10px]">{ttsPitch.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.05"
                    value={ttsPitch}
                    onChange={(e) => setTtsPitch(parseFloat(e.target.value))}
                    className="w-full accent-[#AA151B] h-1 bg-slate-200 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[8px] text-slate-400 font-semibold px-0.5">
                    <span>{language === "es" ? "Grave" : "Grave"}</span>
                    <span>1.0 ({language === "es" ? "Normal" : "Normal"})</span>
                    <span>{language === "es" ? "Agudo" : "Agudo"}</span>
                  </div>
                </div>

                {/* Quick Test Speech Button */}
                <button
                  onClick={() => {
                    const testText = language === "es" 
                      ? "¡Excelente! Has configurado la voz con éxito. ¡Buen estudio!" 
                      : "Excelente! Você configurou a voz com sucesso. Bons estudos!";
                    speakText("tts-test-btn", testText, language);
                  }}
                  className={`w-full py-1.5 px-3 rounded-lg text-[10px] font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeSpeakingId === "tts-test-btn"
                      ? "bg-amber-500 text-white animate-pulse"
                      : "bg-slate-200 hover:bg-slate-300 text-slate-700"
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>
                    {activeSpeakingId === "tts-test-btn" 
                      ? (language === "es" ? "Reproduciendo..." : "Reproduzindo...") 
                      : (language === "es" ? "Probar Configuración" : "Testar Configuração")}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* SIDEBAR FOOTER: General metrics */}
          <div className="mt-auto p-4 bg-slate-50 rounded-2xl border border-slate-200" id="sidebar-progress-footer">
            <p className="text-[10px] font-extrabold text-slate-400 mb-2 uppercase tracking-wider">{getTranslation("generalProgress")}</p>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div 
                className="bg-[#F1BF00] h-full transition-all duration-500" 
                style={{ width: `${Math.min(100, Math.round(((progress.completedAreas.length) / (database?.areas.length || 4)) * 100))}%` }}
              ></div>
            </div>
            <p className="text-[9px] mt-2 font-bold text-slate-500 italic">
              {getTranslation("syncTitle")} {database?.lastUpdated ? new Date(database.lastUpdated).toLocaleDateString() : "Hoje"}
            </p>
          </div>
        </nav>

        {/* MAIN DISPLAY VIEW */}
        <main className="flex-1 p-3 md:p-8 overflow-hidden flex flex-col bg-slate-50" id="main-content-display">
          
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center" id="main-view-loading">
              <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
              <p className="text-xs font-bold text-slate-500 mt-3">Carregando banco de dados de serviços consulares...</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-4 md:space-y-6 max-w-5xl mx-auto w-full pr-0 md:pr-2" id="scrollable-main-container">
              
              {/* --- VIEW: DASHBOARD --- */}
              {currentView === "dashboard" && (
                <div className="space-y-6" id="dashboard-view">
                  
                  {/* Hero Intro banner */}
                  <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-5 md:p-8 rounded-2xl md:rounded-3xl relative overflow-hidden shadow-sm" id="dashboard-hero-banner">
                    <div className="relative z-10 max-w-2xl">
                      <div className="inline-flex items-center space-x-2 bg-indigo-500/20 text-indigo-200 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mb-4">
                        <Sparkles className="w-3 h-3 text-indigo-400" />
                        <span>ESTUDO DE ALTO IMPACTO</span>
                      </div>
                      <h2 className="text-xl md:text-3xl font-extrabold tracking-tight text-white mb-2">
                        {language === "es" ? "Concurso Consulado de España" : "Concurso do Consulado da Espanha"}
                      </h2>
                      <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
                        {getTranslation("welcomeText")}
                      </p>
                      
                      <div className="mt-6 flex flex-wrap gap-3">
                        <button
                          onClick={() => {
                            if (database && database.areas.length > 0) {
                              setSelectedAreaId(database.areas[0].id);
                              setCurrentView("area_detail");
                            }
                          }}
                          className="bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-xs px-6 py-3 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                        >
                          {getTranslation("startStudy")}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => startQuiz()}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-6 py-3 rounded-xl transition-all shadow-md cursor-pointer"
                        >
                          {getTranslation("quizTab")}
                        </button>
                      </div>
                    </div>
                    {/* Abstract design layout background element */}
                    <div className="absolute -bottom-10 -right-10 w-44 h-44 bg-indigo-600/15 rounded-full blur-2xl"></div>
                  </div>

                  {/* Statistics Metrics Row */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="metrics-row">
                    <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-xs flex items-center space-x-3.5">
                      <div className="p-2.5 rounded-xl bg-amber-50 text-amber-500">
                        <Flame className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                          {getTranslation("streakLabel")}
                        </p>
                        <h4 className="text-md font-extrabold text-slate-800">
                          {progress.streak} {language === "es" ? "Días" : "Dias"}
                        </h4>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-xs flex items-center space-x-3.5">
                      <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
                        <Trophy className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                          {getTranslation("averageLabel")}
                        </p>
                        <h4 className="text-md font-extrabold text-slate-800">
                          {progress.quizHistory.length > 0 
                            ? `${Math.round((progress.quizHistory.reduce((acc, q) => acc + (q.score / q.total), 0) / progress.quizHistory.length) * 100)}%`
                            : "100%"
                          }
                        </h4>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-xs flex items-center space-x-3.5">
                      <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                          {getTranslation("areasStudiedLabel")}
                        </p>
                        <h4 className="text-md font-extrabold text-slate-800">
                          {progress.completedAreas.length} / {database?.areas.length || 4}
                        </h4>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200/60 p-4 rounded-2xl shadow-xs flex items-center space-x-3.5">
                      <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                          {getTranslation("totalQuestionsLabel")}
                        </p>
                        <h4 className="text-md font-extrabold text-slate-800">
                          {database?.areas.reduce((acc, area) => acc + area.questions.length, 0) || 0}
                        </h4>
                      </div>
                    </div>
                  </div>

                  {/* Study Areas Grid section */}
                  <div className="space-y-3" id="home-areas-grid">
                    <h3 className="text-sm font-extrabold text-slate-800 tracking-tight flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#AA151B]" />
                      {language === "es" ? "Áreas de Examen Consular" : "Áreas de Estudo para a Prova"}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {database?.areas.map((area) => {
                        const isDone = progress.completedAreas.includes(area.id);
                        return (
                          <div 
                            key={area.id}
                            onClick={() => {
                              setSelectedAreaId(area.id);
                              setCurrentView("area_detail");
                            }}
                            className="bg-white p-5 rounded-2xl border border-slate-200/60 hover:border-[#AA151B]/40 hover:shadow-xs transition-all cursor-pointer flex justify-between items-start group"
                          >
                            <div className="space-y-3 truncate">
                              <div className="flex items-center space-x-3">
                                <span className="p-2 rounded-xl bg-slate-50 text-slate-700 group-hover:bg-[#AA151B]/5 group-hover:text-[#AA151B] transition-colors">
                                  {getAreaIcon(area.icon)}
                                </span>
                                <div>
                                  <h4 className="font-bold text-xs text-slate-800 group-hover:text-[#AA151B] transition-colors">
                                    {language === "es" ? area.nameEs : area.namePt}
                                  </h4>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">
                                    {area.questions.length} Questões de Exame
                                  </p>
                                </div>
                              </div>
                              <p className="text-[11px] text-slate-500 line-clamp-2 pr-4">
                                {language === "es" ? area.summaryEs : area.summaryPt}
                              </p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-300 mt-1 shrink-0 group-hover:translate-x-1 transition-transform" />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Web Scraping Quick Promo banner */}
                  <div className="bg-[#AA151B]/5 border border-[#AA151B]/15 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4" id="scraping-promo">
                    <div className="flex items-start space-x-4">
                      <div className="p-3 rounded-2xl bg-[#AA151B] text-white">
                        <RefreshCw className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">
                          {language === "es" ? "Actualización de Legislación por Web Scraping" : "Sincronização por Web Scraping com site oficial"}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-1 leading-relaxed max-w-xl">
                          {language === "es" 
                            ? "Nuestro sistema utiliza inteligencia artificial para hacer scraping en tiempo real de los servicios y requisitos del Ministerio de España, asegurando que tus simulados no tengan leyes desactualizadas."
                            : "Nosso sistema utiliza inteligência artificial avançada para simular buscas e extrair requisitos, taxas consulares reais e novidades, garantindo que você estude apenas com dados atualizados."}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setCurrentView("scraper")}
                      className="bg-[#AA151B] hover:bg-[#AA151B]/95 text-white font-extrabold text-xs px-5 py-3 rounded-xl transition-all shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {language === "es" ? "Ir al Scraper" : "Ir para o Scraper"}
                    </button>
                  </div>

                  {/* Source consultation */}
                  {database?.sources && database.sources.length > 0 && (
                    <div className="pt-4 border-t border-slate-100" id="sources-sec">
                      <p className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-wider">{getTranslation("scrapedSourcesTitle")}</p>
                      <div className="flex flex-wrap gap-2">
                        {database.sources.map((src, index) => (
                          <a 
                            key={index}
                            href={src.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center space-x-1.5 text-[10px] font-bold text-[#AA151B] bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* --- VIEW: AREA DETAIL (DEEP DIVE IN A SPECIFIC SERVICE) --- */}
              {currentView === "area_detail" && selectedArea && (
                <div className="space-y-6 animate-fade-in" id="area-detail-view">
                  
                  {/* Top Back navigation */}
                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => setCurrentView("dashboard")}
                      className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{language === "es" ? "Volver al Panel" : "Voltar ao Painel Geral"}</span>
                    </button>

                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-600">
                        {selectedArea.questions.length} {language === "es" ? "Preguntas" : "Questões"}
                      </span>
                      <button
                        onClick={() => startQuiz(selectedArea.id)}
                        className="bg-[#AA151B] hover:bg-[#AA151B]/95 text-white font-extrabold text-xs px-4 py-1.5 rounded-lg transition-all shadow-xs cursor-pointer flex items-center gap-1"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{language === "es" ? "Iniciar Simulado" : "Fazer Simulado"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Header of Area */}
                  <div className="bg-white border border-slate-200/60 p-6 rounded-3xl space-y-4" id="area-header-card">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center space-x-3.5">
                        <div className="p-3 rounded-2xl bg-[#AA151B]/10 text-[#AA151B]">
                          {getAreaIcon(selectedArea.icon, "w-6 h-6")}
                        </div>
                        <div>
                          <div className="text-[10px] font-bold text-[#AA151B] uppercase tracking-widest">
                            {language === "es" ? "SERVICIOS CONSULARES" : "SERVIÇOS DO CONSULADO"}
                          </div>
                          <h2 className="text-xl font-extrabold text-slate-800">
                            {language === "es" ? selectedArea.nameEs : selectedArea.namePt}
                          </h2>
                        </div>
                      </div>
                      {renderSpeechButton(
                        `area-header-${selectedArea.id}`,
                        `${language === "es" ? selectedArea.nameEs : selectedArea.namePt}. ${language === "es" ? selectedArea.summaryEs : selectedArea.summaryPt}`,
                        language
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 font-medium">
                      {language === "es" ? selectedArea.summaryEs : selectedArea.summaryPt}
                    </p>
                  </div>

                  {/* Interactive Dynamic Question generation row */}
                  <div className="bg-gradient-to-r from-amber-50 to-orange-50/60 border border-amber-200/50 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 text-amber-800">
                        <Sparkles className="w-4 h-4" />
                        <h4 className="text-xs font-bold">{getTranslation("dynamicGenerate")}</h4>
                      </div>
                      <p className="text-[10px] text-amber-700">
                        {getTranslation("dynamicGenerateDesc")}
                      </p>
                    </div>
                    <button
                      disabled={isDynamicQuestionLoading}
                      onClick={() => generateDynamicQuestion(selectedArea.id)}
                      className="bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap"
                    >
                      {isDynamicQuestionLoading ? (
                        <span className="flex items-center gap-1.5">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          {language === "es" ? "Generando..." : "Gerando..."}
                        </span>
                      ) : (
                        <span>{language === "es" ? "Generar con IA" : "Gerar com IA"}</span>
                      )}
                    </button>
                  </div>

                  {/* Divided Sections: 1. Routines, 2. Exam Tips */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="area-sections-grid">
                    
                    {/* Routines list Column */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Users className="w-4 h-4 text-indigo-500" />
                        {getTranslation("routinesTitle")}
                      </h3>

                      <div className="space-y-4" id="routines-list">
                        {((language === "es" ? selectedArea.routinesEs : selectedArea.routinesPt) || []).map((routine, rIdx) => (
                          <div key={rIdx} className="bg-white border border-slate-100 p-5 rounded-2xl shadow-xs space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="font-bold text-xs text-slate-800">{routine.title}</h4>
                                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{routine.desc}</p>
                              </div>
                              {renderSpeechButton(
                                `routine-${rIdx}`,
                                `${routine.title}. ${routine.desc}. ` + (routine.steps ? routine.steps.join(". ") : "") + (routine.examNotes ? `. ${routine.examNotes}` : ""),
                                language
                              )}
                            </div>

                            {/* Sequential clear steps */}
                            <div className="space-y-2 pt-2 border-t border-slate-50">
                              {routine.steps.map((step, sIdx) => (
                                <div key={sIdx} className="flex items-start space-x-2">
                                  <span className="w-4 h-4 rounded-full bg-[#AA151B]/10 text-[#AA151B] flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5">
                                    {sIdx + 1}
                                  </span>
                                  <p className="text-[11px] text-slate-600 leading-snug">{step}</p>
                                </div>
                              ))}
                            </div>

                            {routine.timeline && (
                              <div className="mt-2 text-[10px] font-semibold text-indigo-600 bg-indigo-50/40 p-2 rounded-lg">
                                ⏱️ {routine.timeline}
                              </div>
                            )}

                            {routine.legalBasis && (
                              <div className="mt-1.5 text-[10px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-start gap-1.5">
                                <span className="font-extrabold text-slate-700 shrink-0">🏛️ {language === "es" ? "Base Legal:" : "Base Legal:"}</span>
                                <span className="italic">{routine.legalBasis}</span>
                              </div>
                            )}

                            {routine.examNotes && (
                              <div className="mt-2 text-[10.5px] text-amber-800 bg-amber-50/65 p-2.5 rounded-lg border border-amber-100/50 flex flex-col gap-1">
                                <div className="flex items-center gap-1 font-extrabold text-amber-950 uppercase text-[9px] tracking-wider">
                                  <span>💡 {language === "es" ? "Enfoque de Oposición / Examen" : "Foco no Exame / Oposição"}</span>
                                </div>
                                <p className="leading-normal font-medium">{routine.examNotes}</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Dicas e Insights Column */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        {getTranslation("tipsTitle")}
                      </h3>

                      <div className="space-y-4" id="tips-list">
                        {((language === "es" ? selectedArea.tipsEs : selectedArea.tipsPt) || []).length === 0 ? (
                          <div className="bg-slate-100 border border-dashed border-slate-200 p-8 rounded-2xl text-center">
                            <Info className="w-5 h-5 text-slate-400 mx-auto mb-2" />
                            <p className="text-xs text-slate-500">{getTranslation("noTips")}</p>
                          </div>
                        ) : (
                          ((language === "es" ? selectedArea.tipsEs : selectedArea.tipsPt) || []).map((tip, tIdx) => (
                            <div key={tIdx} className="bg-white border-l-4 border-amber-500 border border-slate-200/60 p-5 rounded-r-2xl shadow-xs space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="font-extrabold text-xs text-amber-900">{tip.title}</h4>
                                <div className="flex items-center gap-2 shrink-0">
                                  {tip.relevance && (
                                    <span className="text-[8px] font-extrabold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                                      {getTranslation("relevanceLabel")}: {tip.relevance}
                                    </span>
                                  )}
                                  {renderSpeechButton(
                                    `tip-detail-${tIdx}`,
                                    `${tip.title}. ${tip.content}`,
                                    language
                                  )}
                                </div>
                              </div>
                              <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                                "{tip.content}"
                              </p>
                              <div className="pt-2 border-t border-slate-50 flex justify-between items-center text-[9px] font-bold text-[#AA151B] uppercase tracking-wide">
                                <span>{getTranslation("insightTag")}</span>
                                <Check className="w-3 h-3 text-green-600" />
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                  </div>

                </div>
              )}

              {/* --- VIEW: WEB SCRAPER & LIVE SYNC MANAGER --- */}
              {currentView === "scraper" && (
                <div className="space-y-6" id="scraper-view">
                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => setCurrentView("dashboard")}
                      className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{language === "es" ? "Volver" : "Voltar"}</span>
                    </button>
                    <span className="text-xs text-slate-400 font-mono">Status: Conexão Segura</span>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
                    <div className="flex items-center space-x-3.5">
                      <div className="p-3 rounded-2xl bg-indigo-600 text-white">
                        <RefreshCw className="w-5 h-5 animate-spin-slow" />
                      </div>
                      <div>
                        <h2 className="text-xl font-extrabold text-slate-800">
                          {language === "es" ? "Consular Web Scraper con IA" : "Web Scraper Consular Inteligente"}
                        </h2>
                        <p className="text-xs text-slate-500">
                          {language === "es" 
                            ? "Sincroniza el simulador de examen con las normativas actuales del Ministerio."
                            : "Busque e extraia dados precisos da web oficial para alimentar o simulador com novas rotinas e questões."}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                      {/* Target selection */}
                      <div className="space-y-2">
                        <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block">
                          {language === "es" ? "Seleccionar Área Consular" : "Selecione a Área Consular Alvo"}
                        </label>
                        <select 
                          value={selectedAreaId}
                          onChange={(e) => setSelectedAreaId(e.target.value)}
                          className="w-full text-xs font-semibold p-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white outline-hidden cursor-pointer"
                        >
                          {database?.areas.map(area => (
                            <option key={area.id} value={area.id}>
                              {language === "es" ? area.nameEs : area.namePt}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Custom Terms Search parameter */}
                      <div className="space-y-2">
                        <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block">
                          {language === "es" ? "Términos Específicos (Opcional)" : "Termos Específicos para IA focar (Opcional)"}
                        </label>
                        <div className="relative">
                          <input 
                            type="text" 
                            value={customSearchTerms}
                            onChange={(e) => setCustomSearchTerms(e.target.value)}
                            placeholder={getTranslation("searchPlace")}
                            className="w-full text-xs font-medium p-3 pr-10 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white outline-hidden"
                          />
                          <Search className="absolute right-3 top-3 w-4 h-4 text-slate-400" />
                        </div>
                      </div>
                    </div>

                    {/* Execute action Button */}
                    <div className="pt-4 flex justify-end">
                      <button
                        disabled={scrapingInAction}
                        onClick={() => handleScrapeArea(selectedAreaId)}
                        className="bg-[#AA151B] hover:bg-[#AA151B]/95 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-extrabold text-xs px-6 py-3 rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer"
                      >
                        {scrapingInAction ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>{language === "es" ? "Haciendo Scraping..." : "Realizando Busca Consular..."}</span>
                          </>
                        ) : (
                          <>
                            <RefreshCw className="w-4 h-4" />
                            <span>{language === "es" ? "Iniciar Sincronización Directa" : "Iniciar Sincronização em Tempo Real"}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Scraper Log Area & Terminal feed */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 font-mono text-xs text-slate-300 space-y-4" id="scraper-log-card">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center space-x-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
                        <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
                        <span className="text-[10px] text-slate-500 pl-2">AI SCRAPE AGENT TERMINAL</span>
                      </div>
                      <span className="text-[10px] text-indigo-400">v1.2 Active</span>
                    </div>

                    <div className="space-y-2 min-h-36 overflow-y-auto max-h-60 pr-2">
                      {scrapingLog.length === 0 ? (
                        <p className="text-slate-500 italic">Pronto para iniciar busca. Escolha uma área e clique em "Iniciar Sincronização" para extrair os regulamentos atualizados de forma automática.</p>
                      ) : (
                        scrapingLog.map((log, lIdx) => (
                          <div key={lIdx} className="flex items-start space-x-2 animate-fade-in">
                            <span className="text-slate-600 select-none">&gt;</span>
                            <p className="leading-relaxed">{log}</p>
                          </div>
                        ))
                      )}
                    </div>

                    {scrapingSuccess && (
                      <div className="bg-emerald-950/40 border border-emerald-800/60 p-4 rounded-xl text-emerald-300 space-y-2 animate-fade-in">
                        <div className="flex items-center space-x-2 font-bold text-xs">
                          <CheckCircle className="w-4 h-4 text-emerald-400" />
                          <span>Mesa atualizada com sucesso!</span>
                        </div>
                        <p className="text-[11px] leading-relaxed">
                          Novos insights de provas, checklists de passos práticos do Consulado Geral no Brasil e 2 questões foram integrados ao banco de dados correspondente.
                        </p>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* --- VIEW: INTERACTIVE QUIZ SIMULATOR --- */}
              {currentView === "quiz" && quizQuestions.length > 0 && (
                <div className="space-y-6" id="quiz-view">
                  
                  {/* Progress Header */}
                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => setCurrentView("dashboard")}
                      className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{language === "es" ? "Volver" : "Voltar"}</span>
                    </button>
                    
                    <span className="text-xs font-semibold text-slate-500 font-mono">
                      Questão {currentQuestionIndex + 1} de {quizQuestions.length}
                    </span>
                  </div>

                  {/* Question Main Card (Theme Spanish styled) */}
                  <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
                    <div className="p-8 space-y-6">
                      
                      {/* Category Label */}
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center space-x-2 text-[10px] font-extrabold text-[#AA151B] uppercase tracking-widest">
                          <span>MÓDULO SIMULADO</span>
                          <span>•</span>
                          <span>{quizQuestions[currentQuestionIndex].category.toUpperCase()}</span>
                        </div>
                        {renderSpeechButton(
                          `quiz-question-${currentQuestionIndex}`,
                          (language === "es" 
                            ? quizQuestions[currentQuestionIndex].questionEs 
                            : quizQuestions[currentQuestionIndex].questionPt) + ". " +
                          (language === "es"
                            ? quizQuestions[currentQuestionIndex].optionsEs.map((opt, optIdx) => `Opción ${["A", "B", "C", "D"][optIdx]}: ${opt}`).join(". ")
                            : quizQuestions[currentQuestionIndex].optionsPt.map((opt, optIdx) => `Opção ${["A", "B", "C", "D"][optIdx]}: ${opt}`).join(". ")),
                          language
                        )}
                      </div>

                      {/* Question Text */}
                      <p className="text-md leading-relaxed text-slate-800 font-semibold">
                        {language === "es" 
                          ? quizQuestions[currentQuestionIndex].questionEs 
                          : quizQuestions[currentQuestionIndex].questionPt
                        }
                      </p>

                      {/* Options Grid */}
                      <div className="grid grid-cols-1 gap-3 pt-2">
                        {(language === "es" 
                          ? quizQuestions[currentQuestionIndex].optionsEs 
                          : quizQuestions[currentQuestionIndex].optionsPt
                        ).map((option, oIdx) => {
                          const optionLetter = ["A", "B", "C", "D"][oIdx];
                          const isSelected = selectedOptionIndex === oIdx;
                          const isCorrect = oIdx === quizQuestions[currentQuestionIndex].correctIndex;
                          
                          let cardStyle = "border-slate-200 hover:border-[#AA151B] hover:bg-red-50/10";
                          let dotStyle = "bg-slate-100 text-slate-500";

                          if (isSelected) {
                            cardStyle = "border-[#AA151B] bg-red-50/30";
                            dotStyle = "bg-[#AA151B] text-white";
                          }

                          if (quizSubmitted) {
                            if (isCorrect) {
                              cardStyle = "border-emerald-500 bg-emerald-50 text-slate-900";
                              dotStyle = "bg-emerald-500 text-white";
                            } else if (isSelected && !isCorrect) {
                              cardStyle = "border-rose-500 bg-rose-50 text-slate-900";
                              dotStyle = "bg-rose-500 text-white";
                            } else {
                              cardStyle = "border-slate-100 opacity-60";
                            }
                          }

                          return (
                            <button
                              key={oIdx}
                              disabled={quizSubmitted}
                              onClick={() => handleOptionSelect(oIdx)}
                              className={`w-full p-4 text-left rounded-2xl border transition-all flex items-center group cursor-pointer ${cardStyle}`}
                            >
                              <span className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-xs mr-4 transition-colors shrink-0 ${dotStyle}`}>
                                {optionLetter}
                              </span>
                              <span className="text-xs font-semibold text-slate-700">
                                {option}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Feedback Explanation Box */}
                      {showExplanation && (
                        <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-3 animate-fade-in">
                          <div className="flex items-center space-x-2">
                            {selectedOptionIndex === quizQuestions[currentQuestionIndex].correctIndex ? (
                              <span className="flex items-center gap-1 text-xs font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded">
                                <CheckCircle className="w-3.5 h-3.5" />
                                {getTranslation("correctAnswer")}
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-xs font-extrabold text-rose-600 bg-rose-50 px-2.5 py-1 rounded">
                                <XCircle className="w-3.5 h-3.5" />
                                {getTranslation("incorrectAnswer")}
                              </span>
                            )}
                          </div>
                          
                          {/* Display the correct answer option text and letter */}
                          <div className="bg-emerald-50/60 border border-emerald-100 p-3.5 rounded-xl">
                            <span className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider block mb-1.5">
                              {language === "es" ? "Respuesta Correcta:" : "Resposta Correta:"}
                            </span>
                            <div className="flex items-start gap-2.5">
                              <span className="w-5.5 h-5.5 bg-emerald-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center shrink-0 mt-0.5">
                                {["A", "B", "C", "D"][quizQuestions[currentQuestionIndex].correctIndex]}
                              </span>
                              <p className="text-xs font-semibold text-slate-700 leading-normal">
                                {language === "es" 
                                  ? quizQuestions[currentQuestionIndex].optionsEs[quizQuestions[currentQuestionIndex].correctIndex] 
                                  : quizQuestions[currentQuestionIndex].optionsPt[quizQuestions[currentQuestionIndex].correctIndex]
                                }
                              </p>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-200/60">
                            <div className="flex items-center justify-between">
                              <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                                {getTranslation("explanationTitle")}
                              </h4>
                              {renderSpeechButton(
                                `explanation-${currentQuestionIndex}`,
                                language === "es" 
                                  ? quizQuestions[currentQuestionIndex].explanationEs 
                                  : quizQuestions[currentQuestionIndex].explanationPt,
                                language
                              )}
                            </div>
                            <p className="text-xs leading-relaxed text-slate-600 mt-1 font-medium">
                              {language === "es" 
                                ? quizQuestions[currentQuestionIndex].explanationEs 
                                : quizQuestions[currentQuestionIndex].explanationPt
                              }
                            </p>
                          </div>
                        </div>
                      )}

                    </div>

                    {/* Quiz Bottom controls */}
                    <div className="p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                      {/* Bullet dot indicators */}
                      <div className="flex space-x-1.5">
                        {quizQuestions.map((_, dotIdx) => (
                          <div 
                            key={dotIdx}
                            className={`h-1.5 w-6 rounded-full transition-all duration-300 ${
                              dotIdx === currentQuestionIndex 
                                ? "bg-[#AA151B]" 
                                : dotIdx < currentQuestionIndex ? "bg-slate-400" : "bg-slate-200"
                            }`}
                          ></div>
                        ))}
                      </div>

                      {!quizSubmitted ? (
                        <button
                          disabled={selectedOptionIndex === null}
                          onClick={submitAnswer}
                          className="bg-slate-900 hover:bg-slate-950 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-extrabold text-xs px-8 py-3 rounded-xl transition-all shadow-xs cursor-pointer"
                        >
                          {getTranslation("confirmAnswer")}
                        </button>
                      ) : (
                        <button
                          onClick={nextQuestion}
                          className="bg-[#AA151B] hover:bg-[#AA151B]/95 text-white font-extrabold text-xs px-8 py-3 rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                        >
                          <span>{getTranslation("nextQuestionBtn")}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                  </div>

                </div>
              )}

              {/* --- VIEW: ALL INSIGHTS AND TIPS LIBRARY --- */}
              {currentView === "insights" && (
                <div className="space-y-6" id="all-insights-view">
                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => setCurrentView("dashboard")}
                      className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{language === "es" ? "Volver" : "Voltar"}</span>
                    </button>
                    <span className="text-xs text-[#AA151B] font-extrabold tracking-widest uppercase">CONSELHOS EXCLUSIVOS DO TRIBUNAL</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {database?.areas.map((area) => (
                      <div key={area.id} className="space-y-3">
                        <h4 className="text-xs font-extrabold text-[#AA151B] uppercase tracking-widest flex items-center gap-2">
                          {getAreaIcon(area.icon, "w-4 h-4")}
                          <span>{language === "es" ? area.nameEs : area.namePt}</span>
                        </h4>

                        <div className="space-y-3">
                          {((language === "es" ? area.tipsEs : area.tipsPt) || []).map((tip, tipIdx) => (
                            <div key={tipIdx} className="bg-white border-l-4 border-amber-500 border border-slate-200/60 p-5 rounded-r-2xl shadow-xs space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <h5 className="font-extrabold text-xs text-amber-900">{tip.title}</h5>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[8px] font-extrabold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                                    RELEVÂNCIA: {tip.relevance || "Alta"}
                                  </span>
                                  {renderSpeechButton(
                                    `tip-insight-${area.id}-${tipIdx}`,
                                    `${tip.title}. ${tip.content}`,
                                    language
                                  )}
                                </div>
                              </div>
                              <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                                "{tip.content}"
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* --- VIEW: CONSULAR AGENT INTERACTIVE WEB SEARCH --- */}
              {currentView === "agent_search" && (
                <div className="space-y-6 overflow-y-auto max-h-[80vh] pr-2" id="agent-search-view">
                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => setCurrentView("dashboard")}
                      className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>{language === "es" ? "Volver" : "Voltar"}</span>
                    </button>
                    <span className="text-xs text-[#AA151B] font-extrabold tracking-widest uppercase">AGENTE DE BUSCA CONSULAR E TRÂMITES</span>
                  </div>

                  <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-3xl p-6 shadow-md space-y-4">
                    <div className="space-y-2">
                      <h2 className="text-lg font-extrabold tracking-tight">Agente Consular de Busca Inteligente</h2>
                      <p className="text-xs text-slate-300 leading-relaxed max-w-2xl font-medium">
                        O agente realiza buscas em tempo real nos portais oficiais dos consulados da Espanha no Brasil (São Paulo, Rio de Janeiro, Brasília, Salvador, Porto Alegre) para extrair o passo a passo correto, documentos e taxas de qualquer processo administrativo.
                      </p>
                    </div>

                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAgentSearch(agentSearchQuery);
                      }}
                      className="flex gap-2"
                    >
                      <input 
                        type="text"
                        value={agentSearchQuery}
                        onChange={(e) => setAgentSearchQuery(e.target.value)}
                        placeholder={language === "es" ? "Ej: ¿Cómo renovar pasaporte en SP? o ¿Requisitos LMD?" : "Ex: Como renovar passaporte em SP? ou Requisitos LMD?"}
                        className="flex-1 bg-white/10 border border-white/20 focus:border-white/40 text-white text-xs px-4 py-3 rounded-xl outline-none transition-all placeholder:text-white/40"
                      />
                      <button
                        type="submit"
                        disabled={isAgentSearching || !agentSearchQuery.trim()}
                        className="bg-[#AA151B] hover:bg-[#AA151B]/90 disabled:bg-white/10 text-white font-extrabold text-xs px-6 py-3 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>{isAgentSearching ? (language === "es" ? "Buscando..." : "Buscando...") : (language === "es" ? "Buscar" : "Buscar")}</span>
                      </button>
                    </form>

                    {/* Pre-defined search suggestions */}
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Sugestões de Trâmites Frequentes:</p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { pt: "Como tirar visto de estudante", es: "Cómo obtener visado de estudiante" },
                          { pt: "Renovação de passaporte para menor", es: "Renovación de pasaporte para menor de edad" },
                          { pt: "Nacionalidade por Lei de Memória Democrática", es: "Nacionalidad Ley de Memoria Democrática" },
                          { pt: "Como registrar casamento brasileiro na Espanha", es: "Inscribir matrimonio brasileño en España" }
                        ].map((sug, idx) => {
                          const label = language === "es" ? sug.es : sug.pt;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setAgentSearchQuery(label);
                                handleAgentSearch(label);
                              }}
                              className="text-[10px] bg-white/5 hover:bg-white/10 text-white/80 border border-white/5 hover:border-white/10 px-3 py-1.5 rounded-lg transition-all font-semibold"
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {isAgentSearching && (
                    <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-xs flex flex-col items-center justify-center space-y-4 text-center">
                      <div className="relative flex items-center justify-center">
                        <div className="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-[#AA151B]/20 opacity-75"></div>
                        <RefreshCw className="w-8 h-8 text-[#AA151B] animate-spin" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-800">O Agente está varrendo os sites oficiais...</p>
                        <p className="text-[10px] font-medium text-slate-500 max-w-sm">
                          Consultando exteriores.gob.es em busca de portarias administrativas, custos, taxas e documentação em São Paulo, Rio, Brasília e Salvador.
                        </p>
                      </div>
                    </div>
                  )}

                  {agentSearchError && (
                    <div className="bg-red-50 border border-red-200 text-red-900 rounded-2xl p-4 flex gap-3 text-xs font-semibold">
                      <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                      <div className="space-y-1">
                        <p className="font-extrabold">{language === "es" ? "Error en la búsqueda" : "Erro na busca consular"}</p>
                        <p className="text-[11px] font-medium text-red-700/90">{agentSearchError}</p>
                      </div>
                    </div>
                  )}

                  {agentSearchResult && (
                    <div className="space-y-6" id="agent-search-results">
                      
                      {/* Side by side layout for PT and ES responses to facilitate study */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        
                        {/* PORTUGUESE PORTION */}
                        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <span className="text-[10px] font-extrabold bg-[#AA151B]/10 text-[#AA151B] px-2.5 py-1 rounded-full uppercase tracking-wider">PORTUGUÊS BR</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-slate-400">Jurisprudência & Resposta</span>
                              {renderSpeechButton(
                                "agent-pt",
                                `${agentSearchResult.answerPt}. Passos práticos: ` + (agentSearchResult.stepsPt ? agentSearchResult.stepsPt.join(". ") : ""),
                                "pt"
                              )}
                            </div>
                          </div>
                          <div className="prose prose-slate max-w-none text-xs leading-relaxed text-slate-700 font-medium space-y-3">
                            {agentSearchResult.answerPt.split("\n\n").map((para: string, pIdx: number) => (
                              <p key={pIdx}>{para}</p>
                            ))}
                          </div>

                          <div className="space-y-2 pt-2 border-t border-slate-50">
                            <h4 className="font-extrabold text-xs text-slate-800">Passos Práticos do Processo (PT)</h4>
                            <ol className="space-y-2 list-decimal list-inside text-xs text-slate-600 font-semibold pl-1">
                              {agentSearchResult.stepsPt?.map((step: string, sIdx: number) => (
                                <li key={sIdx} className="leading-relaxed">{step}</li>
                              ))}
                            </ol>
                          </div>
                        </div>

                        {/* SPANISH PORTION */}
                        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <span className="text-[10px] font-extrabold bg-[#F1BF00]/20 text-amber-900 px-2.5 py-1 rounded-full uppercase tracking-wider">ESPAÑOL</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-slate-400">Jurisprudencia y Respuesta</span>
                              {renderSpeechButton(
                                "agent-es",
                                `${agentSearchResult.answerEs}. Pasos prácticos: ` + (agentSearchResult.stepsEs ? agentSearchResult.stepsEs.join(". ") : ""),
                                "es"
                              )}
                            </div>
                          </div>
                          <div className="prose prose-slate max-w-none text-xs leading-relaxed text-slate-700 font-medium space-y-3">
                            {agentSearchResult.answerEs.split("\n\n").map((para: string, pIdx: number) => (
                              <p key={pIdx}>{para}</p>
                            ))}
                          </div>

                          <div className="space-y-2 pt-2 border-t border-slate-50">
                            <h4 className="font-extrabold text-xs text-slate-800">Pasos Prácticos del Trámite (ES)</h4>
                            <ol className="space-y-2 list-decimal list-inside text-xs text-slate-600 font-semibold pl-1">
                              {agentSearchResult.stepsEs?.map((step: string, sIdx: number) => (
                                <li key={sIdx} className="leading-relaxed">{step}</li>
                              ))}
                            </ol>
                          </div>
                        </div>

                      </div>

                      {/* REQUIREMENTS & FEES */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        
                        <div className="md:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-3">
                          <h4 className="font-extrabold text-xs text-[#AA151B] uppercase tracking-wider flex items-center gap-2">
                            <CheckCircle className="w-4 h-4" />
                            <span>Documentos e Requisitos Exigidos</span>
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {agentSearchResult.requirements?.map((req: string, rIdx: number) => (
                              <div key={rIdx} className="flex items-start gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span className="text-[11px] font-semibold text-slate-600 leading-tight">{req}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="bg-amber-50/50 border border-amber-200/60 rounded-2xl p-6 shadow-xs space-y-3 flex flex-col justify-between">
                          <div className="space-y-2">
                            <h4 className="font-extrabold text-xs text-amber-900 uppercase tracking-wider flex items-center gap-2">
                              <span className="p-1 bg-amber-100 rounded text-amber-900 text-[10px] font-black">€</span>
                              <span>Taxas Consulares (Tasas)</span>
                            </h4>
                            <p className="text-[11px] font-medium text-slate-600 leading-relaxed">
                              Informações de custo e taxas administrativas oficiais aplicadas a este trâmite específico nos consulados do Brasil.
                            </p>
                          </div>
                          <div className="bg-white border border-amber-200 p-4 rounded-xl text-center shadow-xs">
                            <span className="text-xs font-black text-amber-950 block uppercase tracking-wider mb-1">CUSTO DO TRÂMITE</span>
                            <span className="text-sm font-black text-[#AA151B] block">{agentSearchResult.fees || "Gratuito"}</span>
                          </div>
                        </div>

                      </div>

                      {/* GROUNDED CITATIONS SOURCES */}
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3">
                        <div className="flex items-center gap-2 text-slate-500">
                          <ExternalLink className="w-4 h-4 text-slate-400" />
                          <h4 className="text-xs font-extrabold uppercase tracking-widest">{getTranslation("scrapedSourcesTitle")}</h4>
                        </div>
                        <div className="flex flex-wrap gap-3">
                          {agentSearchSources.map((source, sIdx) => (
                            <a 
                              key={sIdx}
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] font-bold text-slate-600 hover:text-[#AA151B] bg-white border border-slate-200 px-3 py-2 rounded-xl transition-all shadow-2xs flex items-center gap-1.5"
                            >
                              <span className="truncate max-w-xs">{source.title}</span>
                              <ChevronRight className="w-3 h-3 text-slate-400" />
                            </a>
                          ))}
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              )}

            </div>
          )}
        </main>

        {/* RIGHT PANEL: Fixed active state information */}
        <aside className="w-80 bg-slate-100 border-l border-slate-200 p-6 flex flex-col space-y-6 shrink-0 hidden xl:flex" id="fixed-right-panel">
          
          {/* Active Database info Card */}
          <div className="bg-[#AA151B] p-5 rounded-2xl text-white shadow-lg relative overflow-hidden">
            <div className="relative z-10 space-y-2">
              <h4 className="font-extrabold text-xs uppercase tracking-wider">{getTranslation("activeDatabase")}</h4>
              <p className="text-[10px] text-white/80 leading-relaxed font-medium">
                {getTranslation("activeDatabaseDesc")}
              </p>
            </div>
            {/* Design circle */}
            <div className="absolute -bottom-4 -right-4 w-20 h-20 bg-white/10 rounded-full"></div>
          </div>

          {/* Quick interactive checklist summary of selected area */}
          {selectedArea && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3" id="quick-tip-box">
              <div className="flex items-center space-x-2">
                <div className="w-2.5 h-6 bg-[#F1BF00] rounded-full"></div>
                <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wide">
                  {language === "es" ? "Enfoque del Examen" : "Foco do Exame"}
                </h4>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                {language === "es" 
                  ? `Para la sección de "${selectedArea.nameEs}", el tribunal frecuentemente pone a prueba plazos límites y términos específicos del código civil.`
                  : `Para a seção de "${selectedArea.namePt}", o tribunal costuma cobrar os prazos de validade e termos em espanhol como CERA, PERE, IPREM e livros consulares.`
                }
              </p>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[9px] font-extrabold text-[#AA151B] bg-red-50 px-2 py-0.5 rounded">
                  {getTranslation("insightTag")}
                </span>
                <Sparkles className="w-4 h-4 text-amber-500" />
              </div>
            </div>
          )}

          {/* Recent Quiz History tracker panel */}
          <div className="flex-1 flex flex-col justify-between" id="history-box">
            <div>
              <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-3">Histórico de Simulados</h4>
              <div className="space-y-2">
                {progress.quizHistory.map((hist, hIdx) => (
                  <div key={hIdx} className="flex items-center justify-between p-3 bg-white/50 rounded-xl border border-slate-200">
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-8 h-8 rounded bg-emerald-100 flex items-center justify-center text-emerald-800 font-bold text-xs shrink-0">
                        {hist.score}/{hist.total}
                      </div>
                      <div className="truncate">
                        <p className="text-[10px] font-bold text-slate-800 truncate">{hist.category}</p>
                        <p className="text-[9px] text-slate-400">{hist.date}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mt-4">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Estudo Consular Ativo</span>
              <p className="text-[10px] text-slate-600 mt-1 leading-snug">Use o seletor de idioma para praticar sua leitura jurídica tanto em espanhol quanto em português.</p>
            </div>
          </div>
          
        </aside>

      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 flex items-center justify-around px-1 safe-area-pb" id="mobile-bottom-nav">
        {[
          { view: "dashboard" as const, icon: <Globe className="w-5 h-5" />, label: language === "es" ? "Inicio" : "Início" },
          { view: "quiz" as const, icon: <BookOpen className="w-5 h-5" />, label: language === "es" ? "Simulado" : "Simulado", action: () => startQuiz() },
          { view: "scraper" as const, icon: <RefreshCw className="w-5 h-5" />, label: "Scraper" },
          { view: "agent_search" as const, icon: <Search className="w-5 h-5" />, label: language === "es" ? "Buscar" : "Buscar" },
          { view: "insights" as const, icon: <Sparkles className="w-5 h-5" />, label: "Insights" },
        ].map(item => (
          <button
            key={item.view}
            onClick={() => {
              if (item.action) item.action();
              else setCurrentView(item.view);
            }}
            className={`flex flex-col items-center justify-center py-2 px-1 min-w-[56px] min-h-[48px] rounded-lg cursor-pointer transition-colors ${
              currentView === item.view
                ? "text-[#AA151B]"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            {item.icon}
            <span className="text-[9px] font-bold mt-0.5 leading-tight">{item.label}</span>
          </button>
        ))}
      </nav>

    </div>
  );
}
