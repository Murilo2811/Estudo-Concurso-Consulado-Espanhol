/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  FileText, 
  Award, 
  Users, 
  Compass, 
  BookOpen, 
  RefreshCw, 
  Trophy, 
  Flame, 
  GraduationCap,
  Sparkles,
  ArrowRight
} from "lucide-react";
import { motion } from "motion/react";
import { ConsularArea, UserProgress } from "../types";

// Dynamic icon resolver helper
export function getAreaIcon(iconName: string, className: string = "w-6 h-6") {
  switch (iconName) {
    case "FileText": return <FileText className={className} />;
    case "Award": return <Award className={className} />;
    case "Users": return <Users className={className} />;
    case "Compass": return <Compass className={className} />;
    default: return <FileText className={className} />;
  }
}

interface DashboardProps {
  areas: ConsularArea[];
  progress: UserProgress;
  language: "pt" | "es";
  onSelectArea: (areaId: string) => void;
  onNavigate: (view: "dashboard" | "quiz" | "scraper" | "insights") => void;
}

export default function Dashboard({
  areas,
  progress,
  language,
  onSelectArea,
  onNavigate,
}: DashboardProps) {
  const isEs = language === "es";

  // Calculate statistics
  const totalQuestions = areas.reduce((acc, area) => acc + area.questions.length, 0);
  const totalRoutines = areas.reduce((acc, area) => acc + area.routinesPt.length, 0);
  
  // Calculate average score
  const quizHistory = progress.quizHistory || [];
  const averageScore = quizHistory.length > 0
    ? Math.round((quizHistory.reduce((acc, q) => acc + (q.score / q.total), 0) / quizHistory.length) * 100)
    : 0;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100 } }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8"
      id="dashboard-container"
    >
      {/* Visual Statistics & Welcome Row */}
      <motion.div 
        variants={itemVariants}
        className="grid grid-cols-1 md:grid-cols-4 gap-4"
        id="stats-row"
      >
        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm flex items-center space-x-4">
          <div className="p-3 rounded-xl bg-amber-50 text-amber-500">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
              {isEs ? "Racha de Estudio" : "Ofensiva de Estudos"}
            </p>
            <h4 className="text-2xl font-bold text-slate-800">
              {progress.streak} {isEs ? "Días" : "Dias"}
            </h4>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm flex items-center space-x-4">
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
              {isEs ? "Acierto Promedio" : "Média de Acertos"}
            </p>
            <h4 className="text-2xl font-bold text-slate-800">
              {averageScore}%
            </h4>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm flex items-center space-x-4">
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
              {isEs ? "Áreas Estudiadas" : "Áreas Estudadas"}
            </p>
            <h4 className="text-2xl font-bold text-slate-800">
              {progress.completedAreas.length} / {areas.length}
            </h4>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm flex items-center space-x-4">
          <div className="p-3 rounded-xl bg-purple-50 text-purple-600">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
              {isEs ? "Preguntas Disponibles" : "Questões Disponíveis"}
            </p>
            <h4 className="text-2xl font-bold text-slate-800">
              {totalQuestions}
            </h4>
          </div>
        </div>
      </motion.div>

      {/* Main Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="main-sections-grid">
        {/* Left column: Study Areas Grid */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-500" />
              {isEs ? "Especializarse por Área Consular" : "Especialize-se por Área Consular"}
            </h3>
            <span className="text-xs text-slate-400">
              {isEs ? "Haz clic para profundizar" : "Clique para se aprofundar"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="areas-grid">
            {areas.map((area) => {
              const isCompleted = progress.completedAreas.includes(area.id);
              return (
                <motion.button
                  key={area.id}
                  variants={itemVariants}
                  whileHover={{ y: -3, transition: { duration: 0.1 } }}
                  onClick={() => onSelectArea(area.id)}
                  className="bg-white text-left p-6 rounded-2xl border border-slate-100 shadow-xs hover:shadow-md hover:border-slate-200 cursor-pointer transition-all flex flex-col justify-between h-48 group"
                  id={`area-card-${area.id}`}
                >
                  <div className="space-y-3 w-full">
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-xl bg-slate-50 text-slate-700 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                        {getAreaIcon(area.icon)}
                      </div>
                      {isCompleted ? (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
                          {isEs ? "Completado" : "Concluído"}
                        </span>
                      ) : (
                        <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-50 text-slate-500">
                          {isEs ? "Pendiente" : "Pendente"}
                        </span>
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">
                        {isEs ? area.nameEs : area.namePt}
                      </h4>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                        {isEs ? area.summaryEs : area.summaryPt}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center text-xs font-semibold text-indigo-600 mt-2 group-hover:translate-x-1 transition-transform">
                    {isEs ? "Estudiar ahora" : "Estudar agora"}
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Right Column: AI Scraper & Global Tools */}
        <div className="space-y-6">
          <h3 className="text-lg font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            {isEs ? "Herramientas de Estudio" : "Ferramentas de Estudo"}
          </h3>

          <div className="space-y-4" id="tools-sidebar">
            {/* Quick Live AI Scraper Card */}
            <motion.div 
              variants={itemVariants}
              className="bg-radial from-slate-900 to-indigo-950 text-white p-6 rounded-2xl shadow-sm border border-slate-850 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-300">
                    <RefreshCw className="w-5 h-5 animate-spin-slow" />
                  </div>
                  <span className="text-xs text-indigo-300 font-bold uppercase tracking-widest">
                    Live Consular Scraper
                  </span>
                </div>
                <h4 className="text-lg font-bold mt-3 leading-snug">
                  {isEs ? "¿Datos actualizados?" : "Informações Atualizadas?"}
                </h4>
                <p className="text-xs text-slate-300 mt-2">
                  {isEs 
                    ? "Alimenta el simulador con información en tiempo real de la web oficial del Consulado Español en Brasil."
                    : "Sincronize nosso simulador com informações em tempo real extraídas direto do portal oficial do Consulado da Espanha."}
                </p>
              </div>
              <button
                onClick={() => onNavigate("scraper")}
                className="mt-5 w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-900 font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {isEs ? "Iniciar Escaneo de Sitios" : "Iniciar Escaneamento"}
              </button>
            </motion.div>

            {/* Simulated Quiz Mode Card */}
            <motion.div 
              variants={itemVariants}
              className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between"
            >
              <div>
                <span className="text-xs text-indigo-600 font-bold uppercase tracking-wider">
                  {isEs ? "Simulador de Examen" : "Simulador de Prova"}
                </span>
                <h4 className="text-md font-bold text-slate-800 mt-1">
                  {isEs ? "Prueba General de Opciones" : "Simulado Geral Consular"}
                </h4>
                <p className="text-xs text-slate-500 mt-1.5">
                  {isEs
                    ? "Responde preguntas aleatorias sobre todas las áreas operacionales para medir tu preparación."
                    : "Responda a questões aleatórias sobre todas as áreas para mensurar seu nível real para o concurso."}
                </p>
              </div>
              <button
                onClick={() => onNavigate("quiz")}
                className="mt-4 w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {isEs ? "Hacer Examen Simulado" : "Fazer Simulado Geral"}
              </button>
            </motion.div>

            {/* Quick Tips & Insights Card */}
            <motion.div 
              variants={itemVariants}
              className="bg-gradient-to-br from-amber-50 to-orange-50/50 p-6 rounded-2xl border border-amber-100/50 flex flex-col justify-between"
            >
              <div>
                <span className="text-xs text-amber-700 font-bold uppercase tracking-wider">
                  {isEs ? "Consejos del Tribunal" : "Dicas e Macetes"}
                </span>
                <h4 className="text-md font-bold text-amber-900 mt-1">
                  {isEs ? "Secretos para Gabaritar" : "Insights para a Prova"}
                </h4>
                <p className="text-xs text-amber-800/80 mt-1.5">
                  {isEs
                    ? "Lee consejos esenciales sobre leyes, el Código Civil, tasas y los errores más comunes de aspirantes."
                    : "Veja macetes sobre o Código Civil, Ley de Tasas, e os erros mais comuns cometidos pelos candidatos."}
                </p>
              </div>
              <button
                onClick={() => onNavigate("insights")}
                className="mt-4 w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-750 text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {isEs ? "Ver Todos los Consejos" : "Visualizar Dicas"}
              </button>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
