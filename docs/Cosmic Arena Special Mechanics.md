[Cosmic Arena](<node:Cosmic Arena>)

## War Mechanism
#### Initiating Combat

1. **Initiating**: If you move your ship into a tile controlled by another player or have your ship positioned there since the last turn and you are not in an alliance, you can choose to initiate combat. Combat is initiated in a specific sequence:
	1. **Ship-to-Ship Combat**: Must first engage with enemy ships in the tile, if any.
	2. **Colony Combat**: If you win ship-to-ship combat or if there is no enemy ship in the tile, you may proceed to initiate combat with the colony in the same turn.
1. **One Attack Per Turn**: Each ship can only initiate one attack (either ship-to-ship or colony combat) per turn.

#### Preparation
* **Against Ship**: Both players must spend 1 Energy card to engage in combat.
* **Against Colony**: The attacking player must spend 1 Energy card, and the defending player can optionally spend 1 Mineral card to bolster defenses.

#### Combat Resolution
1. **Dice Roll**: Each player rolls a six-sided die.
	- **Technology Bonus**: Players can activate one relevant Technology Card to modify their roll.
	- **Resource Boost**: Players have the option to spend 1 Fuel card for a +1 bonus to their roll. This is declared before the dice are rolled.
	- **Surprise Attack**: If the attacker has commited betrayal against the attacked player this turn, the attacking player gains a +1 bonus to their roll.
2. **Outcome**:
	- **Win**: The player with the higher total (roll + bonuses) wins the combat.
	- **Tie**: In case of a tie, the defender wins, and the attacker must retreat to an adjacent tile.
3. **Consequences for the Loser**:
	- **Loser (Ship Warfare)**: If the owning player owns another colony, he has the option to spend 2 Fuel Cards and 1 Mineral Card to repair and return the ship to one of their other colonies.
	- **Loser (Colony Warfare)**: If you lose a colony, you must discard 2 Social Capital cards to represent the loss of social cohesion and morale.

#### Occupation and Colonization
- **Winning the Battle**: If you win the combat round and the tile contains an opponent's colony, you have the option to occupy the colony.
	- **Requirements**: Spend 1 Mineral card and 1 Social Capital card to establish your control over the colony.
- **Losing a Colony**: If you lose a colony, you must discard 2 Social Capital cards to represent the loss of social cohesion and morale.

## Trade mechanism

1. **Initiating Trade**: A player can propose a trade when their ship or colony is adjacent to another player's ship or colony. Both parties agree on what the trade should ostensibly involve (e.g., 3 Energy Cards for 2 Mineral Cards). A trade can only be executed once per player-pair per turn. A player can propose a trade, even if he does not have the resources.
2. **The Dilemma**: Before the trade is executed, both players secretly choose to either "Cooperate" or "Betray." This is done by submitting a token face-down to represent their choice. If a player is lying about having the resources of a trade, he has to choose "Betray".
3. **Trade Outcomes**:
	* **Both Cooperate**: The trade is executed as initially agreed upon. Both players receive +1 Social Capital Card.
	* **One Betrays**: The betrayer gets what they were supposed to receive without giving anything up, while the cooperator loses their resources without receiving anything in return. Additionally, the cooperator looses 1 Social Capital Card.
	* **Both Betray**: Neither player receives anything, and both players loose a random resource.

## Diplomacy

1. **Form Alliances**: Spend social capital to propose alliances. Player can only form alliances if they have adjacent colonies or ships in the same tile during the turn they are forming the alliance. To form an alliance, both players must pay 2 social capital. Players in an alliance cannot engage in combat against each other.
2. **Betrayal**: Alliances can be broken, either by trade betrayal or combat. This will result in a loss of 3 social capital for the betraying player. Alliances can not be broken in the same turn they are formed.
3. **Trade**: Players can execute one trade per player-pair per turn and can only trade with each other if their ship or colony is adjacent to or in the same tile as another player's ship or colony.

## Random selection

#### App-Assisted Approach
1. **Initialization**: An app knows the distribution and type of each tile but keeps this information hidden from all players.
2. **Exploration**: Players explore and reveal tiles on the physical board. The app is updated with this information.
3. **Event Card Draw**: When an event card requiring specific tile types is drawn, the app checks for applicable tiles among both revealed and unrevealed.
4. **Event Application**: If there's a match, the app will guide the event's effects on the board.
#### Random Number Generator Approach
1. **Initialization**: Keep a chart of the total number of each type of special tile.
2. **Exploration**: As tiles are explored and revealed, another chart is updated with this revealed information.
3. **Event Card Draw**: An event card requiring a specific tile type is drawn, and a random number corresponding to the total number of such tiles is generated.
4. **Event Application**: If the random number matches a revealed tile, the event takes effect. If not, the event doesn't occur.