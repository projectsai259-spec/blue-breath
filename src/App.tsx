import { useState, useEffect, useRef, useCallback, useMemo } from "react";

// ─── Données des techniques de respiration ───────────────────────────────────
type PhaseLabel = "Inspirez" | "Retenez" | "Expirez";

interface Phase {
  label: PhaseLabel;
  duration: number;
}

interface BreathingTechnique {
  id: string;
  name: string;
  color: string;
  phases: Phase[];
}

const breathingTechniques: BreathingTechnique[] = [
  {
    id: "coherent",
    name: "Cohérent",
    color: "#4A90E2",
    phases: [
      { label: "Inspirez", duration: 5500 },
      { label: "Expirez", duration: 5500 },
    ],
  },
  {
    id: "4-7-8",
    name: "Détente",
    color: "#678EAE",
    phases: [
      { label: "Inspirez", duration: 4000 },
      { label: "Retenez", duration: 7000 },
      { label: "Expirez", duration: 8000 },
    ],
  },
  {
    id: "box",
    name: "Concentration",
    color: "#005C97",
    phases: [
      { label: "Inspirez", duration: 4000 },
      { label: "Retenez", duration: 4000 },
      { label: "Expirez", duration: 4000 },
      { label: "Retenez", duration: 4000 },
    ],
  },
];

const TOTAL_SESSION = 5 * 60; // 5 minutes en secondes

// ─── Écrans d'introduction ───────────────────────────────────────────────────
interface IntroScreen {
  headline: React.ReactNode;
  body: string;
  button: string;
}

const introScreens: IntroScreen[] = [
  {
    headline: (
      <>
        Le chaos est à l'extérieur
        <br />
        <strong style={{ fontWeight: 600 }}>Le calme est à l'intérieur</strong>
      </>
    ),
    body: "Votre souffle est le pont entre les deux.\nIl est temps de reprendre les commandes.",
    button: "Je traverse le pont",
  },
  {
    headline: (
      <>
        Saviez-vous qu'une expiration lente active immédiatement votre nerf vague ?
      </>
    ),
    body: "C'est le seul interrupteur physiologique capable d'envoyer instantanément un signal de « sécurité » à votre cerveau et de stopper le stress.",
    button: "J'active le calme",
  },
];

// ─── Utilitaire : générer un dégradé à partir de la couleur de la technique ──
function generateGradient(color: string): string {
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);

  const darken = (v: number, f: number) => Math.max(0, Math.round(v * f));
  const deep = `rgb(${darken(r, 0.15)}, ${darken(g, 0.15)}, ${darken(b, 0.35)})`;
  const mid1 = `rgb(${darken(r, 0.3)}, ${darken(g, 0.25)}, ${darken(b, 0.55)})`;
  const mid2 = `rgb(${darken(r, 0.45)}, ${darken(g, 0.4)}, ${darken(b, 0.7)})`;
  const light = `rgb(${Math.min(255, r + 40)}, ${Math.min(255, g + 50)}, ${Math.min(255, b + 30)})`;

  return `linear-gradient(to top, ${deep}, ${mid1}, ${mid2}, ${light})`;
}

// ─── Utilitaire : couleur de halo ────────────────────────────────────────────
function glowColor(color: string, alpha: number): string {
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ─── Composant Onboarding ────────────────────────────────────────────────────
function OnboardingScreen({
  screen,
  onNext,
  fadeKey,
}: {
  screen: IntroScreen;
  onNext: () => void;
  fadeKey: number;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(timer);
  }, [fadeKey]);

  return (
    <div className="onboarding-screen">
      {/* Background Animé "Lava Lamp" */}
      <div className="lava-background">
        <div className="lava-blob blob-1" />
        <div className="lava-blob blob-2" />
        <div className="lava-blob blob-3" />
        <div className="lava-blob blob-4" />
        <div className="glass-overlay" />
      </div>

      {/* En-tête */}
      <header className="onboarding-header">
        <span className="app-title" style={{ fontWeight: 700, fontSize: '24px' }}>breatheblue</span>
      </header>

      {/* Contenu central */}
      <main
        className="onboarding-content"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0)" : "translateY(20px)",
          transition: "opacity 1.2s cubic-bezier(0.2, 0.8, 0.2, 1), transform 1.2s cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      >
        <div className="onboarding-text-container">
          <h1 className="onboarding-headline">
            {screen.headline}
          </h1>
          <p className="onboarding-body">
            {screen.body}
          </p>
        </div>
      </main>

      {/* Footer / Bouton */}
      <footer
        className="onboarding-footer"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? "translateY(0)" : "translateY(20px)",
          transition: "opacity 1s ease 0.4s, transform 1s ease 0.4s",
        }}
      >
        <button className="glass-button" onClick={onNext}>
          {screen.button}
        </button>
      </footer>
    </div>
  );
}

// ─── Composant principal ─────────────────────────────────────────────────────
export default function App() {
  // introStep: 0 = Philosophie, 1 = Science, 2 = Application principale
  const [introStep, setIntroStep] = useState(0);
  const [mainVisible, setMainVisible] = useState(false);

  const [selectedId, setSelectedId] = useState("coherent");
  const [isRunning, setIsRunning] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState<PhaseLabel>("Inspirez");
  const [timeRemaining, setTimeRemaining] = useState(TOTAL_SESSION);
  const [breathProgress, setBreathProgress] = useState(0);
  const [phaseIndex, setPhaseIndex] = useState(0);

  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const elapsedBeforePauseRef = useRef<number>(0);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const sessionCompleted = timeRemaining <= 0;

  const technique = useMemo(
    () => breathingTechniques.find((t) => t.id === selectedId) ?? breathingTechniques[0],
    [selectedId]
  );

  const cycleDuration = useMemo(
    () => technique.phases.reduce((sum, p) => sum + p.duration, 0),
    [technique]
  );

  const formatTime = (totalSecs: number) => {
    const m = Math.floor(totalSecs / 60);
    const s = totalSecs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // ─── Boucle d'animation principale ──────────────────────────────────────────
  const animateBreathing = useCallback(
    (timestamp: number) => {
      if (!startTimeRef.current) {
        startTimeRef.current = timestamp;
      }

      const elapsed =
        elapsedBeforePauseRef.current + (timestamp - startTimeRef.current);
      const cyclePosition = elapsed % cycleDuration;

      let cumulativeStart = 0;
      for (let i = 0; i < technique.phases.length; i++) {
        const phase = technique.phases[i];
        const phaseEnd = cumulativeStart + phase.duration;

        if (cyclePosition < phaseEnd) {
          const progressInPhase =
            (cyclePosition - cumulativeStart) / phase.duration;
          setPhaseLabel(phase.label);
          setPhaseIndex(i);
          setBreathProgress(progressInPhase);
          break;
        }
        cumulativeStart = phaseEnd;
      }

      animationRef.current = requestAnimationFrame(animateBreathing);
    },
    [cycleDuration, technique.phases]
  );

  // ─── Arrêter tout ──────────────────────────────────────────────────────────
  const stopAll = useCallback(() => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    animationRef.current = null;
    timerIntervalRef.current = null;
  }, []);

  // ─── Basculer lecture / pause / réinitialiser ──────────────────────────────
  const handleToggle = () => {
    if (sessionCompleted) {
      setTimeRemaining(TOTAL_SESSION);
      setPhaseLabel("Inspirez");
      setPhaseIndex(0);
      setBreathProgress(0);
      elapsedBeforePauseRef.current = 0;
      startTimeRef.current = 0;
      return;
    }

    if (isRunning) {
      stopAll();
      elapsedBeforePauseRef.current +=
        performance.now() - startTimeRef.current;
      startTimeRef.current = 0;
      setIsRunning(false);
    } else {
      startTimeRef.current = performance.now();
      animationRef.current = requestAnimationFrame(animateBreathing);
      timerIntervalRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            stopAll();
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      setIsRunning(true);
    }
  };

  // ─── Changer de technique ──────────────────────────────────────────────────
  const handleSelectTechnique = (id: string) => {
    if (id === selectedId) return;
    stopAll();
    setIsRunning(false);
    setSelectedId(id);
    setTimeRemaining(TOTAL_SESSION);
    setPhaseLabel("Inspirez");
    setPhaseIndex(0);
    setBreathProgress(0);
    elapsedBeforePauseRef.current = 0;
    startTimeRef.current = 0;
  };

  // Nettoyage au démontage
  useEffect(() => {
    return () => {
      stopAll();
    };
  }, [stopAll]);

  // Fondu d'entrée de l'app principale
  useEffect(() => {
    if (introStep === 2) {
      const timer = setTimeout(() => setMainVisible(true), 50);
      return () => clearTimeout(timer);
    }
  }, [introStep]);

  // ─── Calcul de l'échelle ──────────────────────────────────────────────────
  const getScale = () => {
    if (!isRunning && !sessionCompleted) return 0.85;
    if (sessionCompleted) return 0.7;

    const currentPhase = technique.phases[phaseIndex];
    if (!currentPhase) return 0.85;

    if (currentPhase.label === "Inspirez") {
      return 0.7 + 0.3 * breathProgress;
    } else if (currentPhase.label === "Expirez") {
      return 1.0 - 0.3 * breathProgress;
    } else {
      const prevIndex =
        (phaseIndex - 1 + technique.phases.length) % technique.phases.length;
      const prevPhase = technique.phases[prevIndex];
      if (prevPhase.label === "Inspirez") {
        return 1.0;
      } else {
        return 0.7;
      }
    }
  };

  const scale = getScale();
  const gradient = generateGradient(technique.color);
  const sphereGlow = glowColor(technique.color, 0.15);
  const sphereShadow = glowColor(technique.color, 0.3);

  const currentPhaseDuration = technique.phases[phaseIndex]?.duration ?? 0;
  const phaseSecondsLeft = Math.max(
    0,
    Math.ceil(((1 - breathProgress) * currentPhaseDuration) / 1000)
  );

  const phaseIndicators = technique.phases.map((p, i) => ({
    label: p.label,
    active: isRunning && i === phaseIndex,
  }));

  // ─── Gestion de la navigation onboarding ─────────────────────────────────
  const handleIntroNext = () => {
    setIntroStep((prev) => prev + 1);
  };

  // ─── Rendu : Écrans d'introduction ─────────────────────────────────────────
  if (introStep < 2) {
    return (
      <>
        <OnboardingScreen
          screen={introScreens[introStep]}
          onNext={handleIntroNext}
          fadeKey={introStep}
        />
        <style>{globalStyles}</style>
      </>
    );
  }

  // ─── Rendu : Application principale ────────────────────────────────────────
  return (
    <div
      className="breathblue-app"
      style={{
        background: gradient,
        opacity: mainVisible ? 1 : 0,
        transition: "opacity 0.8s ease, background 0.8s ease",
      }}
    >
      {/* Orbes ambiantes en arrière-plan */}
      <div
        className="ambient-orb orb-1"
        style={{
          background: `radial-gradient(circle, ${glowColor(technique.color, 0.6)}, transparent)`,
        }}
      />
      <div
        className="ambient-orb orb-2"
        style={{
          background: `radial-gradient(circle, ${glowColor(technique.color, 0.5)}, transparent)`,
        }}
      />
      <div
        className="ambient-orb orb-3"
        style={{
          background: `radial-gradient(circle, ${glowColor(technique.color, 0.4)}, transparent)`,
        }}
      />

      {/* En-tête */}
      <header className="app-header">
        <span className="app-title">breatheblue</span>

        {/* Sélecteur de technique */}
        <nav className="technique-selector">
          {breathingTechniques.map((t) => (
            <button
              key={t.id}
              className={`technique-btn ${t.id === selectedId ? "active" : ""}`}
              onClick={() => handleSelectTechnique(t.id)}
              style={
                t.id === selectedId
                  ? { background: "rgba(255,255,255,0.18)", borderColor: "rgba(255,255,255,0.35)" }
                  : {}
              }
            >
              <span
                className="technique-dot"
                style={{ background: t.color }}
              />
              {t.name}
            </button>
          ))}
        </nav>
      </header>

      {/* Contenu central */}
      <main className="app-main">
        {/* La sphère de respiration */}
        <div className="sphere-container">
          <div
            className="sphere-glow"
            style={{
              transform: `scale(${scale})`,
              background: `radial-gradient(circle, ${sphereGlow}, transparent 70%)`,
            }}
          />
          <div
            className="sphere"
            style={{
              transform: `scale(${scale})`,
              boxShadow: `
                inset 0 -30px 60px rgba(0, 30, 80, 0.25),
                inset 0 20px 40px rgba(255, 255, 255, 0.05),
                0 10px 60px ${sphereShadow},
                0 0 120px ${glowColor(technique.color, 0.08)}
              `,
            }}
          >
            <div className="sphere-highlight" />
            <div className="sphere-inner-shadow" />
          </div>
        </div>

        {/* Indicateurs de phase */}
        <div className="phase-indicators">
          {phaseIndicators.map((pi, i) => (
            <div key={i} className="phase-indicator-item">
              <div className={`phase-dot ${pi.active ? "dot-active" : ""}`} />
              <span className={`phase-dot-label ${pi.active ? "label-active" : ""}`}>
                {pi.label}
              </span>
            </div>
          ))}
        </div>

        {/* Texte d'instruction */}
        <p className="instruction-text">
          {sessionCompleted
            ? "Terminé"
            : !isRunning
            ? "Prêt"
            : phaseLabel}
        </p>

        {/* Compte à rebours de la phase */}
        {isRunning && !sessionCompleted && (
          <p className="phase-countdown">{phaseSecondsLeft}</p>
        )}

        {/* Minuteur */}
        <p className="timer-text">{formatTime(timeRemaining)}</p>
      </main>

      {/* Contrôles en bas */}
      <footer className="app-footer">
        <button
          className="control-button"
          onClick={handleToggle}
          aria-label={
            sessionCompleted ? "Réinitialiser" : isRunning ? "Pause" : "Lecture"
          }
          style={{ color: technique.color }}
        >
          {sessionCompleted ? (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
          ) : isRunning ? (
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <polygon points="8,5 20,12 8,19" />
            </svg>
          )}
        </button>
      </footer>

      <style>{globalStyles}</style>
    </div>
  );
}

// ─── Styles globaux ──────────────────────────────────────────────────────────
const globalStyles = `
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  body {
    background: #000;
  }

  /* ─── Global App Container ────────────────────────────────────────────── */
  .breathblue-app, .onboarding-screen {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    color: #fff;
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    user-select: none;
  }

  .breathblue-app {
    transition: background 0.8s ease;
  }

  /* ─── Lava Lamp Background ────────────────────────────────────────────── */
  .lava-background {
    position: absolute;
    inset: 0;
    z-index: 0;
    background: #00609b;
    overflow: hidden;
  }

  .lava-blob {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    opacity: 0.8;
    animation-timing-function: ease-in-out;
    animation-iteration-count: infinite;
    will-change: transform;
  }

  .blob-1 {
    width: 600px;
    height: 600px;
    background: #004e92;
    top: -100px;
    left: -100px;
    animation: move1 25s infinite alternate;
  }

  .blob-2 {
    width: 500px;
    height: 500px;
    background: #00c6ff;
    bottom: -50px;
    right: -100px;
    animation: move2 30s infinite alternate;
  }

  .blob-3 {
    width: 400px;
    height: 400px;
    background: #5b86a8;
    top: 40%;
    left: 40%;
    opacity: 0.6;
    animation: move3 28s infinite alternate;
  }

  .blob-4 {
    width: 300px;
    height: 300px;
    background: #ffffff;
    top: 20%;
    right: 20%;
    opacity: 0.15;
    animation: move4 22s infinite alternate;
  }

  .glass-overlay {
    position: absolute;
    inset: 0;
    backdrop-filter: blur(60px);
    -webkit-backdrop-filter: blur(60px);
    background: rgba(0, 90, 180, 0.1);
  }

  @keyframes move1 {
    0% { transform: translate(0, 0) scale(1); }
    100% { transform: translate(100px, 50px) scale(1.1); }
  }
  @keyframes move2 {
    0% { transform: translate(0, 0) scale(1); }
    100% { transform: translate(-80px, -60px) scale(1.2); }
  }
  @keyframes move3 {
    0% { transform: translate(-50%, -50%) scale(1); }
    100% { transform: translate(-30%, -60%) scale(1.1); }
  }
  @keyframes move4 {
    0% { transform: translate(0, 0); }
    100% { transform: translate(-40px, 60px); }
  }

  /* ─── Onboarding Layout & Typography ──────────────────────────────────── */
  .onboarding-header {
    padding-top: max(env(safe-area-inset-top, 20px), 48px);
    z-index: 10;
    width: 100%;
    display: flex;
    justify-content: center;
  }

  .onboarding-content {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    padding: 0 40px;
    padding-bottom: 8vh;
    z-index: 10;
    width: 100%;
  }

  .onboarding-text-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 32px;
    max-width: 340px;
  }

  .onboarding-headline {
    font-size: 24px;
    font-weight: 400;
    line-height: 1.4;
    letter-spacing: 0.3px;
  }

  .onboarding-body {
    font-size: 18px;
    font-weight: 300;
    line-height: 1.5;
    opacity: 0.9;
    white-space: pre-wrap;
  }

  .onboarding-footer {
    padding-bottom: max(env(safe-area-inset-bottom, 20px), 64px);
    z-index: 10;
    display: flex;
    justify-content: center;
    width: 100%;
  }

  /* ─── Glass Button ────────────────────────────────────────────────────── */
  .glass-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 18px 48px;
    border-radius: 100px;
    
    /* Glassmorphism Effect */
    background: rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.4);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);

    /* Text */
    color: #ffffff;
    font-family: inherit;
    font-size: 17px;
    font-weight: 600;
    letter-spacing: 0.5px;
    
    cursor: pointer;
    transition: all 0.3s ease;
    -webkit-tap-highlight-color: transparent;
  }

  .glass-button:hover {
    background: rgba(255, 255, 255, 0.25);
    transform: scale(1.02);
  }

  .glass-button:active {
    background: rgba(255, 255, 255, 0.1);
    transform: scale(0.98);
  }

  /* ─── Main App Styles ─────────────────────────────────────────────────── */
  .app-header {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding-top: max(env(safe-area-inset-top, 20px), 44px);
    z-index: 1;
    width: 100%;
  }

  .app-title {
    font-size: 22px;
    font-weight: 500;
    letter-spacing: 5px;
    text-transform: lowercase;
    opacity: 0.7;
  }

  .technique-selector {
    display: flex;
    gap: 8px;
    justify-content: center;
  }

  .technique-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border-radius: 100px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.06);
    color: rgba(255, 255, 255, 0.6);
    font-family: inherit;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0.5px;
    cursor: pointer;
    transition: all 0.3s ease;
    -webkit-tap-highlight-color: transparent;
  }

  .technique-btn:hover {
    background: rgba(255, 255, 255, 0.12);
    color: rgba(255, 255, 255, 0.85);
  }

  .technique-btn.active {
    color: #fff;
  }

  .technique-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .app-main {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 1;
    gap: 0;
  }

  /* ─── Sphere ──────────────────────────────────────────────────────────── */
  .sphere-container {
    position: relative;
    width: 220px;
    height: 220px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 36px;
  }

  @media (min-width: 400px) {
    .sphere-container {
      width: 260px;
      height: 260px;
    }
  }

  .sphere-glow {
    position: absolute;
    width: 140%;
    height: 140%;
    border-radius: 50%;
    transition: transform 0.15s linear, background 0.8s ease;
    will-change: transform;
  }

  .sphere {
    position: absolute;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.08);
    backdrop-filter: blur(40px);
    -webkit-backdrop-filter: blur(40px);
    border: 1px solid rgba(255, 255, 255, 0.15);
    overflow: hidden;
    transition: transform 0.15s linear, box-shadow 0.8s ease;
    will-change: transform;
  }

  .sphere-highlight {
    position: absolute;
    top: 8%;
    left: 20%;
    width: 55%;
    height: 35%;
    border-radius: 50%;
    background: radial-gradient(
      ellipse at 50% 40%,
      rgba(255, 255, 255, 0.18),
      rgba(255, 255, 255, 0.05) 50%,
      transparent 80%
    );
  }

  .sphere-inner-shadow {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 50%;
    border-radius: 0 0 50% 50%;
    background: linear-gradient(to top, rgba(0, 20, 60, 0.2), transparent);
  }

  /* ─── Phase Indicators ────────────────────────────────────────────────── */
  .phase-indicators {
    display: flex;
    gap: 20px;
    margin-bottom: 20px;
    align-items: center;
  }

  .phase-indicator-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }

  .phase-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.25);
    transition: all 0.3s ease;
  }

  .phase-dot.dot-active {
    width: 8px;
    height: 8px;
    background: rgba(255, 255, 255, 0.95);
    box-shadow: 0 0 12px rgba(255, 255, 255, 0.5);
  }

  .phase-dot-label {
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    opacity: 0.3;
    transition: opacity 0.3s ease;
  }

  .phase-dot-label.label-active {
    opacity: 0.9;
  }

  .instruction-text {
    font-size: 28px;
    font-weight: 500;
    letter-spacing: 2px;
    margin-bottom: 8px;
    min-height: 36px;
    transition: opacity 0.3s ease;
  }

  .phase-countdown {
    font-size: 15px;
    font-weight: 300;
    opacity: 0.45;
    letter-spacing: 2px;
    font-variant-numeric: tabular-nums;
    margin-bottom: 6px;
  }

  .timer-text {
    font-size: 18px;
    font-weight: 300;
    opacity: 0.6;
    letter-spacing: 3px;
    font-variant-numeric: tabular-nums;
  }

  .app-footer {
    padding-bottom: max(env(safe-area-inset-bottom, 20px), 48px);
    z-index: 1;
  }

  .control-button {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.95);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease,
      background 0.2s ease, color 0.5s ease;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15),
      0 0 40px rgba(255, 255, 255, 0.1);
    -webkit-tap-highlight-color: transparent;
  }

  .control-button:hover {
    transform: scale(1.08);
    box-shadow: 0 6px 30px rgba(0, 0, 0, 0.2),
      0 0 60px rgba(255, 255, 255, 0.15);
  }

  .control-button:active {
    transform: scale(0.95);
    background: rgba(255, 255, 255, 0.85);
  }
  
  /* ─── Orbes Ambiantes Main App ───────────────────────────────────────── */
  .ambient-orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    opacity: 0.15;
    pointer-events: none;
    transition: background 0.8s ease;
  }
  
  .orb-1 {
    width: 300px;
    height: 300px;
    top: 10%;
    left: -10%;
    animation: drift1 20s ease-in-out infinite;
  }

  .orb-2 {
    width: 250px;
    height: 250px;
    bottom: 15%;
    right: -5%;
    animation: drift2 25s ease-in-out infinite;
  }

  .orb-3 {
    width: 200px;
    height: 200px;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    animation: drift3 18s ease-in-out infinite;
  }

  @keyframes drift1 {
    0%, 100% { transform: translate(0, 0); }
    33% { transform: translate(30px, -20px); }
    66% { transform: translate(-20px, 30px); }
  }

  @keyframes drift2 {
    0%, 100% { transform: translate(0, 0); }
    33% { transform: translate(-25px, 15px); }
    66% { transform: translate(20px, -25px); }
  }

  @keyframes drift3 {
    0%, 100% { transform: translate(-50%, -50%) scale(1); }
    50% { transform: translate(-50%, -50%) scale(1.2); }
  }
`;
