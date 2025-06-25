import React from 'react';
import { RotateCcw } from 'lucide-react';

interface BreathingStatsPanelProps {
  cycle: number;
  totalTime: number;
  onReset: () => void;
  isActive: boolean;
}

const BreathingStatsPanel: React.FC<BreathingStatsPanelProps> = ({ cycle, totalTime, onReset, isActive }) => {
  return (
    <div style={{
      width: '100%',
      maxWidth: 340,
      background: 'rgba(255,255,255,0.95)',
      borderRadius: 28,
      boxShadow: '0 2px 16px 0 rgba(60,60,100,0.08)',
      padding: '1.1rem 1.2rem',
      margin: '0 auto',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '1.5rem',
    }}>
      <button
        onClick={onReset}
        disabled={!isActive && cycle === 0 && totalTime === 0}
        style={{
          background: 'none',
          border: 'none',
          color: '#6B7280',
          fontSize: 24,
          cursor: (!isActive && cycle === 0 && totalTime === 0) ? 'not-allowed' : 'pointer',
          opacity: (!isActive && cycle === 0 && totalTime === 0) ? 0.5 : 1,
          padding: 0,
        }}
        aria-label="リセット"
      >
        <RotateCcw size={28} />
      </button>
      <div style={{ textAlign: 'center', flex: 1 }}>
        <div style={{ fontSize: 24, fontWeight: 700, color: '#3a4664', letterSpacing: 1 }}>{cycle}</div>
        <div style={{ fontSize: 13, color: '#6B7280', marginTop: 2 }}>サイクル</div>
      </div>
      <div style={{ textAlign: 'center', flex: 1 }}>
        <div style={{ fontSize: 24, fontWeight: 700, color: '#3a4664', letterSpacing: 1 }}>
          {String(Math.floor(totalTime / 60)).padStart(2, '0')}:{String(totalTime % 60).padStart(2, '0')}
        </div>
        <div style={{ fontSize: 13, color: '#6B7280', marginTop: 2 }}>合計時間</div>
      </div>
    </div>
  );
};

export default BreathingStatsPanel; 