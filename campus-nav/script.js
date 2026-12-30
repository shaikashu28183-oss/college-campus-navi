const locations = [
  {
    id: 0,
    name: "Main Gate",
    category: "Facility",
    block: "Entrance",
    landmark: "Security Arch & Bus Stop",
    directions: "Starting point at the front entrance of the campus.",
    x: 110,
    y: 315
  },
  {
    id: 1,
    name: "CSE Block - Room 101",
    category: "Classroom",
    block: "CSE Block, Floor 1",
    landmark: "Opposite Water Cooler",
    directions: "Enter Main Gate -> Walk straight 120m -> Turn left into CSE Block -> Floor 1.",
    x: 410,
    y: 315
  },
  {
    id: 2,
    name: "Programming Lab 1",
    category: "Lab",
    block: "CSE Block, Ground Floor",
    landmark: "Next to Server Room",
    directions: "Enter Main Gate -> Walk straight 120m -> Turn left into CSE Block -> Ground Floor.",
    x: 565,
    y: 315
  },
  {
    id: 3,
    name: "Central Library",
    category: "Library",
    block: "Library Wing, Floor 1-2",
    landmark: "Glass Atrium & Notice Board",
    directions: "Enter Main Gate -> Walk straight 80m -> Turn right at Fountain -> Library Wing.",
    x: 350,
    y: 120
  },
  {
    id: 4,
    name: "Administrative Office",
    category: "Office",
    block: "Admin Block, Ground Floor",
    landmark: "Admissions Helpdesk",
    directions: "Enter Main Gate -> Walk 50m -> Bear left toward Flagpole -> Admin Block.",
    x: 145,
    y: 120
  },
  {
    id: 5,
    name: "Student Cafeteria",
    category: "Facility",
    block: "Amenity Zone",
    landmark: "Outdoor Seating & Vending",
    directions: "Enter Main Gate -> Walk past Central Library -> Cafeteria Courtyard.",
    x: 585,
    y: 120
  }
];

// Undirected walking paths with distance in meters
const edges = [
  { from: 0, to: 4, meters: 50 },
  { from: 0, to: 3, meters: 80 },
  { from: 0, to: 1, meters: 120 },
  { from: 4, to: 3, meters: 60 },
  { from: 3, to: 5, meters: 80 },
  { from: 1, to: 2, meters: 15 },
  { from: 1, to: 3, meters: 95 },
  { from: 2, to: 5, meters: 110 }
];

const categories = ["All", "Classroom", "Lab", "Library", "Office", "Facility"];

let activeCategory = "All";
let selectedId = null;
let activeRouteNodes = new Set();
let activeRouteEdges = new Set();

const edgesLayer = document.getElementById("edgesLayer");
const nodesLayer = document.getElementById("nodesLayer");
const locationList = document.getElementById("locationList");
const searchInput = document.getElementById("searchInput");
const categoryFilters = document.getElementById("categoryFilters");
const startSelect = document.getElementById("startSelect");
const endSelect = document.getElementById("endSelect");
const findRouteBtn = document.getElementById("findRouteBtn");
const clearRouteBtn = document.getElementById("clearRouteBtn");
const routeOutput = document.getElementById("routeOutput");
const detailDrawer = document.getElementById("detailDrawer");
const detailContent = document.getElementById("detailContent");
const closeDetailBtn = document.getElementById("closeDetailBtn");

function edgeKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

function getLocationById(id) {
  return locations.find((loc) => loc.id === id);
}

function populateSelects() {
  locations.forEach((loc) => {
    const optStart = new Option(`${loc.id} - ${loc.name}`, loc.id);
    const optEnd = new Option(`${loc.id} - ${loc.name}`, loc.id);
    startSelect.add(optStart);
    endSelect.add(optEnd);
  });
  startSelect.value = "0";
  endSelect.value = "5";
}

function renderCategories() {
  categoryFilters.innerHTML = "";
  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = `chip ${activeCategory === cat ? "active" : ""}`;
    btn.textContent = cat;
    btn.addEventListener("click", () => {
      activeCategory = cat;
      renderCategories();
      renderDirectory();
    });
    categoryFilters.appendChild(btn);
  });
}

function renderMap() {
  edgesLayer.innerHTML = "";
  nodesLayer.innerHTML = "";

  const svgNS = "http://www.w3.org/2000/svg";

  edges.forEach((edge) => {
    const a = getLocationById(edge.from);
    const b = getLocationById(edge.to);
    const isActive = activeRouteEdges.has(edgeKey(edge.from, edge.to));

    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", a.x);
    line.setAttribute("y1", a.y);
    line.setAttribute("x2", b.x);
    line.setAttribute("y2", b.y);
    line.setAttribute("class", `edge-line ${isActive ? "active" : ""}`);
    edgesLayer.appendChild(line);

    const text = document.createElementNS(svgNS, "text");
    text.setAttribute("x", (a.x + b.x) / 2);
    text.setAttribute("y", (a.y + b.y) / 2 - 8);
    text.setAttribute("class", "edge-label");
    text.textContent = `${edge.meters}m`;
    edgesLayer.appendChild(text);
  });

  locations.forEach((loc) => {
    const g = document.createElementNS(svgNS, "g");
    const classes = ["node-group"];
    if (selectedId === loc.id) classes.push("selected");
    if (activeRouteNodes.has(loc.id)) classes.push("in-route");
    g.setAttribute("class", classes.join(" "));
    g.addEventListener("click", () => selectLocation(loc.id));

    const circle = document.createElementNS(svgNS, "circle");
    circle.setAttribute("cx", loc.x);
    circle.setAttribute("cy", loc.y);
    circle.setAttribute("r", 20);
    circle.setAttribute("class", "node-circle");
    g.appendChild(circle);

    const idText = document.createElementNS(svgNS, "text");
    idText.setAttribute("x", loc.x);
    idText.setAttribute("y", loc.y);
    idText.setAttribute("class", "node-id");
    idText.textContent = loc.id;
    g.appendChild(idText);

    const label = document.createElementNS(svgNS, "text");
    label.setAttribute("x", loc.x);
    label.setAttribute("y", loc.y + 38);
    label.setAttribute("class", "node-label");
    label.textContent = loc.name;
    g.appendChild(label);

    nodesLayer.appendChild(g);
  });
}

function renderDirectory() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = locations.filter((loc) => {
    const matchesCat = activeCategory === "All" || loc.category === activeCategory;
    const matchesQuery =
      !query ||
      loc.name.toLowerCase().includes(query) ||
      loc.category.toLowerCase().includes(query) ||
      loc.block.toLowerCase().includes(query) ||
      loc.landmark.toLowerCase().includes(query);
    return matchesCat && matchesQuery;
  });

  locationList.innerHTML = "";
  if (filtered.length === 0) {
    const empty = document.createElement("li");
    empty.className = "loc-meta";
    empty.textContent = "No matching campus locations found.";
    locationList.appendChild(empty);
    return;
  }

  filtered.forEach((loc) => {
    const li = document.createElement("li");
    li.className = `location-item ${selectedId === loc.id ? "selected" : ""}`;
    li.innerHTML = `
      <div class="loc-top">
        <span class="loc-name">[${loc.id}] ${loc.name}</span>
        <span class="loc-cat">${loc.category}</span>
      </div>
      <div class="loc-meta">${loc.block} &middot; Near: ${loc.landmark}</div>
    `;
    li.addEventListener("click", () => selectLocation(loc.id));
    locationList.appendChild(li);
  });
}

function selectLocation(id) {
  selectedId = id;
  const loc = getLocationById(id);
  detailContent.innerHTML = `
    <h3>${loc.name}</h3>
    <p><strong>Category:</strong> ${loc.category}</p>
    <p><strong>Block / Floor:</strong> ${loc.block}</p>
    <p><strong>Landmark:</strong> ${loc.landmark}</p>
    <p><strong>From Main Gate:</strong> ${loc.directions}</p>
  `;
  detailDrawer.classList.remove("hidden");
  renderMap();
  renderDirectory();
}

function findShortestPath(startId, endId) {
  const dist = {};
  const prev = {};
  const unvisited = new Set(locations.map((l) => l.id));

  locations.forEach((l) => {
    dist[l.id] = Infinity;
    prev[l.id] = null;
  });
  dist[startId] = 0;

  while (unvisited.size > 0) {
    let u = null;
    for (const id of unvisited) {
      if (u === null || dist[id] < dist[u]) {
        u = id;
      }
    }
    if (u === null || dist[u] === Infinity) break;
    unvisited.delete(u);
    if (u === endId) break;

    edges.forEach((edge) => {
      if (edge.from !== u && edge.to !== u) return;
      const v = edge.from === u ? edge.to : edge.from;
      if (!unvisited.has(v)) return;
      const alt = dist[u] + edge.meters;
      if (alt < dist[v]) {
        dist[v] = alt;
        prev[v] = u;
      }
    });
  }

  if (dist[endId] === Infinity) return null;

  const path = [];
  for (let cur = endId; cur !== null; cur = prev[cur]) {
    path.unshift(cur);
  }
  return { path, totalMeters: dist[endId] };
}

function showRoute() {
  const startId = Number(startSelect.value);
  const endId = Number(endSelect.value);
  const result = findShortestPath(startId, endId);

  activeRouteNodes.clear();
  activeRouteEdges.clear();

  if (!result) {
    routeOutput.innerHTML = "No connected walking path found between those locations.";
    routeOutput.classList.remove("hidden");
    renderMap();
    return;
  }

  result.path.forEach((id) => activeRouteNodes.add(id));
  for (let i = 0; i < result.path.length - 1; i++) {
    activeRouteEdges.add(edgeKey(result.path[i], result.path[i + 1]));
  }

  const names = result.path.map((id) => getLocationById(id).name).join(" &rarr; ");
  const dest = getLocationById(endId);

  routeOutput.innerHTML = `
    <strong>Shortest Route (~${result.totalMeters} m):</strong><br>
    ${names}<br>
    <span style="color:#5c667a;">Destination landmark: ${dest.landmark}</span>
  `;
  routeOutput.classList.remove("hidden");
  renderMap();
}

function clearRoute() {
  activeRouteNodes.clear();
  activeRouteEdges.clear();
  routeOutput.classList.add("hidden");
  renderMap();
}

searchInput.addEventListener("input", renderDirectory);
findRouteBtn.addEventListener("click", showRoute);
clearRouteBtn.addEventListener("click", clearRoute);
closeDetailBtn.addEventListener("click", () => {
  detailDrawer.classList.add("hidden");
  selectedId = null;
  renderMap();
  renderDirectory();
});

populateSelects();
renderCategories();
renderMap();
renderDirectory();