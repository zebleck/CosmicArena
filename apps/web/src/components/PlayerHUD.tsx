import { useGameStore } from '../store/gameStore';

const RESOURCE_ICONS: Record<string, string> = {
  Fuel: '⛽',
  Minerals: '💎',
  Energy: '⚡',
  IntellectualCapital: '🧠',
  SocialCapital: '🤝',
};

const RESOURCE_COLORS: Record<string, string> = {
  Fuel: 'text-orange-400',
  Minerals: 'text-blue-400',
  Energy: 'text-yellow-400',
  IntellectualCapital: 'text-purple-400',
  SocialCapital: 'text-pink-400',
};

export function PlayerHUD() {
  const { privateState, players, playerId } = useGameStore();
  const myPlayer = players.find(p => p.id === playerId);
  
  if (!privateState || !myPlayer) return null;
  
  const resources = privateState.hand;
  
  return (
    <div className="bg-cosmic-800/90 backdrop-blur-sm border border-cosmic-700 rounded-xl p-4 shadow-lg">
      {/* Player info */}
      <div className="flex items-center gap-3 mb-3 pb-3 border-b border-cosmic-700">
        <div
          className="w-4 h-4 rounded-full"
          style={{ backgroundColor: myPlayer.color }}
        />
        <span className="font-semibold text-white">{myPlayer.name}</span>
      </div>
      
      {/* Resources */}
      <div className="grid grid-cols-5 gap-2">
        {Object.entries(resources).map(([type, amount]) => (
          <div
            key={type}
            className="flex flex-col items-center p-2 bg-cosmic-700/50 rounded-lg"
            title={type}
          >
            <span className="text-xl">{RESOURCE_ICONS[type] || '?'}</span>
            <span className={`text-lg font-bold ${RESOURCE_COLORS[type] || 'text-white'}`}>
              {amount}
            </span>
            <span className="text-[10px] text-cosmic-400 truncate w-full text-center">
              {type.replace('Capital', '')}
            </span>
          </div>
        ))}
      </div>
      
      {/* Ships and colonies count */}
      <div className="flex gap-4 mt-3 pt-3 border-t border-cosmic-700 text-sm">
        <div className="flex items-center gap-2">
          <span>🚀</span>
          <span className="text-cosmic-300">{myPlayer.ships.length} ships</span>
        </div>
        <div className="flex items-center gap-2">
          <span>🏠</span>
          <span className="text-cosmic-300">{myPlayer.colonies.length} colonies</span>
        </div>
      </div>
      
      {/* Tech cards */}
      {privateState.techCards.length > 0 && (
        <div className="mt-3 pt-3 border-t border-cosmic-700">
          <div className="text-xs text-cosmic-400 mb-1">Tech Cards</div>
          <div className="flex gap-1 flex-wrap">
            {privateState.techCards.map((tech, i) => (
              <span key={i} className="px-2 py-1 bg-accent-secondary/20 text-accent-secondary text-xs rounded">
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
