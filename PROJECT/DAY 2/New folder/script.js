// ---------- 1. DATA ----------
// We keep two lists: foods and weights.
// localStorage saves them in the browser so they stay after refresh.
let foods = JSON.parse(localStorage.getItem("foods")) || [];
let weights = JSON.parse(localStorage.getItem("weights")) || [];

function saveData() {
  localStorage.setItem("foods", JSON.stringify(foods));
  localStorage.setItem("weights", JSON.stringify(weights));
}

// Today's date like "2026-12-11"
function today() {
  return new Date().toISOString().slice(0, 10);
}

// How many days ago was this date?
function daysAgo(date) {
  let difference = new Date(today()) - new Date(date);
  return Math.round(difference / (1000 * 60 * 60 * 24));
}

// ---------- 2. SWITCH PAGES ----------
function showPage(pageId) {
  let pages = document.querySelectorAll(".page");
  for (let i = 0; i < pages.length; i++) {
    pages[i].classList.remove("active");
  }
  document.getElementById(pageId).classList.add("active");
  updateAll();
}

// ---------- 3. LOGGING ----------
function addFood() {
  let name = document.getElementById("foodName").value;
  let calories = Number(document.getElementById("foodCal").value);
  let protein = Number(document.getElementById("foodPro").value);

  if (name === "" || calories === 0) {
    alert("Please enter a food name and calories");
    return;
  }

  foods.push({ date: today(), name: name, calories: calories, protein: protein });
  saveData();

  document.getElementById("foodName").value = "";
  document.getElementById("foodCal").value = "";
  document.getElementById("foodPro").value = "";
  updateAll();
}

function addWeight() {
  let value = Number(document.getElementById("weightInput").value);

  if (value === 0) {
    alert("Please enter your weight");
    return;
  }

  weights.push({ date: today(), kg: value });
  saveData();
  document.getElementById("weightInput").value = "";
  updateAll();
}

// ---------- 4. DASHBOARD ----------
function updateDashboard() {
  let totalCalories = 0;
  let totalProtein = 0;
  let list = "";

  for (let i = 0; i < foods.length; i++) {
    if (foods[i].date === today()) {
      totalCalories += foods[i].calories;
      totalProtein += foods[i].protein;
      list += "<li>" + foods[i].name + " - " + foods[i].calories + " kcal</li>";
    }
  }

  document.getElementById("dCalories").textContent = totalCalories;
  document.getElementById("dProtein").textContent = totalProtein;
  document.getElementById("foodList").innerHTML = list;

  if (weights.length > 0) {
    document.getElementById("dWeight").textContent = weights[weights.length - 1].kg;
  }
}

// ---------- 5. HELPER: weights from the last N days ----------
function recentWeights(days) {
  let result = [];
  for (let i = 0; i < weights.length; i++) {
    if (daysAgo(weights[i].date) < days) {
      result.push(weights[i]);
    }
  }
  return result;
}

// Weight change per day = (last weight - first weight) / days between them
function changePerDay(list) {
  if (list.length < 2) return null;
  let first = list[0];
  let last = list[list.length - 1];
  let days = daysAgo(first.date) - daysAgo(last.date);
  if (days === 0) return null;
  return (last.kg - first.kg) / days;
}

// ---------- 6. FORECAST ----------
function updateForecast() {
  let list = recentWeights(28);
  let perDay = changePerDay(list);
  let text = document.getElementById("forecastText");

  if (perDay === null) {
    text.textContent = "Add at least 2 weights on different days.";
    return;
  }

  let current = list[list.length - 1].kg;
  let in8Weeks = current + perDay * 56; // 56 days = 8 weeks

  text.innerHTML =
    "Change per week: <b>" + (perDay * 7).toFixed(2) + " kg</b><br>" +
    "Weight in 8 weeks: <b>" + in8Weeks.toFixed(1) + " kg</b>";

  drawChart(list, in8Weeks);
}

// Draw a very simple line chart with SVG
function drawChart(list, future) {
  let all = list.map(function (w) { return w.kg; });
  all.push(future);
  let low = Math.min(...all) - 1;
  let high = Math.max(...all) + 1;

  // Turn a weight into a y position (bigger weight = higher on screen)
  function y(kg) { return 140 - ((kg - low) / (high - low)) * 130; }

  let points = "";
  for (let i = 0; i < list.length; i++) {
    let x = 10 + (i / list.length) * 180;
    points += x + "," + y(list[i].kg) + " ";
  }

  let lastX = 10 + ((list.length - 1) / list.length) * 180;
  let lastY = y(list[list.length - 1].kg);

  document.getElementById("chart").innerHTML =
    '<polyline points="' + points + '" fill="none" stroke="white" stroke-width="2"/>' +
    '<line x1="' + lastX + '" y1="' + lastY + '" x2="290" y2="' + y(future) +
    '" stroke="#4dd6c8" stroke-width="2" stroke-dasharray="5"/>';
}

// ---------- 7. PLATEAU ----------
function updatePlateau() {
  let list = recentWeights(14);
  let perDay = changePerDay(list);
  let text = document.getElementById("plateauText");

  if (perDay === null) {
    text.textContent = "Add at least 2 weights in the last 14 days.";
    return;
  }

  let change = perDay * 14;

  if (Math.abs(change) < 0.3) {
    text.innerHTML =
      "<b>Plateau detected!</b> Your weight changed only " + change.toFixed(2) + " kg in 14 days.<br><br>" +
      "Try this:<ul>" +
      "<li>Change your calories by about 200</li>" +
      "<li>Eat enough protein</li>" +
      "<li>Take a deload week</li></ul>";
  } else {
    text.innerHTML = "No plateau. Your weight changed " + change.toFixed(2) + " kg in 14 days.";
  }
}

// ---------- 8. WHAT-IF ----------
function updateWhatIf() {
  let calories = Number(document.getElementById("slider").value);
  document.getElementById("slideValue").textContent = calories;

  let maintenance = 2500;                  // calories needed to stay the same weight
  let extra = calories - maintenance;      // extra (or fewer) calories per day
  let kgChange = (extra * 56) / 7700;      // 7700 calories is about 1 kg of body weight

  let current = weights.length > 0 ? weights[weights.length - 1].kg : 70;
  let result = current + kgChange;

  document.getElementById("whatifText").innerHTML =
    "In 8 weeks you may weigh about <b>" + result.toFixed(1) + " kg</b> (" +
    (kgChange >= 0 ? "+" : "") + kgChange.toFixed(1) + " kg).";
}

// ---------- 9. DEMO DATA AND CLEAR ----------
function loadDemo() {
  weights = [];
  foods = [];
  for (let i = 27; i >= 0; i--) {
    let d = new Date();
    d.setDate(d.getDate() - i);
    let date = d.toISOString().slice(0, 10);

    // first 14 days weight goes down, last 14 days stays flat (plateau)
    let kg = i > 13 ? 80 - (27 - i) * 0.1 : 78.7;
    weights.push({ date: date, kg: Number(kg.toFixed(1)) });
    foods.push({ date: date, name: "Meal", calories: 2200, protein: 120 });
  }
  saveData();
  updateAll();
}

function clearAll() {
  foods = [];
  weights = [];
  saveData();
  updateAll();
}

// ---------- 10. START ----------
function updateAll() {
  updateDashboard();
  updateForecast();
  updatePlateau();
  updateWhatIf();
}

showPage("dashboard");
