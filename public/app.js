const API_KEY = "6a3592a2f9f5a4efe4e87edab9f8a451";

let unit = localStorage.getItem("unit") || "metric"; // metric = °C, imperial = °F

// ============================================================
// ✅ NOTIFICACIONES (CONFIG)
// ============================================================
const NOTIFY_INTERVAL_MINUTES = 30;
let notifyTimer = null;
let currentWeatherData = null;

// Elements
const cityInput = document.getElementById("cityInput");
const btnSearch = document.getElementById("btnSearch");
const btnGps = document.getElementById("btnGps");
const btnUnit = document.getElementById("btnUnit");

// ✅ Botón notificaciones
const btnNotify = document.getElementById("btnNotify");

const statusEl = document.getElementById("status");
const lastUpdateEl = document.getElementById("lastUpdate");

const cityNameEl = document.getElementById("cityName");
const weatherDescEl = document.getElementById("weatherDesc");
const weatherIconEl = document.getElementById("weatherIcon");
const tempEl = document.getElementById("temp");
const feelsLikeEl = document.getElementById("feelsLike");

const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const pressureEl = document.getElementById("pressure");
const visibilityEl = document.getElementById("visibility");

const forecastEl = document.getElementById("forecast");

const loader = document.getElementById("loader");

// Chart
const tempChartCanvas = document.getElementById("tempChart");
let tempChart = null;

// Background overlay
const bgOverlay = document.getElementById("bgOverlay");

// Init button unit
btnUnit.textContent = unit === "metric" ? "°C" : "°F";

// ============================================================
// ✅ Init notify button state
// ============================================================
const notifyEnabled = localStorage.getItem("notifyEnabled") === "true";
if(btnNotify){
  btnNotify.classList.toggle("active", notifyEnabled);
  btnNotify.innerHTML = notifyEnabled
    ? `<i class="bi bi-bell-fill"></i>`
    : `<i class="bi bi-bell"></i>`;
}

// ===== Helpers =====
function showLoader(show){
  loader.classList.toggle("d-none", !show);
}

function setStatus(msg){
  statusEl.textContent = msg;
}

function setLastUpdate(){
  const now = new Date();
  lastUpdateEl.textContent = "Actualizado: " + now.toLocaleString("es-MX");
}

function getUnitSymbol(){
  return unit === "metric" ? "°C" : "°F";
}

function msToKm(ms){
  return Math.round(ms / 1000);
}

function formatWind(speed){
  return unit === "metric"
    ? `${Math.round(speed)} m/s`
    : `${Math.round(speed)} mph`;
}

// ============================================================
// ✅ NOTIFICACIONES (Helpers)
// ============================================================
function isNotificationsSupported(){
  return ("Notification" in window) && ("serviceWorker" in navigator);
}

function setNotifyButtonUI(enabled){
  if(!btnNotify) return;

  btnNotify.classList.toggle("active", enabled);
  btnNotify.innerHTML = enabled
    ? `<i class="bi bi-bell-fill"></i>`
    : `<i class="bi bi-bell"></i>`;
}

async function requestNotificationPermission(){
  if(!isNotificationsSupported()){
    setStatus("Tu navegador no soporta notificaciones.");
    return false;
  }

  if(Notification.permission === "granted"){
    return true;
  }

  if(Notification.permission === "denied"){
    setStatus("Notificaciones bloqueadas. Actívalas en ajustes del navegador.");
    return false;
  }

  const permission = await Notification.requestPermission();
  return permission === "granted";
}

function getClothingTip(main, temp){
  const w = (main || "").toLowerCase();
  if(w.includes("rain") || w.includes("drizzle")) return "Tip: lleva paraguas ☔";
  if(w.includes("thunderstorm")) return "Tip: evita salir si hay tormenta ⛈️";
  if(w.includes("snow")) return "Tip: usa abrigo y guantes 🧤";
  if(temp <= 10) return "Tip: hace frío, usa chamarra 🧥";
  if(temp >= 30) return "Tip: hidrátate y usa gorra 🧢";
  return "Tip: clima agradable 😎";
}

async function sendWeatherNotification(){
  try{
    if(!currentWeatherData) return;

    const city = `${currentWeatherData.name}, ${currentWeatherData.sys.country}`;
    const desc = currentWeatherData.weather[0].description;
    const icon = currentWeatherData.weather[0].icon;
    const main = currentWeatherData.weather[0].main;
    const temp = Math.round(currentWeatherData.main.temp);

    const tip = getClothingTip(main, temp);

    const title = `🌤️ Clima en ${currentWeatherData.name}`;
    const body = `${desc.charAt(0).toUpperCase() + desc.slice(1)} • ${temp}${getUnitSymbol()} • ${tip}`;

    const iconUrl = `https://openweathermap.org/img/wn/${icon}@2x.png`;

    const reg = await navigator.serviceWorker.getRegistration();
    if(!reg) return;

    reg.showNotification(title, {
      body,
      icon: iconUrl,
      badge: iconUrl,
      vibrate: [120, 60, 120],
      tag: "clima-pro-notify",
      renotify: true
    });
  }catch(err){
    console.error("Error enviando notificación:", err);
  }
}

function startNotificationLoop(){
  stopNotificationLoop();

  notifyTimer = setInterval(() => {
    const enabled = localStorage.getItem("notifyEnabled") === "true";
    if(!enabled) return;
    sendWeatherNotification();
  }, NOTIFY_INTERVAL_MINUTES * 60 * 1000);
}

function stopNotificationLoop(){
  if(notifyTimer){
    clearInterval(notifyTimer);
    notifyTimer = null;
  }
}

// ===== Fondo dinámico =====
function setDynamicBackground(weatherMain, iconCode){
  if(!bgOverlay) return;

  // Limpiar clases previas
  bgOverlay.className = "bg-overlay";

  // iconCode termina con d o n (day/night)
  const isNight = iconCode && iconCode.endsWith("n");

  let cls = "";

  // Normalizar
  const w = (weatherMain || "").toLowerCase();

  if(w.includes("clear")){
    cls = isNight ? "bg-clear-night" : "bg-clear-day";
  } else if(w.includes("clouds")){
    cls = "bg-clouds";
  } else if(w.includes("rain") || w.includes("drizzle")){
    cls = "bg-rain";
  } else if(w.includes("thunderstorm")){
    cls = "bg-thunder";
  } else if(w.includes("snow")){
    cls = "bg-snow";
  } else if(
    w.includes("mist") ||
    w.includes("fog") ||
    w.includes("haze") ||
    w.includes("smoke") ||
    w.includes("dust") ||
    w.includes("sand") ||
    w.includes("ash") ||
    w.includes("squall") ||
    w.includes("tornado")
  ){
    cls = "bg-mist";
  } else {
    cls = isNight ? "bg-clear-night" : "bg-clear-day";
  }

  bgOverlay.classList.add(cls);
  bgOverlay.classList.add("active");
}

// ===== API Calls =====
async function fetchWeatherByCity(city){
  try{
    showLoader(true);
    setStatus("Buscando clima...");

    const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${unit}&lang=es`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${unit}&lang=es`;

    const [weatherRes, forecastRes] = await Promise.all([
      fetch(weatherUrl),
      fetch(forecastUrl)
    ]);

    if(!weatherRes.ok || !forecastRes.ok){
      throw new Error("No se encontró la ciudad o error en API.");
    }

    const w = await weatherRes.json();
    const f = await forecastRes.json();

    renderWeather(w);
    renderForecast(f);
    renderTempChart(f);

    // ✅ Guardar para notificaciones
    currentWeatherData = w;

    localStorage.setItem("lastCity", city);

    setLastUpdate();
    setStatus("Listo.");
  }catch(err){
    console.error(err);
    setStatus("Error: No se pudo obtener el clima.");
  }finally{
    showLoader(false);
  }
}

async function fetchWeatherByLocation(){
  if(!navigator.geolocation){
    setStatus("Tu navegador no soporta GPS.");
    return;
  }

  setStatus("Obteniendo ubicación...");
  showLoader(true);

  navigator.geolocation.getCurrentPosition(async (pos) => {
    try{
      const { latitude, longitude } = pos.coords;

      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=${unit}&lang=es`;
      const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=${unit}&lang=es`;

      const [weatherRes, forecastRes] = await Promise.all([
        fetch(weatherUrl),
        fetch(forecastUrl)
      ]);

      if(!weatherRes.ok || !forecastRes.ok){
        throw new Error("Error al obtener clima por ubicación.");
      }

      const w = await weatherRes.json();
      const f = await forecastRes.json();

      renderWeather(w);
      renderForecast(f);
      renderTempChart(f);

      // ✅ Guardar para notificaciones
      currentWeatherData = w;

      localStorage.setItem("lastCity", w.name);

      setLastUpdate();
      setStatus("Listo.");
    }catch(err){
      console.error(err);
      setStatus("Error al obtener clima por GPS.");
    }finally{
      showLoader(false);
    }
  }, () => {
    showLoader(false);
    setStatus("Permiso de GPS denegado.");
  });
}

// ===== Render UI =====
function renderWeather(data){
  const city = `${data.name}, ${data.sys.country}`;
  const desc = data.weather[0].description;
  const icon = data.weather[0].icon;
  const main = data.weather[0].main;

  cityNameEl.textContent = city;
  weatherDescEl.textContent = desc.charAt(0).toUpperCase() + desc.slice(1);

  weatherIconEl.src = `https://openweathermap.org/img/wn/${icon}@2x.png`;
  weatherIconEl.alt = desc;

  tempEl.textContent = `${Math.round(data.main.temp)}${getUnitSymbol()}`;
  feelsLikeEl.textContent = `${Math.round(data.main.feels_like)}${getUnitSymbol()}`;

  humidityEl.textContent = `${data.main.humidity}%`;
  windEl.textContent = formatWind(data.wind.speed);
  pressureEl.textContent = `${data.main.pressure} hPa`;
  visibilityEl.textContent = `${msToKm(data.visibility)} km`;

  // Fondo dinámico
  setDynamicBackground(main, icon);
}

function renderForecast(data){
  forecastEl.innerHTML = "";

  // Tomamos un pronóstico por día (12:00)
  const daily = data.list.filter(item => item.dt_txt.includes("12:00:00"));

  daily.slice(0, 5).forEach(item => {
    const date = new Date(item.dt * 1000);
    const day = date.toLocaleDateString("es-MX", { weekday: "long" });
    const icon = item.weather[0].icon;
    const desc = item.weather[0].description;
    const temp = Math.round(item.main.temp);

    const col = document.createElement("div");
    col.className = "col-12 col-md-6 col-lg-4";

    col.innerHTML = `
      <div class="forecast-card h-100">
        <div class="d-flex justify-content-between align-items-center">
          <div>
            <div class="forecast-day">${day.charAt(0).toUpperCase() + day.slice(1)}</div>
            <div class="text-white-50 small">${desc}</div>
          </div>
          <img src="https://openweathermap.org/img/wn/${icon}@2x.png" width="52" height="52" alt="${desc}">
        </div>
        <div class="mt-2 forecast-temp">${temp}${getUnitSymbol()}</div>
      </div>
    `;

    forecastEl.appendChild(col);
  });
}

// ===== Chart =====
function renderTempChart(forecastData){
  if(!tempChartCanvas) return;

  // Próximas 8 lecturas (cada 3 horas) => ~24h
  const nextHours = forecastData.list.slice(0, 8);

  const labels = nextHours.map(item => {
    const date = new Date(item.dt * 1000);
    return date.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
  });

  const temps = nextHours.map(item => Math.round(item.main.temp));

  if(tempChart){
    tempChart.destroy();
    tempChart = null;
  }

  tempChart = new Chart(tempChartCanvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: `Temperatura (${getUnitSymbol()})`,
          data: temps,
          tension: 0.35,
          fill: true,
          pointRadius: 4,
          pointHoverRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: "white"
          }
        }
      },
      scales: {
        x: {
          ticks: { color: "rgba(255,255,255,.75)" },
          grid: { color: "rgba(255,255,255,.08)" }
        },
        y: {
          ticks: {
            color: "rgba(255,255,255,.75)",
            callback: (value) => `${value}${getUnitSymbol()}`
          },
          grid: { color: "rgba(255,255,255,.08)" }
        }
      }
    }
  });
}

// ===== Events =====
btnSearch.addEventListener("click", () => {
  const city = cityInput.value.trim();
  if(city.length < 2){
    setStatus("Escribe una ciudad válida.");
    return;
  }
  fetchWeatherByCity(city);
});

cityInput.addEventListener("keydown", (e) => {
  if(e.key === "Enter"){
    btnSearch.click();
  }
});

btnGps.addEventListener("click", () => {
  fetchWeatherByLocation();
});

btnUnit.addEventListener("click", () => {
  unit = unit === "metric" ? "imperial" : "metric";
  localStorage.setItem("unit", unit);
  btnUnit.textContent = unit === "metric" ? "°C" : "°F";

  const lastCity = localStorage.getItem("lastCity");
  if(lastCity){
    fetchWeatherByCity(lastCity);
  }
});

// ============================================================
// ✅ EVENTO BOTÓN NOTIFICACIONES
// ============================================================
if(btnNotify){
  btnNotify.addEventListener("click", async () => {
    const enabled = localStorage.getItem("notifyEnabled") === "true";

    if(enabled){
      localStorage.setItem("notifyEnabled", "false");
      setNotifyButtonUI(false);
      stopNotificationLoop();
      setStatus("Notificaciones desactivadas.");
      return;
    }

    const ok = await requestNotificationPermission();
    if(!ok){
      setNotifyButtonUI(false);
      return;
    }

    localStorage.setItem("notifyEnabled", "true");
    setNotifyButtonUI(true);
    setStatus("Notificaciones activadas 🔔");

    // Enviar una inmediata
    sendWeatherNotification();

    // Iniciar loop
    startNotificationLoop();
  });
}

// ============================================================
// ✅ Auto start notify loop si estaba activo
// ============================================================
if(localStorage.getItem("notifyEnabled") === "true"){
  startNotificationLoop();
}

// ===== Auto load last city =====
const lastCity = localStorage.getItem("lastCity");
if(lastCity){
  fetchWeatherByCity(lastCity);
}else{
  fetchWeatherByCity("Ciudad de México");
}
  