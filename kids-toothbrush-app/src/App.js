import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Trophy, Zap, Play, RotateCcw } from 'lucide-react';
import './App.css';

const TOTAL_TIME = 120; // 2 minutes in seconds
const QUADRANT_TIME = 30;
const QUADRANTS = [
  { id: 0, label: 'Upper Left', emoji: '↖️', color: 'bg-pink-400' },
  { id: 1, label: 'Upper Right', emoji: '↗️', color: 'bg-purple-400' },
  { id: 2, label: 'Lower Left', emoji: '↙️', color: 'bg-blue-400' },
  { id: 3, label: 'Lower Right', emoji: '↘️', color: 'bg-green-400' },
];

const ENCOURAGEMENTS = [
  "Great job! Keep going! 🌟",
  "You're doing amazing! ⭐",
  "Sparkling clean! ✨",
  "Super brusher! 🦸",
  "Almost there! 💪",
  "You're a star! 🌈",
];

function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : initial;
    } catch {
      return initial;
    }
  });
  const set = useCallback((v) => {
    setValue(v);
    localStorage.setItem(key, JSON.stringify(v));
  }, [key]);
  return [value, set];
}

function CircularProgress({ progress, timeLeft, quadrant }) {
  const radius = 100;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);
  const quadrantColors = ['#f472b6', '#a78bfa', '#60a5fa', '#4ade80'];
  const color = quadrantColors[quadrant] || '#60a5fa';

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="relative flex items-center justify-center">
      <svg width="240" height="240" className="rotate-[-90deg]">
        <circle cx="120" cy="120" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="16" />
        <circle
          cx="120" cy="120" r={radius} fill="none"
          stroke={color} strokeWidth="16"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.5s ease' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-5xl font-bold text-gray-800">
          {minutes}:{seconds.toString().padStart(2, '0')}
        </span>
        <span className="text-sm text-gray-500 mt-1">remaining</span>
      </div>
    </div>
  );
}

function Confetti() {
  const pieces = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    color: ['#f472b6', '#a78bfa', '#60a5fa', '#4ade80', '#fbbf24', '#fb923c'][i % 6],
    delay: Math.random() * 1.5,
    size: Math.random() * 10 + 8,
  }));
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="absolute animate-confetti rounded-sm"
          style={{
            left: `${p.x}%`,
            top: '-20px',
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

function ToothCharacter({ brushing, celebrating }) {
  return (
    <motion.div
      className="text-8xl select-none"
      animate={celebrating ? { rotate: [0, -10, 10, -10, 10, 0], scale: [1, 1.2, 1.2, 1.2, 1.2, 1] }
        : brushing ? { rotate: [-5, 5] } : { y: [0, -8, 0] }}
      transition={celebrating
        ? { duration: 0.6, ease: 'easeInOut' }
        : brushing
          ? { repeat: Infinity, duration: 0.3, ease: 'easeInOut', repeatType: 'reverse' }
          : { repeat: Infinity, duration: 2, ease: 'easeInOut' }}
    >
      🦷
    </motion.div>
  );
}

function HomeScreen({ streak, stars, onStart }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col items-center gap-8 py-8"
    >
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-purple-700 mb-1">Brush Time!</h1>
        <p className="text-gray-500 text-lg">Keep your smile sparkling ✨</p>
      </div>

      <ToothCharacter brushing={false} celebrating={false} />

      <div className="flex gap-6">
        <div className="flex flex-col items-center bg-orange-100 rounded-2xl px-6 py-4 shadow">
          <div className="flex items-center gap-1 text-orange-500">
            <Zap size={20} fill="currentColor" />
            <span className="font-bold text-2xl">{streak}</span>
          </div>
          <span className="text-xs text-gray-500 mt-1">Day Streak</span>
        </div>
        <div className="flex flex-col items-center bg-yellow-100 rounded-2xl px-6 py-4 shadow">
          <div className="flex items-center gap-1 text-yellow-500">
            <Star size={20} fill="currentColor" />
            <span className="font-bold text-2xl">{stars}</span>
          </div>
          <span className="text-xs text-gray-500 mt-1">Stars Earned</span>
        </div>
      </div>

      <motion.button
        whileTap={{ scale: 0.95 }} whileHover={{ scale: 1.05 }}
        onClick={onStart}
        className="flex items-center gap-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xl font-bold px-10 py-5 rounded-full shadow-lg"
      >
        <Play size={24} fill="white" />
        Start Brushing!
      </motion.button>

      <p className="text-gray-400 text-sm">2 minutes • 4 quadrants • 30s each</p>
    </motion.div>
  );
}

function BrushingScreen({ onComplete, onCancel }) {
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [encouragement, setEncouragement] = useState(ENCOURAGEMENTS[0]);
  const intervalRef = useRef(null);

  const currentQuadrant = Math.min(
    Math.floor((TOTAL_TIME - timeLeft) / QUADRANT_TIME),
    QUADRANTS.length - 1
  );
  const progress = (TOTAL_TIME - timeLeft) / TOTAL_TIME;
  const quadrantProgress = ((TOTAL_TIME - timeLeft) % QUADRANT_TIME) / QUADRANT_TIME;

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(intervalRef.current);
          onComplete();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [onComplete]);

  useEffect(() => {
    const idx = Math.floor(Math.random() * ENCOURAGEMENTS.length);
    setEncouragement(ENCOURAGEMENTS[idx]);
  }, [currentQuadrant]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="flex flex-col items-center gap-6 py-6"
    >
      <h2 className="text-2xl font-bold text-purple-700">Keep Brushing! 🪥</h2>

      <CircularProgress progress={progress} timeLeft={timeLeft} quadrant={currentQuadrant} />

      <motion.div
        key={currentQuadrant}
        initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="flex flex-col items-center gap-2"
      >
        <div className={`flex items-center gap-2 ${QUADRANTS[currentQuadrant].color} text-white px-6 py-3 rounded-full font-bold text-lg shadow`}>
          <span>{QUADRANTS[currentQuadrant].emoji}</span>
          <span>{QUADRANTS[currentQuadrant].label}</span>
        </div>
        <div className="w-40 h-2 bg-gray-200 rounded-full overflow-hidden">
          <motion.div
            className={`h-full ${QUADRANTS[currentQuadrant].color}`}
            animate={{ width: `${quadrantProgress * 100}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </motion.div>

      <div className="flex gap-2 mt-1">
        {QUADRANTS.map((q, i) => (
          <div
            key={q.id}
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm transition-all duration-300
              ${i < currentQuadrant ? 'bg-green-400 text-white' :
                i === currentQuadrant ? `${q.color} text-white scale-110` :
                  'bg-gray-200 text-gray-400'}`}
          >
            {i < currentQuadrant ? '✓' : i + 1}
          </div>
        ))}
      </div>

      <ToothCharacter brushing={true} celebrating={false} />

      <motion.p
        key={encouragement}
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="text-purple-600 font-semibold text-lg text-center"
      >
        {encouragement}
      </motion.p>

      <button
        onClick={onCancel}
        className="flex items-center gap-2 text-gray-400 text-sm mt-2 hover:text-gray-600 transition-colors"
      >
        <RotateCcw size={14} /> Cancel
      </button>
    </motion.div>
  );
}

function RewardScreen({ streak, stars, onHome }) {
  const [show, setShow] = useState(false);
  useEffect(() => { setTimeout(() => setShow(true), 100); }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="flex flex-col items-center gap-6 py-8"
    >
      {show && <Confetti />}

      <motion.div
        initial={{ scale: 0 }} animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.2 }}
      >
        <ToothCharacter brushing={false} celebrating={true} />
      </motion.div>

      <motion.h2
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-3xl font-extrabold text-purple-700 text-center"
      >
        Amazing Job! 🎉
      </motion.h2>

      <motion.p
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="text-gray-500 text-center text-lg"
      >
        Your teeth are sparkling clean!
      </motion.p>

      <motion.div
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex gap-6"
      >
        <div className="flex flex-col items-center bg-orange-100 rounded-2xl px-6 py-4 shadow">
          <div className="flex items-center gap-1 text-orange-500">
            <Zap size={20} fill="currentColor" />
            <span className="font-bold text-2xl">{streak}</span>
          </div>
          <span className="text-xs text-gray-500 mt-1">Day Streak!</span>
        </div>
        <div className="flex flex-col items-center bg-yellow-100 rounded-2xl px-6 py-4 shadow">
          <div className="flex items-center gap-1 text-yellow-500">
            <Star size={20} fill="currentColor" />
            <span className="font-bold text-2xl">{stars}</span>
          </div>
          <span className="text-xs text-gray-500 mt-1">Total Stars</span>
        </div>
      </motion.div>

      <motion.div
        initial={{ scale: 0 }} animate={{ scale: 1 }}
        transition={{ delay: 0.6, type: 'spring' }}
        className="flex gap-1"
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <motion.div
            key={i} initial={{ opacity: 0, rotate: -30 }} animate={{ opacity: 1, rotate: 0 }}
            transition={{ delay: 0.7 + i * 0.1 }}
          >
            <Star size={32} className="text-yellow-400" fill="currentColor" />
          </motion.div>
        ))}
      </motion.div>

      <motion.button
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.9 }}
        whileTap={{ scale: 0.95 }} whileHover={{ scale: 1.05 }}
        onClick={onHome}
        className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-lg font-bold px-8 py-4 rounded-full shadow-lg mt-2"
      >
        <Trophy size={20} /> Back to Home
      </motion.button>
    </motion.div>
  );
}

export default function App() {
  const [screen, setScreen] = useState('home'); // home | brushing | reward
  const [streak, setStreak] = useLocalStorage('toothbrush_streak', 0);
  const [stars, setStars] = useLocalStorage('toothbrush_stars', 0);
  const [lastBrush, setLastBrush] = useLocalStorage('toothbrush_last', null);

  const handleComplete = useCallback(() => {
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (lastBrush === today) {
      // Already brushed today, still give stars
    } else if (lastBrush === yesterday) {
      setStreak(streak + 1);
    } else {
      setStreak(1);
    }
    setStars(stars + 5);
    setLastBrush(today);
    setScreen('reward');
  }, [lastBrush, streak, stars, setStreak, setStars, setLastBrush]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-2" />
        <div className="p-6">
          <AnimatePresence mode="wait">
            {screen === 'home' && (
              <HomeScreen key="home" streak={streak} stars={stars} onStart={() => setScreen('brushing')} />
            )}
            {screen === 'brushing' && (
              <BrushingScreen key="brushing" onComplete={handleComplete} onCancel={() => setScreen('home')} />
            )}
            {screen === 'reward' && (
              <RewardScreen key="reward" streak={streak} stars={stars} onHome={() => setScreen('home')} />
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
