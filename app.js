(() => {
  'use strict';

  const app = document.getElementById('app');
  const shotLabel = document.getElementById('shot-label');
  // ?shot renders each screen in its illustrative state with an ID label, for the design document.
  const SHOT = new URLSearchParams(location.search).has('shot');
  if (SHOT) document.body.classList.add('shot');

  const { icon, chipIcon } = window;
  const fmt = (n) => Math.abs(n).toLocaleString('en-US');
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + fmt(n);
  const clock = (s) => `0:${String(Math.max(s, 0)).padStart(2, '0')}`;
  const percent = (part, whole) => Math.round((part / whole) * 100);
  const listNames = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

  const AVATAR_COLORS = {
    Marcus: '#A99BFF', Jordan: '#4CC9B6', Evan: '#E99BCB', Thompson: '#9DB5CF',
    Shijun: '#D9AE78', Jinhua: '#CFA8FF', Priya: '#F0B47E', Leo: '#8ED1E8',
  };
  const avatar = (name, size = '') =>
    `<span class="avatar ${size}" style="background:${AVATAR_COLORS[name]}" aria-hidden="true">${name[0]}</span>`;

  /* ---------- Demo data: moments from the usage scenarios ---------- */

  // A new hand on the flop where Marcus has bet. Jordan's stack carries over between hands.
  const freshHand = (stack, level = 3, blinds = '10 / 20', bb = 20) => ({
    level, blinds, bb, round: 'Flop', pot: bb * 9, toCall: bb * 3, time: 24,
    you: { name: 'Jordan', stack }, myTag: null, waitingFor: '',
    seats: [
      { name: 'Evan', stack: 2050, pos: 'ml' },
      { name: 'Thompson', stack: 960, pos: 'tl' },
      { name: 'Shijun', stack: 820, pos: 't' },
      { name: 'Jinhua', stack: 1010, pos: 'tr', dealer: true },
      { name: 'Marcus', stack: 1120, pos: 'mr', tag: `Bet ${fmt(bb * 3)}`, kind: 'bet' },
    ],
  });

  const PLAYER_HANDS = {
    flop: () => freshHand(740),
    turn: () => ({
      level: 4, blinds: '15 / 30', bb: 30, round: 'Turn', pot: 640, toCall: 100, time: 21,
      you: { name: 'Jordan', stack: 1480 }, myTag: null, waitingFor: '',
      seats: [
        { name: 'Evan', stack: 1890, pos: 'ml', tag: 'Folded', kind: 'muted', dim: true },
        { name: 'Thompson', stack: 1140, pos: 'tl', tag: 'Folded', kind: 'muted', dim: true },
        { name: 'Shijun', stack: 700, pos: 't', tag: 'Folded', kind: 'muted', dim: true },
        { name: 'Jinhua', stack: 980, pos: 'tr', dealer: true },
        { name: 'Marcus', stack: 860, pos: 'mr', tag: 'Bet 100', kind: 'bet' },
      ],
    }),
    low: () => ({
      level: 5, blinds: '25 / 50', bb: 50, round: 'Flop', pot: 300, toCall: 0, time: 12,
      you: { name: 'Jordan', stack: 40 }, myTag: { text: 'Sitting out', kind: 'muted' },
      waitingFor: 'Thompson', sittingOut: true,
      seats: [
        { name: 'Evan', stack: 1700, pos: 'ml', tag: 'Checked', kind: 'muted' },
        { name: 'Thompson', stack: 1150, pos: 'tl', tag: 'Thinking', kind: 'act', active: true },
        { name: 'Shijun', stack: 640, pos: 't' },
        { name: 'Jinhua', stack: 900, pos: 'tr', dealer: true },
        { name: 'Marcus', stack: 1260, pos: 'mr', tag: 'Checked', kind: 'muted' },
      ],
    }),
  };

  const RANKS = [
    ['Royal flush', 'A, K, Q, J, 10, all one suit', 'A♠ K♠ Q♠ J♠ 10♠'],
    ['Straight flush', 'Five in a row, all one suit', '9♥ 8♥ 7♥ 6♥ 5♥'],
    ['Four of a kind', 'Four cards of the same rank', 'Q♣ Q♦ Q♥ Q♠ 4♦'],
    ['Full house', 'Three of a kind plus a pair', 'K♠ K♥ K♦ 7♣ 7♠'],
    ['Flush', 'Any five cards of one suit', 'A♦ J♦ 9♦ 6♦ 2♦'],
    ['Straight', 'Five in a row, mixed suits', '10♣ 9♦ 8♠ 7♥ 6♣'],
    ['Three of a kind', 'Three cards of the same rank', '8♠ 8♥ 8♦ K♣ 3♠'],
    ['Two pair', 'Two different pairs', 'J♥ J♣ 4♠ 4♦ A♥'],
    ['Pair', 'Two cards of the same rank', '10♠ 10♥ K♦ 7♣ 2♠'],
    ['High card', 'No match, so the highest card plays', 'A♣ J♦ 8♠ 5♥ 3♣'],
  ];

  const LAST_HAND = [
    ['Preflop', 'Jinhua raised to 60, four players called'],
    ['Flop', 'Marcus bet 120, you called, the rest folded'],
    ['Turn', 'Marcus and you checked'],
    ['River', 'Marcus bet 200, you folded'],
    ['Result', 'Marcus won the 540 pot'],
  ];

  const WORDS = [
    ['Blinds', 'Forced bets two players put in before the cards are dealt, so every hand has a pot.'],
    ['Pot', 'All the chips bet in this hand. The winner takes it.'],
    ['Check', 'Pass without betting. You can only check when nobody has bet.'],
    ['Call', 'Match the current bet to stay in the hand.'],
    ['Raise', 'Bet more than the current bet. Everyone else has to match it or fold.'],
    ['Fold', 'Give up this hand. You lose the chips you already bet.'],
    ['All-in', 'Bet every chip you have.'],
    ['Side pot', 'A second pot for players who bet more than an all-in player could match.'],
    ['Flop, turn, river', 'The shared cards: 3 on the flop, then 1 on the turn and 1 on the river.'],
    ['Dealer button (D)', 'Marks the dealer. It moves one seat left every hand.'],
    ['Buy-in and re-buy', 'The chips you start with, and extra chips you ask the host for when you run low.'],
  ];

  const LOBBY = [
    { name: 'Marcus', status: 'host' },
    { name: 'Jordan', status: 'seated' },
    { name: 'Evan', status: 'seated' },
    { name: 'Thompson', status: 'request' },
    { name: 'Shijun', status: 'request' },
    { name: 'Jinhua', status: 'invited' },
  ];
  const FRIENDS = ['Priya', 'Leo'];

  const POTS = [
    { key: 'main', name: 'Main pot', amount: 1200, eligible: ['Evan', 'Thompson', 'Jinhua'],
      note: 'All three all-in players can win this pot.' },
    { key: 'side', name: 'Side pot 1', amount: 1100, eligible: ['Evan', 'Thompson'],
      note: 'Only Evan and Thompson put in enough to win this pot.' },
  ];
  const UNMATCHED = 1150;
  const DEFAULT_WINNERS = { main: 'Jinhua', side: 'Thompson' };

  const BOARDS = {
    friends: [
      { name: 'Thompson', tier: 'Gold', chips: 2840, up: true },
      { name: 'Evan', tier: 'Silver', chips: 1910 },
      { name: 'Marcus', tier: 'Silver', chips: 620 },
      { name: 'Jordan', tier: 'Bronze II', chips: -310, me: true, up: true },
      { name: 'Shijun', tier: 'Bronze', chips: -880 },
    ],
    beginners: [
      { name: 'Jinhua', tier: 'Bronze I', chips: 420 },
      { name: 'Priya', tier: 'Bronze III', chips: 150 },
      { name: 'Leo', tier: 'Bronze III', chips: -40 },
      { name: 'Jordan', tier: 'Bronze II', chips: -310, me: true, up: true },
      { name: 'Shijun', tier: 'Bronze', chips: -880 },
    ],
  };

  /* ---------- Interaction state ---------- */

  const freshUi = () => ({
    live: PLAYER_HANDS.flop(),
    raise: '',
    raiseFresh: false,
    template: 'casual', levelMin: 20, buyIn: 1000, stakes: 'low',
    admitted: {}, invited: {}, tv: true, startCheck: false,
    guideTab: 'ranks', guideBack: 'P-01',
    account: 1450, dailyClaimed: false, rebuy: 1000, rebuyState: 'none',
    cashierBack: 'P-01',
    hostMoment: 'start', paused: false, endCheck: false,
    winners: { main: null, side: null }, sideForced: false, awarded: false,
    board: 'friends',
    toast: '',
  });
  const ui = freshUi();

  let handTimer = 0;
  let rebuyTimer = 0;
  function reset() {
    clearTimeout(handTimer);
    clearTimeout(rebuyTimer);
    Object.assign(ui, freshUi());
  }

  const round10 = (n) => Math.round(n / 10) * 10;
  function raiseOptions(h) {
    const stack = h.you.stack;
    const sized = [
      { key: 'min', label: 'Min', value: h.toCall ? h.toCall * 2 : h.bb * 2 },
      { key: 'half', label: '½ Pot', value: round10(h.toCall + (h.pot + h.toCall) / 2) },
      { key: 'pot', label: 'Pot', value: h.pot + h.toCall * 2 },
    ].map((o) => ({ ...o, value: Math.min(o.value, stack) }));
    return [...sized, { key: 'allin', label: 'All-in', value: stack }];
  }
  const minRaise = (h) => raiseOptions(h)[0].value;

  /* ---------- Host-side hands ---------- */

  function hostStartHand() {
    const seated = LOBBY.filter((p) => p.status === 'seated' || ui.admitted[p.name]).map((p) => p.name);
    const spots = ['ml', 'tl', 't', 'tr', 'mr'];
    const seats = seated.map((name, i) => ({ name, stack: ui.buyIn, pos: spots[i] }));
    const you = { name: 'Marcus', stack: ui.buyIn };
    let myTag = null;
    seats[0].dealer = true;
    Object.assign(seats[1], { stack: ui.buyIn - 10, tag: 'Blind 10', kind: 'muted' });
    if (seats[2]) Object.assign(seats[2], { stack: ui.buyIn - 20, tag: 'Blind 20', kind: 'muted' });
    else { you.stack -= 20; myTag = { text: 'Blind 20', kind: 'muted' }; }
    const actor = seats[3] || seats[0];
    Object.assign(actor, { tag: 'Thinking', kind: 'act', active: true });
    return {
      level: 1, blinds: '10 / 20', bb: 20, round: 'Preflop', pot: 30, toCall: 20, time: 28,
      waitingFor: actor.name, you, myTag, seats,
    };
  }

  function hostMidHand() {
    const approved = ui.rebuyState === 'approved';
    return {
      level: 5, blinds: '25 / 50', bb: 50, round: 'Flop', pot: 300, toCall: 0, time: 12,
      waitingFor: 'Thompson', you: { name: 'Marcus', stack: 1260 }, myTag: null,
      seats: [
        { name: 'Jordan', stack: 40, pos: 'ml', ...(approved
          ? { tag: 'Approved', kind: 'act' }
          : { tag: 'Sitting out', kind: 'muted', dim: true }) },
        { name: 'Evan', stack: 1700, pos: 'tl', tag: 'Checked', kind: 'muted' },
        { name: 'Thompson', stack: 1150, pos: 't', tag: 'Thinking', kind: 'act', active: true },
        { name: 'Shijun', stack: 640, pos: 'tr' },
        { name: 'Jinhua', stack: 900, pos: 'mr', dealer: true },
      ],
    };
  }

  // Chips each all-in player ends the last hand with, from the winners the host picked on H-04.
  function payouts(winners) {
    const out = { Evan: UNMATCHED, Thompson: 0, Jinhua: 0 };
    POTS.forEach((p) => {
      const winner = winners[p.key];
      if (winner === 'split') p.eligible.forEach((n) => { out[n] += p.amount / p.eligible.length; });
      else if (winner) out[winner] += p.amount;
    });
    return out;
  }

  function showdownHand(settled) {
    const pay = payouts(ui.awarded ? ui.winners : DEFAULT_WINNERS);
    const allIn = (name, put) => {
      if (!settled) return { stack: 0, tag: `All-in ${fmt(put)}`, kind: 'bet' };
      const won = pay[name] - (name === 'Evan' ? UNMATCHED : 0);
      if (won) return { stack: pay[name], tag: `Won ${fmt(won)}`, kind: 'act' };
      return { stack: pay[name], tag: name === 'Evan' ? `${fmt(UNMATCHED)} back` : 'Out', kind: 'muted', dim: name !== 'Evan' };
    };
    return {
      level: 6, blinds: '50 / 100', bb: 100, round: settled ? 'Hand over' : 'Showdown',
      pot: settled ? 0 : 3450, toCall: 0, time: 0, waitingFor: '', handOver: true, showdown: !settled,
      you: { name: 'Marcus', stack: 2510 }, myTag: { text: 'Folded', kind: 'muted' },
      seats: [
        { name: 'Jordan', stack: 1340, pos: 'ml', tag: 'Folded', kind: 'muted', dim: true },
        { name: 'Evan', pos: 'tl', ...allIn('Evan', 2100) },
        { name: 'Thompson', pos: 't', ...allIn('Thompson', 950) },
        { name: 'Shijun', stack: 700, pos: 'tr', tag: 'Folded', kind: 'muted', dim: true },
        { name: 'Jinhua', pos: 'mr', dealer: true, ...allIn('Jinhua', 400) },
      ],
    };
  }

  const hostHand = () => ({
    start: hostStartHand,
    mid: hostMidHand,
    showdown: () => showdownHand(false),
    settled: () => showdownHand(true),
  }[ui.hostMoment]());

  /* ---------- Game screen parts ---------- */

  const CARDS_NOTE = {
    Preflop: 'Cards are dealt at the table',
    Flop: '3 physical cards on the table',
    Turn: '4 physical cards on the table',
    River: '5 physical cards on the table',
    Showdown: 'Players show their cards at the table',
  };

  const seatHtml = (s) => `
    <div class="seat seat-${s.pos}${s.dim ? ' is-dim' : ''}${s.active ? ' is-active' : ''}">
      ${s.dealer ? '<span class="dealer" aria-label="Dealer">D</span>' : ''}
      <div class="seat-top">${avatar(s.name, 'sm')}<span class="seat-name">${s.name}</span></div>
      <div class="seat-stack num">${fmt(s.stack)}</div>
      <span class="tag ${s.tag ? `tag-${s.kind}` : 'tag-none'}">${s.tag || '-'}</span>
    </div>`;

  const tableHtml = (h, compact) => `
    <div class="table${compact ? ' compact' : ''}">
      <div class="felt"></div>
      <div class="pot">
        <div class="round-chip">${h.round}</div>
        <div class="label">Pot</div>
        <div class="pot-amt num${h.pot >= 1000 ? ' long' : ''}">${chipIcon()}${fmt(h.pot)}</div>
      </div>
      ${h.seats.map(seatHtml).join('')}
    </div>
    ${CARDS_NOTE[h.round] ? `<div class="cards-note">${icon('layers')}${CARDS_NOTE[h.round]}</div>` : ''}`;

  const statusHtml = (text) => `
    <div class="turn is-waiting"><div class="turn-row"><span class="turn-pill">${icon('flag')}${text}</span></div></div>`;

  function turnHtml(h) {
    if (h.showdown) return statusHtml('Showdown · award the pots');
    if (h.handOver) return statusHtml('Hand over');
    return `
    <div class="turn${h.waitingFor ? ' is-waiting' : ''}">
      <div class="turn-row">
        <span class="turn-pill">${icon('clock')}${h.waitingFor ? `${h.waitingFor}'s turn` : 'Your turn'}</span>
        <span class="turn-time num">${clock(h.time)}</span>
      </div>
      <div class="timebar"><i style="width:${percent(h.time, 30)}%"></i></div>
    </div>`;
  }

  const youHtml = (h) => `
    <div class="you">
      <div>
        <div class="label">Your chips${h.myTag ? `<span class="tag tag-${h.myTag.kind}">${h.myTag.text}</span>` : ''}</div>
        <div class="you-num num">${fmt(h.you.stack)}</div>
      </div>
      <div class="you-call"><div class="label">To call</div><div class="you-num num">${fmt(h.toCall)}</div></div>
    </div>`;

  const canAct = (h) => !h.waitingFor && !h.handOver && !h.sittingOut;

  const actionsHtml = (h) => {
    const off = canAct(h) ? '' : ' disabled';
    return `
    <div class="actions">
      <button class="btn btn-ghost fold" data-act="fold"${off}>Fold</button>
      <button class="btn btn-primary call" data-act="call"${off}>${h.toCall ? `Call ${fmt(h.toCall)}` : 'Check'}</button>
      <button class="btn btn-raise raise" data-go="P-03"${off}>Raise</button>
    </div>`;
  };

  function gameScreen(h, opts = {}) {
    return `
    <div class="screen game${opts.compact ? ' compact' : ''}">
      <div class="topbar">
        <div><div class="label">Blinds · Level ${h.level}</div><div class="blinds-val num">${h.blinds}</div></div>
        <div class="topbar-actions">
          <button class="chip-btn" data-go="P-02">${icon('help')}Guide</button>
          ${opts.noCashier ? '' : `<button class="chip-btn" data-go="P-05">${icon('card')}Cashier</button>`}
        </div>
      </div>
      ${opts.top || ''}
      ${tableHtml(h, opts.compact)}
      <div class="spacer"></div>
      ${turnHtml(h)}
      ${youHtml(h)}
      ${actionsHtml(h)}
    </div>`;
  }

  const sheetTimerHtml = (h, used) => {
    const left = Math.max(h.time - used, 0);
    const who = h.handOver ? 'Hand over' : h.waitingFor ? `${h.waitingFor}'s turn` : 'Still your turn';
    return `
    <div class="sheet-timer">
      <span>${icon('clock')}${who}</span><b class="num">${clock(left)}</b>
      <div class="timebar"><i style="width:${percent(left, 30)}%"></i></div>
    </div>`;
  };

  /* ---------- Simulated table: the other phones answer after a short pause ---------- */

  function setSeat(name, patch) {
    const seat = ui.live.seats.find((s) => s.name === name);
    if (seat) Object.assign(seat, patch);
  }

  function playerActs(kind, amount = 0) {
    const h = ui.live;
    const paid = { call: h.toCall, raise: amount, allin: h.you.stack }[kind] || 0;
    h.you.stack -= paid;
    h.pot += paid;
    h.myTag = {
      fold: { text: 'Folded', kind: 'muted' },
      check: { text: 'Checked', kind: 'muted' },
      call: { text: `Called ${fmt(paid)}`, kind: 'muted' },
      raise: { text: `Raised to ${fmt(paid)}`, kind: 'bet' },
      allin: { text: `All-in ${fmt(paid)}`, kind: 'bet' },
    }[kind];
    h.toCall = 0;
    if (kind !== 'fold') {
      h.seats.forEach((s) => {
        if (s.name !== 'Marcus' && !s.dim) Object.assign(s, { tag: 'Folded', kind: 'muted', dim: true });
      });
    }
    h.waitingFor = 'Marcus';
    setSeat('Marcus', { tag: 'Thinking', kind: 'act', active: true });
    clearTimeout(handTimer);
    handTimer = setTimeout(() => marcusActs(kind), 2200);
  }

  function marcusActs(kind) {
    const h = ui.live;
    setSeat('Marcus', { active: false });
    if (kind === 'fold') {
      endHand(`Marcus won the ${fmt(h.pot)} pot`, 0);
      return;
    }
    if (kind === 'raise' || kind === 'allin') {
      setSeat('Marcus', { tag: 'Folded', kind: 'muted', dim: true });
      endHand(`Marcus folded. You won ${fmt(h.pot)} chips`, h.pot);
      return;
    }
    if (h.round === 'River') {
      endHand(`Showdown: Marcus gave you the ${fmt(h.pot)} pot`, h.pot);
      return;
    }
    const toRiver = h.round === 'Turn';
    const bet = toRiver ? h.bb * 5 : 0;
    Object.assign(h, { round: toRiver ? 'River' : 'Turn', toCall: bet, pot: h.pot + bet, time: 28, waitingFor: '', myTag: null });
    const marcus = h.seats.find((s) => s.name === 'Marcus');
    if (bet) Object.assign(marcus, { stack: marcus.stack - bet, tag: `Bet ${fmt(bet)}`, kind: 'bet' });
    else Object.assign(marcus, { tag: 'Checked', kind: 'muted' });
    toast(bet ? `River card is out. Marcus bet ${fmt(bet)}.` : 'Turn card is out. Marcus checked.');
    render();
  }

  function endHand(message, won) {
    const h = ui.live;
    h.you.stack += won;
    Object.assign(h, { handOver: true, waitingFor: '', round: 'Hand over', toCall: 0, pot: 0 });
    if (won) h.myTag = { text: `Won ${fmt(won)}`, kind: 'act' };
    toast(message);
    render();
    clearTimeout(handTimer);
    handTimer = setTimeout(() => {
      ui.live = freshHand(h.you.stack, h.level, h.blinds, h.bb);
      toast('New hand. Your turn.');
      render();
    }, 2800);
  }

  // Stands in for Marcus's phone: he approves, and the chips land when the current hand ends.
  function hostApproves(byHost) {
    if (ui.rebuyState !== 'pending') return;
    clearTimeout(rebuyTimer);
    ui.rebuyState = 'approved';
    toast(byHost ? `Jordan gets ${fmt(ui.rebuy)} chips after this hand` : 'Marcus approved your re-buy');
    render();
    if (!byHost) rebuyTimer = setTimeout(chipsArrive, 4500);
  }

  function chipsArrive() {
    if (ui.rebuyState !== 'approved') return;
    const h = ui.live;
    clearTimeout(handTimer);
    ui.account -= ui.rebuy;
    ui.rebuyState = 'none';
    ui.live = freshHand(h.you.stack + ui.rebuy, h.level, h.blinds, h.bb);
    toast(`${fmt(ui.rebuy)} chips added. You're back in.`);
    render();
  }

  /* ---------- S-01 Home ---------- */

  const home = () => `
    <div class="screen">
      <div class="topbar"><div class="brand">${chipIcon()}PokerNet</div>${avatar('Jordan', 'lg')}</div>
      <h1 class="title">Hi, Jordan</h1>
      <div class="card chips-card">
        <div><div class="label">Your chips</div><div class="big num">${fmt(ui.account)}</div></div>
        <button class="link" data-go="P-05">Cashier${icon('chevron-right')}</button>
        <div class="daily">${icon('gift')}${ui.dailyClaimed ? 'Daily chips claimed today' : 'Daily chips ready · <b>+500</b>'}</div>
      </div>
      <div class="card invite">
        <div class="label">Tonight · 7:00 PM</div>
        <div class="invite-title">Friday game at Marcus's</div>
        <div class="muted">Low stakes · 1,000 buy-in · 4 friends joined</div>
        <button class="btn btn-primary btn-block" data-go="P-01">Join table</button>
      </div>
      <div class="row2">
        <button class="tile" data-go="H-01">${icon('users')}<b>Host a game</b><span>Set blinds and buy-in, invite friends</span></button>
        <button class="tile" data-go="P-01">${icon('link')}<b>Join with code</b><span>Enter the code your host shared</span></button>
      </div>
      <button class="card rank-row" data-go="P-06">${icon('trending-up')}<span><b>Bronze II</b> · #4 among friends</span>${icon('chevron-right')}</button>
    </div>`;

  /* ---------- H-01 Create Table ---------- */

  const TEMPLATES = [['casual', 'Casual', '4 hours'], ['turbo', 'Turbo', '2 hours'], ['custom', 'Custom', 'Your levels']];
  const STAKES = [['low', 'Low'], ['mid', 'Mid'], ['high', 'High']];
  const STAKES_HELP = {
    low: 'Good for new players. Daily free chips can be used.',
    mid: 'Earned chips only.',
    high: 'Earned chips only, Silver rank or higher.',
  };
  const stepper = (key, value, label) => `
    <div class="stepper">
      <button class="step" data-act="${key}-dec" aria-label="Decrease ${label}">${icon('minus')}</button>
      <span class="step-val num">${value}</span>
      <button class="step" data-act="${key}-inc" aria-label="Increase ${label}">${icon('plus')}</button>
    </div>`;

  const createTable = () => `
    <div class="screen">
      <div class="topbar"><button class="back" data-go="S-01">${icon('chevron-left')}Home</button></div>
      <h1 class="title">New table</h1>
      <section class="field">
        <div class="label">Blind structure</div>
        <div class="opts">${TEMPLATES.map(([key, name, sub]) => `
          <button class="opt${ui.template === key ? ' on' : ''}" data-act="tpl" data-val="${key}" aria-pressed="${ui.template === key}">
            <b>${name}</b><span>${sub}</span>${ui.template === key ? `<i class="opt-check">${icon('check')}</i>` : ''}
          </button>`).join('')}
        </div>
        <div class="stepper-row"><span>Level length</span>${stepper('level', `${ui.levelMin} min`, 'level length')}</div>
        <p class="hint">Blinds start at 10 / 20 and go up every ${ui.levelMin} minutes.</p>
      </section>
      <section class="field">
        <div class="label">Buy-in</div>
        <div class="stepper-row"><span>Chips per player</span>${stepper('buyin', fmt(ui.buyIn), 'buy-in')}</div>
      </section>
      <section class="field">
        <div class="label">Stakes</div>
        <div class="segmented">${STAKES.map(([key, name]) => `
          <button class="seg${ui.stakes === key ? ' on' : ''}" data-act="stakes" data-val="${key}" aria-pressed="${ui.stakes === key}">${ui.stakes === key ? icon('check') : ''}${name}</button>`).join('')}
        </div>
        <p class="hint">${STAKES_HELP[ui.stakes]}</p>
      </section>
      <div class="spacer"></div>
      <button class="btn btn-primary btn-block" data-go="H-02">Create table</button>
    </div>`;

  /* ---------- H-02 Lobby & Invite ---------- */

  const isSeated = (p) => p.status === 'host' || p.status === 'seated' || ui.admitted[p.name];
  const waitingPlayers = () => LOBBY.filter((p) => p.status === 'request' && !ui.admitted[p.name]).map((p) => p.name);

  function lobby() {
    const count = LOBBY.filter(isSeated).length;
    const waiting = waitingPlayers();
    const status = (p) => {
      if (p.status === 'host') return `<span class="p-status">Host · ${fmt(ui.buyIn)}</span>`;
      if (isSeated(p)) return `<span class="p-status">${icon('check')}Seated · ${fmt(ui.buyIn)}</span>`;
      if (p.status === 'request') return `<button class="chip-btn blue" data-act="admit" data-name="${p.name}">Let in</button>`;
      return '<span class="p-status">Invited · not joined</span>';
    };
    const friendRow = (name) => `
      <div class="p-row">${avatar(name)}<span class="p-name">${name}</span>${ui.invited[name]
        ? '<span class="p-status">Invited · not joined</span>'
        : `<button class="chip-btn blue" data-act="invite" data-name="${name}">${icon('user-plus')}Invite</button>`}</div>`;
    const check = !ui.startCheck ? '' : `
      <div class="backdrop" data-act="close-start-check"></div>
      <section class="sheet" aria-label="Players still waiting">
        <div class="grabber"></div>
        <div class="sheet-head">
          <h2 class="sheet-title">${waiting.length} ${waiting.length === 1 ? 'player is' : 'players are'} still waiting</h2>
          <button class="icon-btn" data-act="close-start-check" aria-label="Close">${icon('x')}</button>
        </div>
        <p class="muted">${listNames(waiting)} asked to join. Let them in before you start?</p>
        <button class="btn btn-primary btn-block" data-act="admit-all-start">Let them in and start</button>
        <button class="btn btn-ghost btn-block" data-act="start-anyway">Start without them</button>
      </section>`;
    return `
    <div class="screen">
      <div class="topbar"><button class="back" data-go="H-01">${icon('chevron-left')}Edit table</button></div>
      <h1 class="title">Friday game</h1>
      <p class="subtitle">${STAKES.find(([k]) => k === ui.stakes)[1]} stakes · ${fmt(ui.buyIn)} buy-in · ${ui.levelMin}-min levels</p>
      <div class="scroll-area">
        <div class="card">
          <div class="label">Invite code</div>
          <div class="code num">K7Q·4M2</div>
          <div class="invite-link">pokernet.app/j/K7Q4M2</div>
          <div class="row2 invite-actions">
            <button class="btn btn-ghost sm" data-act="copy">${icon('copy')}Copy link</button>
            <button class="btn btn-primary sm" data-act="share">${icon('share')}Share to chat</button>
          </div>
        </div>
        <div class="label section-label">Players · ${count} seated</div>
        <div class="card list">${LOBBY.map((p) => `
          <div class="p-row">${avatar(p.name)}<span class="p-name">${p.name}</span>${status(p)}</div>`).join('')}
        </div>
        <div class="label section-label">Invite friends on PokerNet</div>
        <div class="card list">${FRIENDS.map(friendRow).join('')}</div>
        <div class="card toggle-row">
          ${icon('monitor')}<span><b>Show table on TV</b><small>Pot, blinds, and timer for the room</small></span>
          <button class="switch${ui.tv ? ' on' : ''}" data-act="tv" role="switch" aria-checked="${ui.tv}" aria-label="Show table on TV"></button>
        </div>
      </div>
      <button class="btn btn-primary btn-block" data-act="start-game"${count < 2 ? ' disabled' : ''}>Start game · ${count} players</button>
    </div>${check}`;
  }

  /* ---------- P-01 Game Screen ---------- */

  function rebuyBanner() {
    const amt = `<b class="num">${fmt(ui.rebuy)}</b>`;
    if (ui.rebuyState === 'pending') {
      return `<div class="banner">${icon('clock')}<span>Re-buy requested · waiting for Marcus to approve ${amt} chips</span>
        <button data-act="cancel-rebuy">Cancel</button></div>`;
    }
    if (ui.rebuyState === 'approved') {
      return `<div class="banner">${icon('check')}<span>Marcus approved your re-buy · ${amt} chips join your stack when this hand ends</span></div>`;
    }
    if (ui.rebuyState === 'denied') {
      return `<div class="banner warn">${icon('alert')}<span>Marcus denied your re-buy</span>
        <button data-act="dismiss-rebuy">OK</button></div>`;
    }
    return '';
  }

  const sitOutBanner = (h) => (h.sittingOut && ui.rebuyState === 'none' ? `
    <div class="banner warn">${icon('alert')}<span>You have <b class="num">${fmt(h.you.stack)}</b> chips, less than the ${fmt(h.bb)} big blind, so you're sitting out.</span>
      <button data-go="P-05">Cashier</button></div>` : '');

  const playerTurn = () => gameScreen(ui.live, { top: sitOutBanner(ui.live) + rebuyBanner() });

  /* ---------- P-02 Poker Guide ---------- */

  const card = (c) => {
    const suit = c.slice(-1);
    const red = suit === '♥' || suit === '♦';
    return `<span class="pc${red ? ' red' : ''}"><b>${c.slice(0, -1)}</b><i>${suit}</i></span>`;
  };
  const ranksHtml = () => `
    <ol class="ranks">${RANKS.map(([name, desc, cards], i) => `
      <li class="rank"><span class="rank-n">${i + 1}</span>
        <div><div class="rank-name">${name}</div><div class="rank-desc">${desc}</div></div>
        <div class="cards" aria-hidden="true">${cards.split(' ').map(card).join('')}</div>
      </li>`).join('')}
    </ol>`;
  const lastHandHtml = () => `
    <ol class="ranks">${LAST_HAND.map(([street, text]) => `
      <li class="rank log-row"><span class="label">${street}</span><span>${text}</span></li>`).join('')}
    </ol>`;
  const wordsHtml = () => `
    <dl class="words">${WORDS.map(([term, def]) => `
      <div class="word"><dt>${term}</dt><dd>${def}</dd></div>`).join('')}
    </dl>`;

  function guide() {
    const fromHost = ui.guideBack === 'H-03';
    const h = fromHost ? hostHand() : ui.live;
    const tab = (key, label) =>
      `<button class="seg${ui.guideTab === key ? ' on' : ''}" data-act="tab" data-val="${key}" role="tab" aria-selected="${ui.guideTab === key}">${label}</button>`;
    const body = { ranks: ranksHtml, last: lastHandHtml, words: wordsHtml }[ui.guideTab]();
    return `${fromHost ? hostGame() : playerTurn()}
    <div class="backdrop" data-go="${ui.guideBack}"></div>
    <section class="sheet" aria-label="Poker guide">
      <div class="grabber"></div>
      <div class="sheet-head">
        <h2 class="sheet-title">Poker guide</h2>
        <button class="icon-btn" data-go="${ui.guideBack}" aria-label="Close guide">${icon('x')}</button>
      </div>
      ${sheetTimerHtml(h, fromHost ? 2 : 5)}
      <div class="segmented" role="tablist">${tab('ranks', 'Hand rankings')}${tab('last', 'Last hand')}${tab('words', 'Poker words')}</div>
      ${body}
    </section>`;
  }

  /* ---------- P-03 Raise Panel ---------- */

  const contextHtml = (h) => `
    <div class="context">
      <span>Pot <b class="num">${fmt(h.pot)}</b></span>
      <span>To call <b class="num">${fmt(h.toCall)}</b></span>
      <span>Your chips <b class="num">${fmt(h.you.stack)}</b></span>
    </div>`;

  function readoutHtml(h, amt) {
    const stack = h.you.stack;
    const share = percent(amt, stack);
    const warn = (text) => `<span class="amount-note warn">${icon('alert')}${text}</span>`;
    let note;
    if (!amt) note = '<span class="amount-note">Type an amount or pick a preset</span>';
    else if (amt > stack) note = warn(`You only have ${fmt(stack)}`);
    else if (amt < minRaise(h)) note = warn(`The minimum raise is ${fmt(minRaise(h))}`);
    else if (share >= 50) note = warn(`That's ${share}% of your chips`);
    else note = `<span class="amount-note">${share}% of your chips</span>`;
    return `<div class="amount-block"><div class="label">Raise to</div><div class="amount num">${amt ? fmt(amt) : '—'}</div>${note}</div>`;
  }

  const presetsHtml = (h, amt, allInOn = false) => raiseOptions(h).map((o) => {
    const on = o.key === 'allin' ? allInOn : !allInOn && o.value === amt;
    return `<button class="preset${o.key === 'allin' ? ' allin' : ''}${on ? ' on' : ''}" data-act="preset" data-key="${o.key}" data-val="${o.value}" aria-pressed="${on}">
      <b>${o.label}</b><span class="num">${fmt(o.value)}</span></button>`;
  }).join('');

  function sliderHtml(h, amt) {
    const min = minRaise(h);
    const max = h.you.stack;
    const value = Math.min(Math.max(amt || min, min), max);
    return `
    <div>
      <input class="slider" type="range" min="${min}" max="${max}" step="10" value="${value}"
        style="--fill:${percent(value - min, max - min)}%" aria-label="Raise amount">
      <div class="slider-ends num"><span>${fmt(min)}</span><span>${fmt(max)}</span></div>
    </div>`;
  }

  function confirmHtml(h, amt) {
    if (amt === h.you.stack) {
      return '<button class="btn btn-raise btn-block" data-go="P-04">All-in · hold to confirm</button>';
    }
    const ok = amt >= minRaise(h) && amt < h.you.stack;
    return `<button class="btn btn-raise btn-block" data-act="confirm-raise"${ok ? '' : ' disabled'}>${ok ? `Raise to ${fmt(amt)} chips` : 'Raise'}</button>`;
  }

  const sheetHead = (title) => `
    <div class="grabber"></div>
    <div class="sheet-head">
      <h2 class="sheet-title">${title}</h2>
      <button class="icon-btn" data-act="cancel-raise" aria-label="Cancel raise">${icon('x')}</button>
    </div>`;

  function raisePanel() {
    const h = ui.live;
    const amt = Number(ui.raise || 0);
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
      .map((k) => `<button class="key" data-act="key" data-val="${k}">${k}</button>`).join('');
    return `${gameScreen(h)}
    <div class="backdrop" data-act="cancel-raise"></div>
    <section class="sheet" aria-label="Raise">
      ${sheetHead('Raise')}
      ${sheetTimerHtml(h, 4)}
      ${contextHtml(h)}
      <div data-ref="readout">${readoutHtml(h, amt)}</div>
      <div class="presets" data-ref="presets">${presetsHtml(h, amt)}</div>
      ${sliderHtml(h, amt)}
      <div class="keypad">${keys}
        <button class="key fn" data-act="clear">Clear</button>
        <button class="key" data-act="key" data-val="0">0</button>
        <button class="key fn" data-act="del" aria-label="Delete last digit">${icon('delete')}</button>
      </div>
      <div data-ref="confirm">${confirmHtml(h, amt)}</div>
    </section>`;
  }

  function updateRaise() {
    const h = ui.live;
    const amt = Number(ui.raise || 0);
    const part = (ref) => app.querySelector(`[data-ref="${ref}"]`);
    part('readout').innerHTML = readoutHtml(h, amt);
    part('presets').innerHTML = presetsHtml(h, amt);
    part('confirm').innerHTML = confirmHtml(h, amt);
    const min = minRaise(h);
    app.querySelector('.slider').style.setProperty('--fill', `${percent(amt - min, h.you.stack - min)}%`);
  }

  /* ---------- P-04 All-In Hold ---------- */

  const RING = 389.56;
  function allIn() {
    const h = ui.live;
    const ring = SHOT ? ` style="stroke-dashoffset:${(RING * 0.35).toFixed(1)}"` : '';
    return `${gameScreen(h)}
    <div class="backdrop" data-act="cancel-raise"></div>
    <section class="sheet" aria-label="All-in">
      ${sheetHead('Raise')}
      ${sheetTimerHtml(h, 6)}
      ${contextHtml(h)}
      <div class="amount-block">
        <div class="label">All-in</div>
        <div class="amount num">${fmt(h.you.stack)}</div>
        <span class="amount-note warn">${icon('alert')}This is all of your chips. It can't be undone.</span>
      </div>
      <div class="presets">${presetsHtml(h, -1, true)}</div>
      <div class="hold-wrap">
        <button class="hold" data-hold aria-label="Press and hold for one second to go all-in">
          <svg class="ring" viewBox="0 0 148 148" aria-hidden="true">
            <circle class="ring-bg" cx="74" cy="74" r="62"/><circle class="ring-fg" cx="74" cy="74" r="62"${ring}/>
          </svg>
          <span class="hold-text"><b>${SHOT ? 'Holding…' : 'Hold'}</b><small>to go all-in</small></span>
        </button>
        <div class="hold-help">Hold for 1 second. Let go to cancel.</div>
      </div>
      <button class="btn btn-ghost btn-block" data-go="P-03">Choose a smaller amount</button>
    </section>`;
  }

  /* ---------- P-05 Cashier ---------- */

  function cashier() {
    const back = ui.cashierBack;
    const short = ui.rebuy > ui.account;
    const busy = ui.rebuyState === 'pending' || ui.rebuyState === 'approved';
    const label = { pending: 'Re-buy requested', approved: 'Re-buy approved' }[ui.rebuyState]
      || (short ? 'Not enough chips in your account' : `Request ${fmt(ui.rebuy)} chips`);
    const amounts = [500, 1000, 1500].map((v) => `
      <button class="seg${ui.rebuy === v ? ' on' : ''}" data-act="rebuy-amt" data-val="${v}" aria-pressed="${ui.rebuy === v}">
        ${ui.rebuy === v ? icon('check') : ''}<span class="num">${fmt(v)}</span></button>`).join('');
    return `
    <div class="screen">
      <div class="topbar"><button class="back" data-go="${back}">${icon('chevron-left')}${back === 'S-01' ? 'Home' : 'Table'}</button></div>
      <h1 class="title">Cashier</h1>
      <p class="subtitle">Get more chips here, away from the betting buttons.</p>
      <div class="card balances">
        <div><div class="label">At this table</div><div class="big num">${fmt(ui.live.you.stack)}</div></div>
        <div><div class="label">In your account</div><div class="big num">${fmt(ui.account)}</div></div>
      </div>
      <div class="card">
        <div class="card-head">${icon('gift')}<b>Daily chips</b><span class="pill num">+500</span></div>
        <p class="muted">Free once a day for low-stakes tables. They go into your account.<br><span class="ok-line">${icon('check')}This table is low stakes</span></p>
        ${ui.dailyClaimed
          ? `<div class="done">${icon('check')}Claimed today · next in 14 h</div>`
          : '<button class="btn btn-outline btn-block sm" data-act="claim">Claim 500 chips</button>'}
      </div>
      <div class="card">
        <div class="card-head">${icon('rotate-ccw')}<b>Re-buy</b></div>
        <p class="muted">Comes out of your account. Marcus (host) adds it when this hand ends, so you won't miss a turn.</p>
        <div class="segmented">${amounts}</div>
      </div>
      <div class="spacer"></div>
      <button class="btn btn-primary btn-block" data-act="request-rebuy"${busy || short ? ' disabled' : ''}>${label}</button>
    </div>`;
  }

  /* ---------- H-03 Host Game View ---------- */

  function hostGame() {
    const h = hostHand();
    const hint = {
      showdown: `<div class="host-hint">${icon('alert')}<span>3 players are all-in. Check their cards on the table, then award the pots.</span></div>`,
      settled: `<div class="host-hint">${icon('check')}<span>Pots awarded. End the game when everyone is done.</span></div>`,
    }[ui.hostMoment] || '';
    const panel = `
      <div class="card host-panel">
        <div class="host-row">
          <span class="host-badge">Host</span>
          <span class="host-next">Next level ${ui.paused ? '<b>paused</b>' : 'in <b class="num">6:42</b>'}</span>
          <button class="chip-btn" data-act="pause">${icon(ui.paused ? 'play' : 'pause')}${ui.paused ? 'Resume' : 'Pause'}</button>
        </div>
        <div class="host-tools">
          <button class="chip-btn${ui.hostMoment === 'showdown' ? ' blue' : ''}" data-go="H-04">${icon('layers')}Award pots</button>
          <button class="chip-btn${ui.hostMoment === 'settled' ? ' blue' : ''}" data-act="end-game">${icon('flag')}End game</button>
        </div>
        ${hint}
      </div>`;
    const request = ui.rebuyState !== 'pending' ? '' : `
      <div class="card request">
        <div class="request-text">${avatar('Jordan')}<span><b>Jordan</b> asks for a <b class="num">${fmt(ui.rebuy)}</b>-chip re-buy<small>Chips are added when this hand ends</small></span></div>
        <div class="request-actions">
          <button class="btn btn-ghost sm" data-act="deny">Deny</button>
          <button class="btn btn-primary sm" data-act="approve">Approve</button>
        </div>
      </div>`;
    const endCheck = !ui.endCheck ? '' : `
      <div class="backdrop" data-act="close-end-check"></div>
      <section class="sheet" aria-label="Award the pots first">
        <div class="grabber"></div>
        <div class="sheet-head">
          <h2 class="sheet-title">Award the pots first</h2>
          <button class="icon-btn" data-act="close-end-check" aria-label="Close">${icon('x')}</button>
        </div>
        <p class="muted">Evan, Thompson, and Jinhua are still all-in. Award their pots before you end the game so the final results add up.</p>
        <button class="btn btn-primary btn-block" data-act="end-check-award">Award pots</button>
        <button class="btn btn-ghost btn-block" data-act="close-end-check">Back to the table</button>
      </section>`;
    return gameScreen(h, { top: panel + request, compact: true, noCashier: true }) + endCheck;
  }

  /* ---------- H-04 Award Pots ---------- */

  // The main-pot winner has the best hand of all three, so if they are in the side pot they win it too.
  function sideForcedBy() {
    const main = ui.winners.main;
    return main && main !== 'split' && POTS[1].eligible.includes(main) ? main : null;
  }

  const potCard = (p) => {
    const forced = p.key === 'side' ? sideForcedBy() : null;
    const choice = (name, label) => {
      const on = ui.winners[p.key] === name;
      const off = forced && name !== forced ? ' disabled' : '';
      return `<button class="winner${name === 'split' ? ' split' : ''}${on ? ' on' : ''}" data-act="win" data-pot="${p.key}" data-name="${name}" aria-pressed="${on}"${off}>
        ${name === 'split' ? '' : avatar(name, 'sm')}<span>${label}</span>${on ? `<span class="win-flag">${icon('check')}Won</span>` : ''}</button>`;
    };
    const note = forced
      ? `${forced} won the main pot with the best hand, so ${forced} wins this pot too.`
      : p.note;
    return `
    <div class="card">
      <div class="pot-head"><span class="label">${p.name}</span><span class="pot-val num">${fmt(p.amount)}</span></div>
      <p class="muted${forced ? ' forced' : ''}">${note}</p>
      <div class="winners">${p.eligible.map((n) => choice(n, n)).join('')}${choice('split', 'Split')}</div>
    </div>`;
  };

  const awardPots = () => `
    <div class="screen">
      <div class="topbar"><button class="back" data-go="H-03">${icon('chevron-left')}Table</button></div>
      <h1 class="title">Award pots</h1>
      <p class="subtitle">3 players all-in. Check the cards on the table, then tap who won each pot.</p>
      ${POTS.map(potCard).join('')}
      <div class="card returned">${icon('corner-up-left')}
        <div><b class="num">${fmt(UNMATCHED)}</b> goes back to Evan<p class="muted">Nobody matched this part of his bet.</p></div>
      </div>
      <div class="spacer"></div>
      <button class="btn btn-primary btn-block" data-act="award"${ui.winners.main && ui.winners.side ? '' : ' disabled'}>Award pots</button>
    </div>`;

  /* ---------- H-05 Final Results ---------- */

  function results() {
    const pay = payouts(ui.awarded ? ui.winners : DEFAULT_WINNERS);
    return [
      ['Marcus', 1000, 2510], ['Jinhua', 1000, pay.Jinhua], ['Thompson', 1000, pay.Thompson],
      ['Shijun', 1000, 700], ['Jordan', 2000, 1340], ['Evan', 2000, pay.Evan],
    ];
  }

  function finalResults() {
    const list = results();
    const rows = list.map(([name, chipsIn, chipsOut]) => {
      const net = chipsOut - chipsIn;
      return `
      <div class="r-row">
        <span class="r-name">${avatar(name, 'sm')}${name}</span>
        <span class="num">${fmt(chipsIn)}</span><span class="num">${fmt(chipsOut)}</span>
        <span class="num net ${net >= 0 ? 'up' : 'down'}">${icon(net >= 0 ? 'arrow-up' : 'arrow-down')}${signed(net)}</span>
      </div>`;
    }).join('');
    const totalIn = list.reduce((sum, r) => sum + r[1], 0);
    const totalOut = list.reduce((sum, r) => sum + r[2], 0);
    return `
    <div class="screen">
      <div class="topbar"><button class="back" data-go="H-03">${icon('chevron-left')}Table</button></div>
      <h1 class="title">Final results</h1>
      <p class="subtitle">Friday game · 4 h 52 min · 6 players</p>
      <div class="card results">
        <div class="r-head"><span>Player</span><span>In</span><span>Out</span><span>Net</span></div>
        ${rows}
        <div class="r-total"><span>Total</span><span class="num">${fmt(totalIn)}</span><span class="num">${fmt(totalOut)}</span><span class="num">${signed(totalOut - totalIn) || 0}</span></div>
      </div>
      <div class="balanced">${icon('check')}${totalIn === totalOut ? 'Balanced: chips in match chips out' : 'Totals do not match'}</div>
      <div class="spacer"></div>
      <button class="btn btn-primary btn-block" data-act="publish">Publish results</button>
      <p class="fine">Sends every player their result and updates the friends leaderboard.</p>
    </div>`;
  }

  /* ---------- P-06 Results & Progress ---------- */

  function progress() {
    const tab = (key, label) =>
      `<button class="seg${ui.board === key ? ' on' : ''}" data-act="board" data-val="${key}" role="tab" aria-selected="${ui.board === key}">${label}</button>`;
    const rows = BOARDS[ui.board].map((p, i) => `
      <div class="board-row${p.me ? ' me' : ''}">
        <span class="board-pos num">${i + 1}</span>${avatar(p.name, 'sm')}
        <span class="board-name">${p.me ? 'You' : p.name}<small>${p.tier}</small>${p.up ? `<span class="up-tag">${icon('arrow-up')}Up</span>` : ''}</span>
        <span class="board-chips num">${signed(p.chips)}</span>
      </div>`).join('');
    return `
    <div class="screen">
      <div class="topbar"><button class="back" data-go="S-01">${icon('home')}Home</button></div>
      <h1 class="title">Game over</h1>
      <p class="subtitle">Friday game at Marcus's</p>
      <div class="card">
        <div class="label">Your night</div>
        <div class="night-net down num">${icon('arrow-down')}${signed(-660)}<small>chips</small></div>
        <div class="muted">Bought in 2,000 · finished with 1,340 · ranked up to Bronze II</div>
      </div>
      <div class="card badge-card">
        <span class="badge-ico">${icon('award')}</span>
        <div><div class="label">New badge</div><b>Learn all poker hands</b><p class="muted">You opened every hand in the poker guide.</p></div>
      </div>
      <div class="card board">
        <div class="segmented" role="tablist">${tab('friends', 'Friends')}${tab('beginners', 'Beginners')}</div>
        <div>${rows}</div>
      </div>
    </div>`;
  }

  /* ---------- Screen registry ---------- */

  const SCREENS = [
    { id: 'S-01', title: 'Home', task: 'Start of the app', role: 'Player and host', render: home },
    { id: 'H-01', title: 'Create Table', task: 'Task 1 · Set up a game night', role: 'Host', render: createTable },
    {
      id: 'H-02', title: 'Lobby & Invite', task: 'Task 1 · Set up a game night', role: 'Host', render: lobby,
      enter: () => { ui.startCheck = false; },
    },
    {
      id: 'P-01', title: 'Game Screen', task: 'Task 2 · Read the game mid-hand', role: 'Player', render: playerTurn,
      init: () => { ui.live = PLAYER_HANDS.flop(); },
      enter: () => {
        if (currentId() !== 'S-01') return;
        clearTimeout(handTimer);
        ui.live = PLAYER_HANDS.flop();
      },
    },
    {
      id: 'P-02', title: 'Poker Guide', task: 'Task 2 · Read the game mid-hand', role: 'Player', render: guide,
      init: () => { ui.live = PLAYER_HANDS.flop(); },
      enter: () => { ui.guideBack = currentId() === 'H-03' ? 'H-03' : 'P-01'; ui.guideTab = 'ranks'; },
    },
    {
      id: 'P-03', title: 'Raise Panel', task: 'Task 3 · Make a large raise safely', role: 'Player', render: raisePanel,
      init: () => { ui.live = PLAYER_HANDS.turn(); ui.raise = '1200'; },
      enter: () => {
        if (!ui.raise || Number(ui.raise) >= ui.live.you.stack) {
          ui.raise = String(minRaise(ui.live));
          ui.raiseFresh = true;
        }
      },
    },
    {
      id: 'P-04', title: 'All-In Hold to Confirm', task: 'Task 3 · Make a large raise safely', role: 'Player', render: allIn,
      init: () => { ui.live = PLAYER_HANDS.turn(); },
    },
    {
      id: 'P-05', title: 'Cashier', task: 'Task 4 · Get chips and request a re-buy', role: 'Player', render: cashier,
      init: () => { ui.live = PLAYER_HANDS.low(); },
      enter: () => { ui.cashierBack = currentId() === 'S-01' ? 'S-01' : 'P-01'; },
    },
    {
      id: 'H-03', title: 'Host Game View', task: 'Task 4 · Get chips and request a re-buy', role: 'Host', render: hostGame,
      init: () => { ui.hostMoment = 'mid'; ui.rebuyState = 'pending'; },
      enter: () => { ui.endCheck = false; },
    },
    {
      id: 'H-04', title: 'Award Pots', task: 'Task 5 · Resolve pots and close the game', role: 'Host', render: awardPots,
      init: () => {
        ui.hostMoment = 'showdown';
        if (SHOT) { ui.winners = { ...DEFAULT_WINNERS }; ui.sideForced = false; }
      },
    },
    { id: 'H-05', title: 'Final Results', task: 'Task 5 · Resolve pots and close the game', role: 'Host', render: finalResults },
    { id: 'P-06', title: 'Results & Progress', task: 'Task 5 · Resolve pots and close the game', role: 'Player', render: progress },
  ];
  const BY_ID = Object.fromEntries(SCREENS.map((s) => [s.id, s]));

  const TASKS = [
    { id: '1', title: 'Set up a game night', role: 'Host', start: 'S-01', setup: () => {} },
    { id: '2', title: 'Read the game during a hand', role: 'Player', start: 'P-01', setup: () => { ui.live = PLAYER_HANDS.flop(); } },
    { id: '3', title: 'Make a large raise safely', role: 'Player', start: 'P-01', setup: () => { ui.live = PLAYER_HANDS.turn(); } },
    { id: '4', title: 'Get chips and request a re-buy', role: 'Player', start: 'P-01', setup: () => { ui.live = PLAYER_HANDS.low(); } },
    {
      id: '4b', title: 'Approve the re-buy (host part of Task 4)', role: 'Host', start: 'H-03',
      setup: () => { ui.hostMoment = 'mid'; ui.rebuyState = 'pending'; },
    },
    { id: '5', title: 'Resolve pots and close the game', role: 'Host', start: 'H-03', setup: () => { ui.hostMoment = 'showdown'; } },
  ];

  const indexScreen = () => `
    <div class="screen">
      <h1 class="title">Prototype screens</h1>
      <p class="subtitle">Jump to any screen. The app itself starts at S-01 Home. To run a test task from its starting point, use <a class="inline-link" href="#tasks">Test tasks</a>.</p>
      <div class="index-list">${SCREENS.map((s) => `
        <button class="index-item" data-go="${s.id}"><span class="sid">${s.id}</span><span><b>${s.title}</b><small>${s.task}</small></span></button>`).join('')}
      </div>
    </div>`;

  const tasksScreen = () => `
    <div class="screen">
      <h1 class="title">Test tasks</h1>
      <p class="subtitle">For the facilitator. Each button resets the prototype and opens the task's first screen.</p>
      <div class="index-list">${TASKS.map((t) => `
        <button class="index-item" data-act="start-task" data-task="${t.id}"><span class="sid">${t.id}</span>
          <span><b>${t.title}</b><small>${t.role} · starts on ${t.start} ${BY_ID[t.start].title}</small></span></button>`).join('')}
      </div>
      <button class="btn btn-ghost btn-block" data-act="reset">${icon('rotate-ccw')}Reset prototype</button>
    </div>`;

  const PAGES = { index: ['All screens', indexScreen], tasks: ['Test tasks', tasksScreen] };

  /* ---------- Rendering and navigation ---------- */

  function currentId() {
    const id = decodeURIComponent(location.hash.slice(1));
    return PAGES[id] || BY_ID[id] ? id : 'S-01';
  }

  let toastTimer = 0;
  const toastHtml = (text) => `<div class="toast" role="status">${icon('check')}<span>${text}</span></div>`;
  function toast(text) {
    ui.toast = text;
    clearTimeout(toastTimer);
    app.querySelector('.toast')?.remove();
    app.insertAdjacentHTML('beforeend', toastHtml(text));
    toastTimer = setTimeout(() => {
      ui.toast = '';
      app.querySelector('.toast')?.remove();
    }, 2600);
  }

  function render() {
    const id = currentId();
    const screen = BY_ID[id];
    const page = PAGES[id];
    app.innerHTML = (screen ? screen.render() : page[1]()) + (ui.toast ? toastHtml(ui.toast) : '');
    document.title = screen ? `PokerNet · ${screen.id} ${screen.title}` : `PokerNet · ${page[0]}`;
    if (SHOT && screen) {
      shotLabel.innerHTML = `
        <div class="row"><span class="sid">${screen.id}</span><span class="stitle">${screen.title}</span></div>
        <div class="stask">${screen.task} · ${screen.role}</div>`;
    }
  }

  function go(id) {
    BY_ID[id]?.enter?.();
    if (location.hash && currentId() === id) render();
    else location.hash = id;
  }

  function startGame() {
    ui.startCheck = false;
    ui.hostMoment = 'start';
    ui.paused = false;
    toast('Game started');
    go('H-03');
  }

  const ACTIONS = {
    tpl: (d) => { ui.template = d.val; render(); },
    'level-dec': () => { ui.levelMin = Math.max(5, ui.levelMin - 5); render(); },
    'level-inc': () => { ui.levelMin = Math.min(60, ui.levelMin + 5); render(); },
    'buyin-dec': () => { ui.buyIn = Math.max(500, ui.buyIn - 500); render(); },
    'buyin-inc': () => { ui.buyIn = Math.min(5000, ui.buyIn + 500); render(); },
    stakes: (d) => { ui.stakes = d.val; render(); },
    copy: () => toast('Invite link copied'),
    share: () => toast('Invite sent to the group chat'),
    admit: (d) => { ui.admitted[d.name] = true; render(); },
    invite: (d) => { ui.invited[d.name] = true; render(); toast(`Invite sent to ${d.name}`); },
    tv: () => { ui.tv = !ui.tv; render(); },
    'start-game': () => {
      if (waitingPlayers().length) { ui.startCheck = true; render(); return; }
      startGame();
    },
    'close-start-check': () => { ui.startCheck = false; render(); },
    'admit-all-start': () => {
      waitingPlayers().forEach((name) => { ui.admitted[name] = true; });
      startGame();
    },
    'start-anyway': () => startGame(),
    fold: () => {
      toast('You folded');
      playerActs('fold');
      render();
    },
    call: () => {
      const h = ui.live;
      toast(h.toCall ? `You called ${fmt(h.toCall)}` : 'You checked');
      playerActs(h.toCall ? 'call' : 'check');
      render();
    },
    tab: (d) => { ui.guideTab = d.val; render(); },
    preset: (d) => {
      if (d.key === 'allin') { go('P-04'); return; }
      ui.raise = d.val;
      ui.raiseFresh = true;
      if (currentId() === 'P-03') render(); else go('P-03');
    },
    key: (d) => {
      ui.raise = ((ui.raiseFresh ? '' : ui.raise) + d.val).replace(/^0+/, '').slice(0, 7);
      ui.raiseFresh = false;
      render();
    },
    del: () => { ui.raise = ui.raise.slice(0, -1); ui.raiseFresh = false; render(); },
    clear: () => { ui.raise = ''; ui.raiseFresh = false; render(); },
    'confirm-raise': () => {
      const amt = Number(ui.raise);
      ui.raise = '';
      playerActs('raise', amt);
      toast(`You raised to ${fmt(amt)}`);
      go('P-01');
    },
    'cancel-raise': () => { ui.raise = ''; go('P-01'); },
    claim: () => { ui.dailyClaimed = true; ui.account += 500; render(); toast('500 daily chips added to your account'); },
    'rebuy-amt': (d) => { ui.rebuy = Number(d.val); render(); },
    'request-rebuy': () => {
      ui.rebuyState = 'pending';
      clearTimeout(rebuyTimer);
      rebuyTimer = setTimeout(() => hostApproves(false), 3500);
      toast('Re-buy request sent to Marcus');
      go('P-01');
    },
    'cancel-rebuy': () => { clearTimeout(rebuyTimer); ui.rebuyState = 'none'; render(); toast('Re-buy request canceled'); },
    'dismiss-rebuy': () => { ui.rebuyState = 'none'; render(); },
    pause: () => { ui.paused = !ui.paused; render(); toast(ui.paused ? 'Blind timer paused' : 'Blind timer resumed'); },
    approve: () => hostApproves(true),
    deny: () => { clearTimeout(rebuyTimer); ui.rebuyState = 'denied'; render(); toast('Re-buy denied'); },
    'end-game': () => {
      if (ui.hostMoment === 'showdown') { ui.endCheck = true; render(); return; }
      go('H-05');
    },
    'close-end-check': () => { ui.endCheck = false; render(); },
    'end-check-award': () => { ui.endCheck = false; go('H-04'); },
    win: (d) => {
      ui.winners[d.pot] = d.name;
      if (d.pot === 'main') {
        const forced = sideForcedBy();
        if (forced) ui.winners.side = forced;
        else if (ui.sideForced) ui.winners.side = null;
        ui.sideForced = Boolean(forced);
      }
      render();
    },
    award: () => {
      ui.awarded = true;
      ui.hostMoment = 'settled';
      toast('Pots awarded and stacks updated');
      go('H-03');
    },
    publish: () => { toast('Results sent to all 6 players'); go('P-06'); },
    board: (d) => { ui.board = d.val; render(); },
    'start-task': (d) => {
      const task = TASKS.find((t) => t.id === d.task);
      reset();
      task.setup();
      go(task.start);
    },
    reset: () => { reset(); render(); toast('Prototype reset'); },
  };

  app.addEventListener('click', (e) => {
    const el = e.target.closest('[data-go], [data-act]');
    if (!el || el.disabled) return;
    if (el.dataset.go) { go(el.dataset.go); return; }
    ACTIONS[el.dataset.act]?.(el.dataset);
  });

  app.addEventListener('input', (e) => {
    if (!e.target.matches('.slider')) return;
    ui.raise = e.target.value;
    ui.raiseFresh = true;
    updateRaise();
  });

  /* ---------- Press-and-hold for all-in ---------- */

  let holdTimer = 0;
  function startHold(button) {
    if (holdTimer) return;
    button.classList.add('holding');
    button.querySelector('.hold-text b').textContent = 'Holding…';
    holdTimer = setTimeout(() => {
      holdTimer = 0;
      const stack = ui.live.you.stack;
      ui.raise = '';
      playerActs('allin');
      toast(`You're all-in with ${fmt(stack)}`);
      go('P-01');
    }, 1000);
  }
  function cancelHold(button) {
    if (!holdTimer) return;
    clearTimeout(holdTimer);
    holdTimer = 0;
    button.classList.remove('holding');
    button.querySelector('.hold-text b').textContent = 'Hold';
  }
  app.addEventListener('pointerdown', (e) => {
    const button = e.target.closest('[data-hold]');
    if (!button) return;
    e.preventDefault();
    try { button.setPointerCapture(e.pointerId); } catch { /* pointer already released */ }
    startHold(button);
  });
  ['pointerup', 'pointercancel'].forEach((type) => app.addEventListener(type, (e) => {
    const button = e.target.closest('[data-hold]');
    if (button) cancelHold(button);
  }));
  app.addEventListener('keydown', (e) => {
    const button = e.target.closest('[data-hold]');
    if (button && (e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); startHold(button); }
  });
  app.addEventListener('keyup', (e) => {
    const button = e.target.closest('[data-hold]');
    if (button && (e.key === ' ' || e.key === 'Enter')) cancelHold(button);
  });

  window.addEventListener('hashchange', render);
  BY_ID[currentId()]?.init?.();
  render();
})();
