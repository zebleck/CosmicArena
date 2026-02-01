import { useGameStore } from '../store/gameStore';

const PHASE_INFO: Record<string, { name: string; icon: string; color: string }> = {
  Lobby: { name: 'Lobby', icon: '🏠', color: 'text-cosmic-400' },
  ResourceGathering: { name: 'Resource Gathering', icon: '📦', color: 'text-accent-success' },
  ActionPhase: { name: 'Action Phase', icon: '⚔️', color: 'text-accent-primary' },
  EventPhase: { name: 'Event Phase', icon: '🌟', color: 'text-accent-warning' },
  Maintenance: { name: 'Maintenance', icon: '🔧', color: 'text-accent-secondary' },
  GameOver: { name: 'Game Over', icon: '🏆', color: 'text-accent-danger' },
};

export function PhaseIndicator() {
  const { gamePhase } = useGameStore();
  const phase = PHASE_INFO[gamePhase || 'Lobby'];
  
  return (
    <div className="flex items-center gap-2">
      <span className="text-xl">{phase.icon}</span>
      <span className={`font-semibold ${phase.color}`}>{phase.name}</span>
    </div>
  );
}
