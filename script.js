// === NASA API Asteroid Tracker — Hackathon Enhanced ===



let allAsteroids = []; // global store for search + filter

// ⚠️ apna NASA API key yahan likho
const API_KEY = "d2Aa7MiTSClQZmnCmwOI4MUrDs7Sk3Z6S8X9eVyV"; // <-- replace with your real key from api.nasa.gov

const chartCanvas = document.getElementById("asteroidChart");
let asteroidChart;
let autoRefreshTimer;

// === Auto-refresh every 1 hour ===
function startAutoRefresh() {
  clearInterval(autoRefreshTimer);
  autoRefreshTimer = setInterval(getAsteroids, 3600000);
  console.log("⏳ Auto refresh active (every 1 hour)");
}

// === Fetch Asteroids ===


 

async function getAsteroids() {
  const startDate = document.getElementById("startDate").value;
  const endDate = document.getElementById("endDate").value;
  const apiKey = "d2Aa7MiTSClQZmnCmwOI4MUrDs7Sk3Z6S8X9eVyV"; // <-- yahan apna NASA API key daalna (ya demo chhod do)

  if (!startDate || !endDate) {
    alert("Please select both start and end dates!");
    return;
  }

  const url = `https://api.nasa.gov/neo/rest/v1/feed?start_date=${startDate}&end_date=${endDate}&api_key=d2Aa7MiTSClQZmnCmwOI4MUrDs7Sk3Z6S8X9eVyV`;

  document.getElementById("fetchBtn").textContent = "Loading...";
  document.getElementById("fetchBtn").disabled = true;

  try {
    const res = await fetch(url);
    const data = await res.json();

    // Merge all asteroids from multiple days
    const nearEarthObjects = Object.values(data.near_earth_objects).flat();

    allAsteroids = nearEarthObjects;
    renderAsteroidData(nearEarthObjects);
    updateStats(nearEarthObjects);
    drawChart(nearEarthObjects);
  } catch (error) {
    console.error(error);
    alert("Failed to fetch data from NASA API.");
  } finally {
    document.getElementById("fetchBtn").textContent = "Fetch Range";
    document.getElementById("fetchBtn").disabled = false;
  }
}






function renderAsteroidData(asteroids) {
  const container = document.getElementById("asteroidData");
  container.innerHTML = "";

  asteroids.forEach(a => {
    const diameter = a.estimated_diameter?.meters?.estimated_diameter_max?.toFixed(1) ?? "N/A";
    const approach = a.close_approach_data?.[0];
    const speed = approach ? parseFloat(approach.relative_velocity.kilometers_per_hour).toFixed(0) : "—";
    const distance = approach ? parseFloat(approach.miss_distance.kilometers).toFixed(0) : "—";
    const hazardous = a.is_potentially_hazardous_asteroid ? "⚠️ Yes" : "No";

    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <h4>${a.name}</h4>
      <p><b>Diameter:</b> ${diameter} m</p>
      <p><b>Speed:</b> ${speed} km/h</p>
      <p><b>Distance:</b> ${distance} km</p>
      <p><b>Hazardous:</b> ${hazardous}</p>
    `;
    container.appendChild(card);
  });
}




function applyFilters() {
  let filtered = [...allAsteroids]; // copy all data

  const searchTerm = document.getElementById("searchInput").value.toLowerCase();
  const filterType = document.getElementById("filterSelect").value;

  // 🔍 Search by name
  if (searchTerm) {
    filtered = filtered.filter(a => a.name.toLowerCase().includes(searchTerm));
  }

  // ⚠️ Filter by type
  if (filterType === "hazardous") {
    filtered = filtered.filter(a => a.is_potentially_hazardous_asteroid);
  } else if (filterType === "large") {
    filtered = filtered.filter(a => a.estimated_diameter.meters.estimated_diameter_max > 500);
  }

  // 🎯 Render updated data
  renderAsteroidData(filtered);
}




// === Update stats ===
function updateStats(asteroids) {
  const count = asteroids.length;
  const distances = asteroids.map(a => parseFloat(a.close_approach_data[0].miss_distance.kilometers));
  const sizes = asteroids.map(a => a.estimated_diameter.meters.estimated_diameter_max);

  const closest = Math.min(...distances).toLocaleString();
  const largest = Math.max(...sizes).toFixed(1);

  window.astroUI.setStats({ count, closest, largest });
}

// === Draw Chart.js visualization ===
function drawChart(asteroids) {
  const labels = asteroids.map(a => a.name);
  const distances = asteroids.map(a => parseFloat(a.close_approach_data[0].miss_distance.kilometers));
  const speeds = asteroids.map(a => parseFloat(a.close_approach_data[0].relative_velocity.kilometers_per_hour));
  const sizes = asteroids.map(a => a.estimated_diameter.meters.estimated_diameter_max);
  const colors = asteroids.map(a =>
    a.is_potentially_hazardous_asteroid ? "rgba(255,99,132,0.8)" : "rgba(54,162,235,0.8)"
  );

  if (asteroidChart) asteroidChart.destroy();

  asteroidChart = new Chart(chartCanvas, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Distance (km)",
        data: distances,
        backgroundColor: colors
      }]
    },
    options: {
      scales: {
        y: {
          title: {
            display: true,
            text: "Distance from Earth (km)"
          }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            afterBody: (ctx) => {
              const i = ctx[0].dataIndex;
              return [
                `Speed: ${speeds[i].toLocaleString()} km/h`,
                `Size: ${sizes[i].toFixed(1)} m`
              ];
            }
          }
        },
        title: {
          display: true,
          text: "Asteroid Miss Distance Visualization"
        }
      }
    }
  });
}

// === Filter hazardous only ===
document.getElementById("filterBtn").addEventListener("click", async () => {
  const date = document.getElementById("dateInput").value || new Date().toISOString().split("T")[0];
  const apiUrl = `https://api.nasa.gov/neo/rest/v1/feed?start_date=${date}&end_date=${date}&api_key=${API_KEY}`;
  const response = await fetch(apiUrl);
  const data = await response.json();
  const asteroids = data.near_earth_objects[date].filter(a => a.is_potentially_hazardous_asteroid);
  renderAsteroidData(asteroids);
  updateStats(asteroids);
  drawChart(asteroids);
});

// === Animated space background ===
function initBackground() {
  const canvas = document.createElement("canvas");
  canvas.id = "bgStars";
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  let stars = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    stars = Array.from({ length: 150 }).map(() => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 2,
      speed: 0.3 + Math.random() * 0.7
    }));
  }

  function animate() {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    stars.forEach(s => {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, 2 * Math.PI);
      ctx.fill();
      s.y += s.speed;
      if (s.y > canvas.height) s.y = 0;
    });
    requestAnimationFrame(animate);
  }

  window.addEventListener("resize", resize);
  resize();
  animate();
}

// === Initialize ===
window.onload = () => {
  initBackground();
  getAsteroids();
  startAutoRefresh();
};




// === Search & Filter ===
document.getElementById("searchInput").addEventListener("input", applyFilters);
document.getElementById("filterSelect").addEventListener("change", applyFilters);

function applyFilters() {
  if (!allAsteroids.length) return;

  const searchText = document.getElementById("searchInput").value.toLowerCase();
  const filterType = document.getElementById("filterSelect").value;

  let filtered = allAsteroids.filter(a =>
    a.name.toLowerCase().includes(searchText)
  );

  if (filterType === "hazardous") {
    filtered = filtered.filter(a => a.is_potentially_hazardous_asteroid);
  } else if (filterType === "biggest") {
    filtered.sort(
      (a, b) =>
        b.estimated_diameter.meters.estimated_diameter_max -
        a.estimated_diameter.meters.estimated_diameter_max
    );
  }

  renderAsteroidData(filtered);
  updateStats(filtered);
  drawChart(filtered);
}



// 🌍 Global Asteroid Search (New Feature)
async function searchAsteroid() {
  const mode = document.getElementById("modeSelect").value;
  const query = document.getElementById("searchInput").value.toLowerCase().trim();
  const container = document.getElementById("asteroidData");
  container.innerHTML = "🔭 Searching...";

  if (mode === "feed") {
    getAsteroids();
    return;
  }

  try {
    let found = [];
    let page = 0;

    // search first 5 pages of NASA NEO catalog
    while (page < 5 && found.length === 0) {
      const res = await fetch(`https://api.nasa.gov/neo/rest/v1/neo/browse?page=${page}&api_key=${API_KEY}`);
      const data = await res.json();
      const asteroids = data.near_earth_objects;
      found = asteroids.filter(a => a.name.toLowerCase().includes(query));
      page++;
    }

    if (found.length === 0) {
      container.innerHTML = `<p>❌ No asteroid found named "${query}"</p>`;
      return;
    }

    renderAsteroidData(found);
    astroUI.setStats({
      count: found.length,
      closest: "—",
      largest: Math.max(...found.map(a => a.estimated_diameter.meters.estimated_diameter_max)).toFixed(1)
    });

  } catch (err) {
    console.error("Error fetching global asteroid data:", err);
    container.innerHTML = `<p>⚠️ Failed to fetch global asteroid data.</p>`;
  }
}


