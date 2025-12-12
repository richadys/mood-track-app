// app.js - main SPA glue
import { loadCheckins, saveCheckins, loadUser, saveUser } from './storage.js';
import { initChart, draw } from './chart.js';

let checkins = loadCheckins();
const MAX_POINTS = 11;

// --- DOM references ---
const dateInput = document.getElementById("dateInput");
const moodBtns = Array.from(document.querySelectorAll(".mood-btn"));
const feelingsInput = document.getElementById("feelingsInput");
const reflectionInput = document.getElementById("reflectionInput");
const sleepInput = document.getElementById("sleepInput");
const saveBtn = document.getElementById("saveBtn");

const moodLabelBig = document.getElementById("moodLabelBig");
const moodEmojiBig = document.getElementById("moodEmojiBig");
const quoteEl = document.getElementById("quote");
const sleepToday = document.getElementById("sleepToday");
const reflectionToday = document.getElementById("reflectionToday");

const avgMoodLast = document.getElementById("avgMoodLast");
const avgMoodCompare = document.getElementById("avgMoodCompare");
const avgSleepLast = document.getElementById("avgSleepLast");
const avgSleepCompare = document.getElementById("avgSleepCompare");

const selectedDay = document.getElementById("selectedDay");

// --- user ---
const user = loadUser();
document.getElementById("avatarImg").src = user.avatar || "images/default-avatar.png";
document.getElementById("userName").textContent = user.name || "You";

// --- avatar settings wiring ---
const avatarInput = document.getElementById("avatarInput");
const avatarPreview = document.getElementById("settingsAvatarPreview");

avatarInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = () => {
      avatarPreview.src = reader.result; // update preview in settings
      user.avatar = reader.result; // update user object
      document.getElementById("avatarImg").src = reader.result; // update header/avatar display
      saveUser(user); // persist change
    };
    reader.readAsDataURL(file);
  }
});

// --- chart ---
initChart();

let currentMood = null;
moodBtns.forEach(b => {
  b.addEventListener("click", () => {
    moodBtns.forEach(x => x.classList.remove("selected"));
    b.classList.add("selected");
    currentMood = Number(b.dataset.value);
  });
});

// initialize date today
dateInput.value = new Date().toISOString().slice(0,10);

// --- update UI when date changes ---
dateInput.addEventListener("change", () => {
  const selectedDate = dateInput.value;
  const entry = checkins.find(c => c.date === selectedDate);
  updateMainDisplay(entry);
});

// --- form submit ---
document.getElementById("logForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const date = dateInput.value;
  if(!currentMood){ alert("Choose a mood"); return; }
  if(sleepInput.value === ""){ alert("Enter sleep hours"); return; }

  const feelings = (feelingsInput.value || "").split(",").map(s=>s.trim()).filter(Boolean);
  const reflection = reflectionInput.value || "";
  const sleep = Number(sleepInput.value);

  // replace existing for that date
  checkins = checkins.filter(c => c.date !== date);

  const entry = { id: Date.now().toString(36), date, mood: currentMood, feelings, reflection, sleep };
  checkins.push(entry);
  saveCheckins(checkins);
  refreshUI();
  updateMainDisplay(entry);
  showSelected(entry);
});

// --- helpers ---
function refreshUI(){
  // sort asc
  checkins = checkins.sort((a,b) => a.date.localeCompare(b.date));

  // chart: last 11 ascending
  const last11 = checkins.slice(-MAX_POINTS);
  draw(last11, (data) => {
    showSelected(data);
    // also update main display to match clicked bar
    updateMainDisplay(data);
  });

  // averages
  const moodStats = computeAverages(checkins, "mood", 5);
  const sleepStats = computeAverages(checkins, "sleep", 5);

  avgMoodLast.textContent = moodStats.lastAvg !== null ? moodStats.lastAvg.toFixed(2) : "—";
  avgSleepLast.textContent = sleepStats.lastAvg !== null ? `${sleepStats.lastAvg.toFixed(2)} hrs` : "—";

  setCompareElement(avgMoodCompare, moodStats.prevAvg, moodStats.lastAvg, "");
  setCompareElement(avgSleepCompare, sleepStats.prevAvg, sleepStats.lastAvg, "hrs");
}

// update the main display for a given entry
function updateMainDisplay(entry){
  if(entry){
    moodLabelBig.textContent = labelForMood(entry.mood);
    moodEmojiBig.textContent = emojiForMood(entry.mood);
    sleepToday.textContent = `${entry.sleep} hrs`;
    reflectionToday.textContent = entry.reflection || "—";
    quoteEl.textContent = sampleQuote(entry.mood);

    // update form inputs
    sleepInput.value = entry.sleep;
    reflectionInput.value = entry.reflection || "";
    feelingsInput.value = entry.feelings.join(", ");

    // highlight correct mood button
    moodBtns.forEach(b => {
      b.classList.toggle("selected", Number(b.dataset.value) === entry.mood);
    });
    currentMood = entry.mood;
  } else {
    moodLabelBig.textContent = "—";
    moodEmojiBig.textContent = "🙂";
    sleepToday.textContent = "— hrs";
    reflectionToday.textContent = "No reflection";
    quoteEl.textContent = '"Keep going — small steps matter."';

    sleepInput.value = "";
    reflectionInput.value = "";
    feelingsInput.value = "";
    moodBtns.forEach(b => b.classList.remove("selected"));
    currentMood = null;
  }
}

function showSelected(entry){
  if(!entry) { selectedDay.textContent = "Tap a bar to view day details"; return; }
  selectedDay.innerHTML = `
    <div><strong>${entry.date}</strong></div>
    <div>Mood: ${labelForMood(Number(entry.mood))} ${emojiForMood(Number(entry.mood))}</div>
    <div>Feelings: ${entry.feelings.join(", ") || "—"}</div>
    <div>Reflection: ${entry.reflection || "—"}</div>
    <div>Sleep: ${entry.sleep} hrs</div>
  `;
}

function computeAverages(arr, key, count){
  if(!arr.length) return { lastAvg:null, prevAvg:null };
  const sorted = arr.slice().sort((a,b) => a.date.localeCompare(b.date));
  const last = sorted.slice(-count);
  const prev = sorted.slice(-(count*2), -count);
  const avg = xs => xs.length ? xs.reduce((s,x) => s + (Number(x[key]||0)),0)/xs.length : null;
  return { lastAvg: avg(last), prevAvg: avg(prev) };
}

function setCompareElement(el, prev, last, suffix){
  if(prev === null || last === null){ el.textContent = "insufficient data"; el.style.color = ""; return; }
  const diff = last - prev;
  if(diff === 0){ el.textContent = "Same as previous"; el.style.color = "#6b7280"; return; }
  if(diff > 0){ el.textContent = `▲ +${Math.abs(diff).toFixed(2)} ${suffix}`; el.style.color = "#16a34a"; return; }
  el.textContent = `▼ ${Math.abs(diff).toFixed(2)} ${suffix}`; el.style.color = "#ef4444";
}

// --- utilities ---
function labelForMood(val){
  if(val >= 5) return "Very Happy";
  if(val >= 4) return "Happy";
  if(val >= 3) return "Neutral";
  if(val >= 2) return "Sad";
  return "Very Sad";
}
function emojiForMood(val){
  if(val >= 5) return "😁";
  if(val >= 4) return "🙂";
  if(val >= 3) return "😐";
  if(val >= 2) return "😕";
  return "😫";
}
function sampleQuote(moodVal){
  const q = {
    5: "When your heart is full, share your light with the world.",
    4: "Happiness is a direction, not a place.",
    3: "Calm is a superpower; practice it.",
    2: "The pain you feel today is the strength you feel tomorrow.",
    1: "Tears come from the heart, and not from the brain."
  };
  return q[moodVal] || q[3];
}

// --- settings modal wiring ---
document.getElementById("openSettings").addEventListener("click", () => {
  const evt = new Event('openSettings');
  window.dispatchEvent(evt);
});

// --- initial render ---
refreshUI();
updateMainDisplay(checkins.find(c => c.date === dateInput.value));
