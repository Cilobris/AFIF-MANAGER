// ===========================
// CONSTANTES
// ===========================
const POSITIONS = [
  'Gardien',      // 0
  'Défenseur G',  // 1
  'Défenseur C',  // 2
  'Défenseur D',  // 3
  'Milieu G',     // 4
  'Milieu D',     // 5
  'Attaquant',    // 6
];

const TEAMS = [
  { id: 1, name: 'Les Rookies FC' },
  { id: 2, name: 'Amateurs United' },
  { id: 3, name: 'Semi-Pro XI' },
  { id: 4, name: 'Elite Club' },
  { id: 5, name: 'Champions League FC' },
];

const PITCH_COORDS = [
  [50, 88],  // 0  Gardien
  [18, 68],  // 1  Défenseur G
  [50, 68],  // 2  Défenseur C
  [82, 68],  // 3  Défenseur D
  [25, 42],  // 4  Milieu G
  [75, 42],  // 5  Milieu D
  [50, 15],  // 6  Attaquant
];

// ===========================
// UTILITAIRES
// ===========================
function rnd(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generatePlayerName() {
  const first = ['Adam','Karim','Mehdi','Youssef','Bilal','Anas','Ilyes','Sofiane','Reda','Omar','Hamza','Tariq','Samir','Nabil','Farid'];
  const last  = ['Benzara','Hamdani','Zidani','Ouali','Cherif','Boukhari','Mansouri','Tahir','Lahmar','Bachir','Rezgui','Lamari','Haddad','Abbasi','Khelif'];
  return `${first[rnd(0, first.length - 1)]} ${last[rnd(0, last.length - 1)]}`;
}

// ===========================
// CLASSE : Player
// ===========================
class Player {
  constructor(id, posIndex, isTitulaire) {
    this.id          = id;
    this.name        = generatePlayerName();
    this.posIndex    = posIndex;
    this.titulaire   = isTitulaire;
    this.vitesse     = rnd(40, 75);
    this.endurance   = rnd(40, 75);
    this.force       = rnd(40, 75);
    this.technique   = rnd(40, 75);
    this.injured     = false;
    this.injuryTimer = 0;
  }

  get average() {
    return Math.round((this.vitesse + this.endurance + this.force + this.technique) / 4);
  }

  get positionName() {
    return POSITIONS[this.posIndex] || '—';
  }

  get initials() {
    return this.name.split(' ').map(x => x[0]).join('');
  }

  get firstName() {
    return this.name.split(' ')[0];
  }

  boostStat(stat, amount) {
    this[stat] = Math.min(99, this[stat] + amount);
  }

  tryInjure() {
    if (!this.injured && rnd(1, 100) <= 5) {
      this.injured     = true;
      this.injuryTimer = 4;
      return true;
    }
    return false;
  }

  tickInjury() {
    if (this.injured) {
      this.injuryTimer--;
      if (this.injuryTimer <= 0) {
        this.injured     = false;
        this.injuryTimer = 0;
      }
    }
  }
}

// ===========================
// CLASSE : MatchResult
// ===========================
class MatchResult {
  constructor(scoreJ, scoreAdv, result, level, teamName) {
    this.scoreJ    = scoreJ;
    this.scoreAdv  = scoreAdv;
    this.result    = result;
    this.level     = level;
    this.teamName  = teamName;
  }

  get label() {
    return this.result === 'win' ? 'VICTOIRE' : this.result === 'draw' ? 'NUL' : 'DÉFAITE';
  }
}

// ===========================
// CLASSE : Team
// ===========================
class Team {
  constructor(name) {
    this.name    = name;
    this.players = [];
    this._initPlayers();
  }

  _initPlayers() {
    this.players = [];
    for (let i = 0; i < 7; i++) {
      this.players.push(new Player(i, i, true));        // 7 titulaires
    }
    for (let i = 7; i < 14; i++) {
      this.players.push(new Player(i, i % 7, false));   // 7 remplaçants
    }
  }

  get titulaires() {
    return this.players.filter(p => p.titulaire).sort((a, b) => a.posIndex - b.posIndex);
  }

  get remplacants() {
    return this.players.filter(p => !p.titulaire);
  }

  get injuredTitulaires() {
    return this.players.filter(p => p.titulaire && p.injured);
  }

  get average() {
    const tits = this.titulaires;
    if (!tits.length) return 0;
    const sum = tits.reduce((a, p) => a + p.average, 0);
    return Math.round(sum / tits.length);
  }

  findById(id) {
    return this.players.find(p => p.id === id);
  }

  swapPlayers(id1, id2) {
    const p1 = this.findById(id1);
    const p2 = this.findById(id2);
    if (!p1 || !p2) return false;

    [p1.posIndex,  p2.posIndex]  = [p2.posIndex,  p1.posIndex];
    [p1.titulaire, p2.titulaire] = [p2.titulaire, p1.titulaire];
    return true;
  }

  applyInjuries() {
    // Décrémenter les blessures existantes
    this.players.forEach(p => p.tickInjury());

    // Nouvelles blessures (max 2)
    let newCount = 0;
    for (const p of this.players) {
      if (newCount >= 2) break;
      if (p.tryInjure()) newCount++;
    }

    return this.players.filter(p => p.injured && p.injuryTimer === 4);
  }

  trainPlayers() {
    const stats = ['vitesse', 'endurance', 'force', 'technique'];
    let r1 = rnd(0, 3), r2;
    do { r2 = rnd(0, 3); } while (r2 === r1);

    this.players.forEach(p => {
      p.boostStat(stats[r1], 3);
      p.boostStat(stats[r2], 2);
    });

    return { stat1: stats[r1], stat2: stats[r2] };
  }
}

// ===========================
// CLASSE : MatchEngine
// ===========================
class MatchEngine {
  constructor(team, level) {
    this.team  = team;
    this.level = level;
  }

  get adversary() {
    return TEAMS[Math.min(this.level - 1, TEAMS.length - 1)];
  }

  get adversaryAvg() {
    const base = 45 + (this.level - 1) * 8;
    return rnd(base - 3, base + 3);
  }

  play() {
    const avgJ         = this.team.average;
    const avgAdv       = this.adversaryAvg;
    const diff         = avgJ - avgAdv;
    const rand         = rnd(1, 100);
    const winThreshold = 50 + 2 * diff;

    let scoreJ, scoreAdv, result;

    if (rand < 50 - 2 * diff) {
      // Défaite
      scoreAdv = rnd(1, 6);
      scoreJ   = rnd(0, scoreAdv - 1);
      result   = 'loss';
    } else if (Math.abs(rand - (50 - 2 * diff)) < 1 || rand === Math.floor(winThreshold)) {
      // Nul
      scoreJ   = rnd(0, 4);
      scoreAdv = scoreJ;
      result   = 'draw';
    } else {
      // Victoire
      scoreJ   = rnd(1, 6);
      scoreAdv = rnd(0, scoreJ - 1);
      result   = 'win';
    }

    if (scoreJ   < 0) scoreJ   = 0;
    if (scoreAdv < 0) scoreAdv = 0;

    return new MatchResult(scoreJ, scoreAdv, result, this.level, this.adversary ? this.adversary.name : '???');
  }
}

// ===========================
// CLASSE : UIManager
// ===========================
class UIManager {
  constructor(game) {
    this.game           = game;
    this.selectedPlayer = null;
  }

  notify(msg) {
    const n = document.getElementById('notif');
    n.textContent = msg;
    n.classList.add('show');
    clearTimeout(n._t);
    n._t = setTimeout(() => n.classList.remove('show'), 3000);
  }

  showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');

    if (id === 'players-screen') this.renderPlayers();
    if (id === 'equipe-screen')  this.renderPitch();
    if (id === 'history-screen') this.renderHistory();
    if (id === 'match-screen')   this.prepareMatchScreen();
    if (id === 'main-menu')      this.updateMainStats();
  }

  updateMainStats() {
    const { game } = this;
    document.getElementById('display-level').textContent   = game.level;
    document.getElementById('display-wins').textContent    = game.wins;
    document.getElementById('display-matches').textContent = game.matchHistory.length;
    const nextTeam = TEAMS[Math.min(game.level - 1, TEAMS.length - 1)];
    document.getElementById('display-next').textContent    = nextTeam ? nextTeam.name : 'Champion !';
  }

  renderPlayers() {
    const tbody = document.getElementById('players-tbody');
    tbody.innerHTML = '';

    this.game.team.players.forEach(p => {
      const statBar = (v) =>
        `<div class="stat-bar">
          <span class="stat-val">${v}</span>
          <div class="bar"><div class="bar-fill" style="width:${v}%"></div></div>
        </div>`;
      const statut = p.injured
        ? '<span style="color:#e74c3c;font-size:.8rem;">🤕 Blessé</span>'
        : p.titulaire
          ? '<span style="color:#4cd987;font-size:.8rem;">✅ Titulaire</span>'
          : '<span style="color:var(--text-dim);font-size:.8rem;">🔄 Remplaçant</span>';

      tbody.innerHTML += `<tr>
        <td style="font-weight:600">${p.name}</td>
        <td style="font-size:.8rem;color:var(--text-dim)">${p.positionName}</td>
        <td>${statBar(p.vitesse)}</td>
        <td>${statBar(p.endurance)}</td>
        <td>${statBar(p.force)}</td>
        <td>${statBar(p.technique)}</td>
        <td>${statut}</td>
      </tr>`;
    });
  }

  renderPitch() {
    const pitch = document.getElementById('pitch');
    const bench = document.getElementById('bench');

    pitch.querySelectorAll('.pitch-player').forEach(el => el.remove());
    bench.innerHTML = '';

    this.game.team.titulaires.forEach((p, idx) => {
      const coords = PITCH_COORDS[idx] || PITCH_COORDS[PITCH_COORDS.length - 1];
      const el = document.createElement('div');
      el.className = 'pitch-player';
      el.style.left = coords[0] + '%';
      el.style.top  = coords[1] + '%';
      el.innerHTML = `
        <div class="avatar" style="${p.injured ? 'background:#e74c3c;' : ''}">
          ${p.initials}
        </div>
        <div class="pname">${p.firstName}</div>
      `;
      el.onclick = () => this.openSwapModal(p);
      pitch.appendChild(el);
    });

    this.game.team.remplacants.forEach((p, i) => {
      const el = document.createElement('div');
      el.className = 'bench-player';
      el.innerHTML = `
        <span class="num">${i + 1}</span>
        <div>
          <div class="bname">${p.name}</div>
          <div class="bpos">${p.positionName}</div>
        </div>
        ${p.injured ? '<span class="injured-badge">🤕 BLESSÉ</span>' : ''}
      `;
      el.onclick = () => this.openSwapModal(p);
      bench.appendChild(el);
    });
  }

  openSwapModal(player) {
    this.selectedPlayer = player;
    const list = document.getElementById('swap-list');
    list.innerHTML = '';

    this.game.team.players
      .filter(p => p.id !== player.id)
      .forEach(p => {
        const el = document.createElement('div');
        el.className = 'swap-item';
        el.innerHTML = `
          <div class="sname">${p.name} ${p.injured ? '🤕' : ''}</div>
          <div class="sinfo">${p.positionName} · ${p.titulaire ? 'Titulaire' : 'Remplaçant'}</div>
        `;
        el.onclick = () => this.swapPlayers(player.id, p.id);
        list.appendChild(el);
      });

    document.getElementById('swap-modal').classList.add('open');
  }

  closeSwapModal() {
    document.getElementById('swap-modal').classList.remove('open');
    this.selectedPlayer = null;
  }

  swapPlayers(id1, id2) {
    const p1 = this.game.team.findById(id1);
    const p2 = this.game.team.findById(id2);
    if (this.game.team.swapPlayers(id1, id2)) {
      this.closeSwapModal();
      this.renderPitch();
      this.notify(`✅ ${p1.name} ↔ ${p2.name}`);
    }
  }

  renderHistory() {
    const list = document.getElementById('history-list');
    if (this.game.matchHistory.length === 0) {
      list.innerHTML = '<p style="color:var(--text-dim);text-align:center;padding:30px;">Aucun match joué pour l\'instant.</p>';
      return;
    }
    list.innerHTML = '';
    [...this.game.matchHistory].reverse().forEach(m => {
      list.innerHTML += `
        <div class="history-item ${m.result}">
          <div class="h-score">${m.scoreJ} - ${m.scoreAdv}</div>
          <div>
            <div style="font-weight:600">${m.teamName}</div>
            <div style="font-size:.75rem;color:var(--text-dim)">Niveau ${m.level}</div>
          </div>
          <span class="h-tag">${m.label}</span>
        </div>`;
    });
  }

  prepareMatchScreen() {
    const { game } = this;
    const injured  = game.team.injuredTitulaires;
    const warning  = document.getElementById('injured-warning');
    warning.style.display = injured.length ? 'block' : 'none';

    const engine = new MatchEngine(game.team, game.level);
    document.getElementById('match-level-badge').textContent = `NIVEAU ${game.level}`;
    document.getElementById('pre-your-team').textContent     = game.team.name;
    document.getElementById('pre-adv-team').textContent      = engine.adversary ? engine.adversary.name : '???';
    document.getElementById('pre-avg-you').textContent       = game.team.average;
    document.getElementById('pre-avg-adv').textContent       = engine.adversaryAvg;

    document.getElementById('match-pre').style.display    = 'block';
    document.getElementById('match-result').style.display = 'none';
  }

  showMatchResult(matchResult, newInjured) {
    const banner = document.getElementById('result-banner');
    const r = matchResult.result;
    banner.className   = 'match-result-banner ' + (r === 'win' ? 'result-win' : r === 'draw' ? 'result-draw' : 'result-loss');
    banner.textContent = r === 'win' ? '⚡ VICTOIRE !' : r === 'draw' ? '🤝 MATCH NUL' : '💔 DÉFAITE';

    document.getElementById('res-your-team').textContent = this.game.team.name;
    document.getElementById('res-adv-team').textContent  = matchResult.teamName;
    document.getElementById('res-score').textContent     = `${matchResult.scoreJ} — ${matchResult.scoreAdv}`;

    const injReport = document.getElementById('injury-report');
    if (newInjured.length) {
      injReport.style.display = 'block';
      injReport.innerHTML = `⚠️ <strong>Blessure(s) :</strong> ${newInjured.map(p => p.name).join(', ')} sera(ont) absent(s) ${newInjured[0].injuryTimer} matchs.`;
    } else {
      injReport.style.display = 'none';
    }

    document.getElementById('match-pre').style.display    = 'none';
    document.getElementById('match-result').style.display = 'block';
    this.updateMainStats();
  }

  resetMatchScreen() {
    document.getElementById('match-pre').style.display    = 'block';
    document.getElementById('match-result').style.display = 'none';
    this.prepareMatchScreen();
  }

  confirmQuit() {
    if (confirm('Êtes-vous sûr de vouloir quitter AFIF Manager ?')) {
      document.body.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;height:100vh;
                    font-family:'Bebas Neue',cursive;font-size:2rem;color:#888;letter-spacing:4px;">
          À bientôt !
        </div>`;
    }
  }
}

// ===========================
// CLASSE : Game (contrôleur principal)
// ===========================
class Game {
  constructor() {
    this.team         = null;
    this.level        = 1;
    this.wins         = 0;
    this.matchHistory = [];
    this.ui           = new UIManager(this);
  }

  start() {
    const input = document.getElementById('team-name-input').value.trim();
    if (!input) { this.ui.notify('Entrez le nom de votre équipe !'); return; }

    this.team = new Team(input);
    document.getElementById('team-name-display').textContent = input;
    this.ui.showScreen('main-menu');
    this.ui.updateMainStats();
  }

  launchMatch() {
    if (this.team.injuredTitulaires.length) {
      this.ui.notify('⚠️ Des joueurs blessés sont titulaires !');
      return;
    }

    const engine      = new MatchEngine(this.team, this.level);
    const matchResult = engine.play();

    this.matchHistory.push(matchResult);

    if (matchResult.result === 'win') {
      this.wins++;
      if (this.level < 5) this.level++;
    }

    const newInjured = this.team.applyInjuries();
    this.ui.showMatchResult(matchResult, newInjured);
  }

  launchTraining() {
    if (this.team.injuredTitulaires.length) {
      this.ui.notify('⚠️ Des joueurs blessés sont titulaires !');
      return;
    }
    this.ui.showScreen('training-screen');

    const content = document.getElementById('training-content');
    const statNames = { vitesse: 'Vitesse', endurance: 'Endurance', force: 'Force', technique: 'Technique' };

    content.innerHTML = `
      <div class="training-anim">
        <span class="ball">⚽</span>
        <p style="margin-top:16px;color:var(--text-dim);letter-spacing:2px">ENTRAINEMENT EN COURS...</p>
      </div>`;

    setTimeout(() => {
      const { stat1, stat2 } = this.team.trainPlayers();
      const newInjured       = this.team.applyInjuries();

      content.innerHTML = `
        <div class="training-result">
          <p style="color:var(--text-dim);font-size:.8rem;letter-spacing:2px;margin-bottom:16px">RÉSULTATS DE L'ENTRAINEMENT</p>
          <div>
            <div class="stat-boost">
              <div class="boost-name">${statNames[stat1]}</div>
              <div class="boost-val">+3</div>
            </div>
            <div class="stat-boost">
              <div class="boost-name">${statNames[stat2]}</div>
              <div class="boost-val">+2</div>
            </div>
          </div>
          <p style="margin-top:16px;color:var(--text-dim);font-size:.9rem">Tous vos joueurs ont progressé !</p>
          ${newInjured.length ? `<div class="injury-notice" style="margin-top:16px">⚠️ <strong>Blessé(s) :</strong> ${newInjured.map(p => p.name).join(', ')}</div>` : ''}
          <div class="mt-16">
            <button class="btn btn-primary" onclick="game.ui.showScreen('main-menu')">Menu principal</button>
          </div>
        </div>`;
      this.ui.notify('Entrainement terminé !');
    }, 2500);
  }
}

// ===========================
// INITIALISATION
// ===========================
const game = new Game();

// Fonctions globales appelées depuis le HTML
function startGame()       { game.start(); }
function launchMatch()     { game.launchMatch(); }
function launchTraining()  { game.launchTraining(); }
function resetMatchScreen(){ game.ui.resetMatchScreen(); }
function closeSwapModal()  { game.ui.closeSwapModal(); }
function confirmQuit()     { game.ui.confirmQuit(); }
function showScreen(id)    { game.ui.showScreen(id); }
function notify(msg)       { game.ui.notify(msg); }

function openCreatePlayerModal() {
  document.getElementById('new-player-name-input').value = '';
  document.getElementById('create-player-modal').classList.add('open');
  setTimeout(() => document.getElementById('new-player-name-input').focus(), 50);
}

function closeCreatePlayerModal() {
  document.getElementById('create-player-modal').classList.remove('open');
}

function confirmCreatePlayer() {
  const input = document.getElementById('new-player-name-input').value.trim();
  if (!input) { game.ui.notify('Entrez un nom pour le joueur !'); return; }

  const newId    = Date.now();
  const posIndex = rnd(0, POSITIONS.length - 1);
  const player   = new Player(newId, posIndex, false);
  player.name      = input;
  player.vitesse   = rnd(40, 75);
  player.endurance = rnd(40, 75);
  player.force     = rnd(40, 75);
  player.technique = rnd(40, 75);
  player.injured   = false;

  game.team.players.push(player);
  closeCreatePlayerModal();
  game.ui.renderPlayers();
  game.ui.notify(`✅ ${input} ajouté à l'effectif !`);
}

// ===========================
// ÉVÉNEMENTS
// ===========================
document.getElementById('team-name-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') startGame();
});
