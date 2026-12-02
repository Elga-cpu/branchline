/* Branchline engine: runtime, validator, and monetization simulator.
   Zero dependencies. Works in the browser (window.Engine) and in Node (require). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function reqMet(choice, flags) {
    return (choice.req || []).every(function (f) { return flags[f]; }) &&
           (choice.notReq || []).every(function (f) { return !flags[f]; });
  }

  function createState(story, opts) {
    opts = opts || {};
    return { node: story.start, flags: {}, rel: {}, gems: opts.gems || 0, time: 0, spent: 0, path: [story.start] };
  }

  /* Choices the player can see at the current node. Premium choices carry an affordable flag. */
  function available(story, state, opts) {
    opts = opts || {};
    var n = story.nodes[state.node];
    if (!n || n.ending) return [];
    var out = [];
    (n.choices || []).forEach(function (c, i) {
      if (!reqMet(c, state.flags)) return;
      var premium = (c.cost || 0) > 0;
      if (premium && opts.freeOnly) return;
      out.push({ index: i, choice: c, premium: premium, affordable: !premium || opts.ignoreGems || state.gems >= c.cost });
    });
    return out;
  }

  function enter(story, s) {
    var n = story.nodes[s.node];
    if (!n) throw new Error('Missing node: ' + s.node);
    var limit = story.timeLimit || 99;
    if (!n.ending && s.time >= limit && story.timeoutNode) {
      s.timedOut = true;
      s.node = story.timeoutNode;
      s.path.push(s.node);
      n = story.nodes[s.node];
    }
    if (n.ending) {
      s.ended = n.ending;
      (n.gainIf || []).forEach(function (g) { if (s.flags[g.flag]) s.gems += g.gems; });
    }
    return s;
  }

  function choose(story, state, index) {
    var n = story.nodes[state.node];
    var c = n.choices[index];
    if (!c) throw new Error('No such choice');
    if (!reqMet(c, state.flags)) throw new Error('Choice requirements not met');
    if ((c.cost || 0) > state.gems) throw new Error('Not enough gems');
    var s = {
      node: c.to,
      flags: Object.assign({}, state.flags),
      rel: Object.assign({}, state.rel),
      gems: state.gems - (c.cost || 0),
      time: state.time + (c.time || 0),
      spent: (state.spent || 0) + (c.cost || 0),
      path: state.path.concat(c.to)
    };
    (c.set || []).forEach(function (f) { s.flags[f] = true; });
    Object.keys(c.rel || {}).forEach(function (k) { s.rel[k] = (s.rel[k] || 0) + c.rel[k]; });
    return enter(story, s);
  }

  /* ---------- Validator ---------- */

  function collectFlags(story) {
    var set = {};
    Object.keys(story.nodes).forEach(function (id) {
      (story.nodes[id].choices || []).forEach(function (c) {
        (c.set || []).concat(c.req || [], c.notReq || []).forEach(function (f) { set[f] = true; });
      });
    });
    return Object.keys(set).sort();
  }

  /* Breadth first search over (node, flags, time). Gems are ignored so every premium path is explored;
     freeOnly drops premium choices to show what a player who never spends can reach. */
  function explore(story, freeOnly) {
    var flagNames = collectFlags(story);
    function key(s) {
      var m = 0;
      flagNames.forEach(function (f, i) { if (s.flags[f]) m |= (1 << i); });
      return s.node + '|' + m + '|' + s.time;
    }
    var start = createState(story, { gems: Infinity });
    var seen = {}, queue = [{ s: start, d: 0 }];
    seen[key(start)] = true;
    var nodes = {}, endings = {}, deadEnds = {}, usedChoices = {}, states = 0;
    while (queue.length) {
      var cur = queue.shift(), s = cur.s;
      states++;
      nodes[s.node] = true;
      var n = story.nodes[s.node];
      if (n.ending) {
        if (endings[s.node] === undefined || cur.d < endings[s.node]) endings[s.node] = cur.d;
        continue;
      }
      var av = available(story, s, { ignoreGems: true, freeOnly: freeOnly });
      if (!av.length) deadEnds[s.node] = true;
      av.forEach(function (a) {
        usedChoices[s.node + '#' + a.index] = true;
        var next = choose(story, s, a.index);
        var k = key(next);
        if (!seen[k]) { seen[k] = true; queue.push({ s: next, d: cur.d + 1 }); }
      });
    }
    return { nodes: nodes, endings: endings, deadEnds: Object.keys(deadEnds), used: usedChoices, states: states };
  }

  function validate(story) {
    var errors = [], warnings = [];
    var ids = Object.keys(story.nodes);
    if (!story.nodes[story.start]) errors.push('Start node "' + story.start + '" does not exist.');
    if (story.timeoutNode && !story.nodes[story.timeoutNode]) errors.push('Timeout node "' + story.timeoutNode + '" does not exist.');
    ids.forEach(function (id) {
      var n = story.nodes[id];
      if (!n.text || !n.text.length) warnings.push('Node "' + id + '" has no text.');
      if (n.ending && (n.choices || []).length) warnings.push('Ending "' + id + '" still lists choices that can never be shown.');
      if (!n.ending && !(n.choices || []).length) errors.push('Node "' + id + '" has no choices and is not an ending.');
      (n.choices || []).forEach(function (c, i) {
        if (!story.nodes[c.to]) errors.push('Node "' + id + '" choice ' + (i + 1) + ' points to missing node "' + c.to + '".');
        if ((c.cost || 0) > 0 && !c.tier) warnings.push('Premium choice "' + c.text + '" has no monetization tier.');
        if ((c.cost || 0) > 0 && c.tier && !(story.tiers || {})[c.tier]) warnings.push('Premium choice "' + c.text + '" uses unknown tier "' + c.tier + '".');
      });
    });
    if (errors.length) return { ok: false, errors: errors, warnings: warnings, endings: [], unreachable: [], deadEnds: [], deadChoices: [], states: 0 };

    var paid = explore(story, false), free = explore(story, true);
    var unreachable = ids.filter(function (id) { return !paid.nodes[id]; });
    var endings = ids.filter(function (id) { return story.nodes[id].ending; }).map(function (id) {
      return {
        id: id,
        title: story.nodes[id].ending.title,
        type: story.nodes[id].ending.type,
        minStepsPaid: paid.endings[id],
        minStepsFree: free.endings[id],
        reachableFree: free.endings[id] !== undefined,
        reachablePaid: paid.endings[id] !== undefined
      };
    });
    var deadChoices = [];
    ids.forEach(function (id) {
      var n = story.nodes[id];
      if (!paid.nodes[id] || n.ending) return;
      (n.choices || []).forEach(function (c, i) {
        if (!paid.used[id + '#' + i]) deadChoices.push(id + ' choice ' + (i + 1) + ': "' + c.text + '"');
      });
    });
    unreachable.forEach(function (id) { warnings.push('Node "' + id + '" can never be reached.'); });
    paid.deadEnds.forEach(function (id) { errors.push('Soft lock: node "' + id + '" can be reached in a state with no available choices.'); });
    deadChoices.forEach(function (d) { warnings.push('Choice can never be offered: ' + d); });
    endings.forEach(function (e) {
      if (!e.reachablePaid) errors.push('Ending "' + e.title + '" is unreachable.');
      if (e.type === 'good' && !e.reachableFree) warnings.push('Paywall: the good ending "' + e.title + '" cannot be reached without spending.');
    });
    var anyFreeGood = endings.some(function (e) { return (e.type === 'good' || e.type === 'best') && e.reachableFree; });
    if (!anyFreeGood) errors.push('No good ending is reachable without spending.');
    return { ok: errors.length === 0, errors: errors, warnings: warnings, endings: endings, unreachable: unreachable, deadEnds: paid.deadEnds, deadChoices: deadChoices, states: paid.states };
  }

  /* ---------- Simulator ---------- */

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var DEFAULT_CONFIG = {
    sessions: 5000,
    seed: 42,
    packSize: 30,
    packPrice: 2.99,
    maxSteps: 80,
    // Assumed base chance a player buys a premium choice when it is shown. These are inputs, not data.
    tierConv: { lifestyle: 0.12, excited_to_earn: 0.22, excited_to_use: 0.18, desire: 0.08 },
    personas: [
      { name: 'Big spender', share: 0.06, gems: 20, spend: 3.0, topUp: 0.9, quit: 0.004 },
      { name: 'Regular', share: 0.34, gems: 20, spend: 1.2, topUp: 0.5, quit: 0.010 },
      { name: 'Free player', share: 0.60, gems: 10, spend: 0.5, topUp: 0.12, quit: 0.015 }
    ]
  };

  function simulate(story, userCfg) {
    var cfg = Object.assign({}, DEFAULT_CONFIG, userCfg || {});
    cfg.tierConv = Object.assign({}, DEFAULT_CONFIG.tierConv, (userCfg || {}).tierConv || {});
    var rng = mulberry32(cfg.seed);
    var res = {
      sessions: cfg.sessions, reached: {}, dropAt: {}, endings: {}, quit: 0,
      offers: {}, purchases: {}, gemsSpent: {}, blocked: {},
      packs: 0, revenue: 0, payers: 0, completed: 0, byPersona: {}
    };
    Object.keys(story.tiers || {}).forEach(function (t) { res.offers[t] = 0; res.purchases[t] = 0; res.gemsSpent[t] = 0; res.blocked[t] = 0; });

    function pickPersona() {
      var r = rng(), acc = 0;
      for (var i = 0; i < cfg.personas.length; i++) { acc += cfg.personas[i].share; if (r < acc) return cfg.personas[i]; }
      return cfg.personas[cfg.personas.length - 1];
    }

    for (var i = 0; i < cfg.sessions; i++) {
      var p = pickPersona();
      var bp = res.byPersona[p.name] = res.byPersona[p.name] || { sessions: 0, revenue: 0, completed: 0 };
      bp.sessions++;
      var s = createState(story, { gems: p.gems });
      var seen = {}, steps = 0, paidThisSession = false, finished = false;
      seen[s.node] = true;
      while (!s.ended && steps < cfg.maxSteps) {
        steps++;
        if (rng() < p.quit) { res.quit++; res.dropAt[s.node] = (res.dropAt[s.node] || 0) + 1; break; }
        var av = available(story, s, { ignoreGems: true });
        var pick = null;
        av.filter(function (a) { return a.premium; }).forEach(function (a) {
          if (pick) return;
          var tier = a.choice.tier;
          res.offers[tier] = (res.offers[tier] || 0) + 1;
          var chance = Math.min(1, (cfg.tierConv[tier] || 0) * p.spend);
          if (rng() < chance) {
            if (s.gems < a.choice.cost) {
              if (rng() < p.topUp) {
                s = Object.assign({}, s, { gems: s.gems + cfg.packSize });
                res.packs++; res.revenue += cfg.packPrice; bp.revenue += cfg.packPrice;
                if (!paidThisSession) { paidThisSession = true; res.payers++; }
              } else { res.blocked[tier] = (res.blocked[tier] || 0) + 1; return; }
            }
            pick = a;
            res.purchases[tier]++;
            res.gemsSpent[tier] += a.choice.cost;
          }
        });
        if (!pick) {
          var free = av.filter(function (a) { return !a.premium; });
          if (!free.length) { res.quit++; res.dropAt[s.node] = (res.dropAt[s.node] || 0) + 1; break; }
          // Players explore new nodes before committing to a choice that ends the story.
          var weights = free.map(function (a) {
            if (story.nodes[a.choice.to].ending) return 0.35;
            return seen[a.choice.to] ? 1 : 3;
          });
          var total = weights.reduce(function (x, y) { return x + y; }, 0), r = rng() * total, k = 0;
          while (k < free.length - 1 && r >= weights[k]) { r -= weights[k]; k++; }
          pick = free[k];
        }
        s = choose(story, s, pick.index);
        seen[s.node] = true;
      }
      Object.keys(seen).forEach(function (id) { res.reached[id] = (res.reached[id] || 0) + 1; });
      if (s.ended) {
        res.completed++; bp.completed++;
        res.endings[s.node] = (res.endings[s.node] || 0) + 1;
      }
    }
    res.arpu = res.revenue / res.sessions;
    res.payerRate = res.payers / res.sessions;
    res.completionRate = res.completed / res.sessions;
    res.config = cfg;
    return res;
  }

  return { createState: createState, available: available, choose: choose, validate: validate, simulate: simulate, DEFAULT_CONFIG: DEFAULT_CONFIG, collectFlags: collectFlags };
});
