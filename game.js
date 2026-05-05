const goods = [
  { id: "spice", name: "Spice", basePrice: 120, volatility: 0.55 },
  { id: "chips", name: "Microchips", basePrice: 260, volatility: 0.65 },
  { id: "tea", name: "Rare Tea", basePrice: 70, volatility: 0.45 },
  { id: "fuel", name: "Rocket Fuel", basePrice: 180, volatility: 0.6 },
  { id: "fiber", name: "Nano Fiber", basePrice: 320, volatility: 0.7 },
];

const locations = ["Downtown", "Harbor", "Old Quarter", "Tech District", "Sky Port"];
const state = {
  day: 1,
  cash: 2000,
  debt: 800,
  bagSize: 100,
  location: locations[0],
  inventory: Object.fromEntries(goods.map((g) => [g.id, 0])),
  market: {},
  lastEvent: "",
};

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function usedBag() {
  return Object.values(state.inventory).reduce((a, b) => a + b, 0);
}

function genMarket() {
  const market = {};
  for (const g of goods) {
    const swing = 1 + (Math.random() * 2 - 1) * g.volatility;
    const locationBias = 0.8 + locations.indexOf(state.location) * 0.08 + Math.random() * 0.25;
    market[g.id] = {
      price: Math.max(5, Math.round(g.basePrice * swing * locationBias)),
      available: rand(10, 80),
    };
  }
  state.market = market;
}

function randomEvent() {
  state.lastEvent = "";
  const roll = Math.random();
  if (roll < 0.25) {
    const target = goods[rand(0, goods.length - 1)];
    const effect = rand(30, 90) / 100;
    state.market[target.id].price = Math.max(2, Math.round(state.market[target.id].price * (1 - effect)));
    state.lastEvent = `${target.name} supply flood! Prices crash.`;
  } else if (roll < 0.45) {
    const target = goods[rand(0, goods.length - 1)];
    const effect = 1 + rand(40, 140) / 100;
    state.market[target.id].price = Math.round(state.market[target.id].price * effect);
    state.lastEvent = `Police crackdown on ${target.name}. Prices skyrocket.`;
  } else if (roll < 0.55) {
    const fine = rand(50, 250);
    state.cash = Math.max(0, state.cash - fine);
    state.lastEvent = `Port fees paid: -$${fine}.`;
  }
}

function buy(id, amount) {
  const item = state.market[id];
  const cost = item.price * amount;
  if (amount <= 0) return;
  if (amount > item.available) return;
  if (cost > state.cash) return;
  if (usedBag() + amount > state.bagSize) return;

  state.cash -= cost;
  item.available -= amount;
  state.inventory[id] += amount;
  render();
}

function sell(id, amount) {
  const owned = state.inventory[id];
  if (amount <= 0 || amount > owned) return;
  const value = state.market[id].price * amount;
  state.inventory[id] -= amount;
  state.cash += value;
  render();
}

function travel(nextLocation) {
  state.location = nextLocation;
  state.day += 1;
  state.debt = Math.round(state.debt * 1.08);
  genMarket();
  randomEvent();
  render();
}

function render() {
  document.getElementById("status").innerHTML = `
    <strong>Day ${state.day} (Endless)</strong><br/>
    Cash: $${state.cash} | Debt: $${state.debt} | Bag: ${usedBag()}/${state.bagSize}
  `;

  document.getElementById("locationLabel").textContent = `Location: ${state.location}`;

  const marketEl = document.getElementById("market");
  marketEl.innerHTML = "";

  for (const g of goods) {
    const m = state.market[g.id];
    const owned = state.inventory[g.id];
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `
      <div>
        <div class="name">${g.name}</div>
        <div class="muted">$${m.price} | Stock ${m.available} | You ${owned}</div>
      </div>
      <input type="number" min="1" value="1" id="input-${g.id}" />
      <div class="btn-row">
        <button data-action="buy" data-id="${g.id}">Buy</button>
        <button class="sell" data-action="sell" data-id="${g.id}">Sell</button>
      </div>
    `;
    marketEl.appendChild(row);
  }

  const travelEl = document.getElementById("travelButtons");
  travelEl.innerHTML = "";
  for (const loc of locations) {
    if (loc === state.location) continue;
    const btn = document.createElement("button");
    btn.textContent = `Go to ${loc}`;
    btn.onclick = () => travel(loc);
    travelEl.appendChild(btn);
  }

  const eventPanel = document.getElementById("eventPanel");
  const eventText = document.getElementById("eventText");
  if (state.lastEvent) {
    eventPanel.hidden = false;
    eventText.textContent = state.lastEvent;
  } else {
    eventPanel.hidden = true;
  }
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = btn.dataset.id;
  const val = Number(document.getElementById(`input-${id}`).value || 0);
  if (btn.dataset.action === "buy") buy(id, val);
  if (btn.dataset.action === "sell") sell(id, val);
});

genMarket();
render();
