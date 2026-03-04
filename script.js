// --- VARIABLES ---
let balance = 200.69;
let playing = false;
let multiplier = 1.00;
let crashPoint;
let interval;
let historyList = [];
let canvas = document.getElementById("graph");
let ctx = canvas.getContext("2d");

// --- RESIZE CANVAS ---
window.addEventListener("resize", () => {
    canvas.width = window.innerWidth - 20;
    canvas.height = 250;
    ctx.clearRect(0,0,canvas.width,canvas.height);
});
canvas.width = window.innerWidth - 20;
canvas.height = 250;

// --- BALANCE UPDATE ---
function updateBalance(){document.querySelector(".balance").innerText = balance.toFixed(2)+" KES";}

// --- DEPOSIT/WITHDRAW ---
document.querySelector(".deposit-button").addEventListener("click",()=>{
    let amt = parseFloat(prompt("Enter deposit amount KES:"));
    if(isNaN(amt)||amt<=0)return alert("Invalid amount!");
    balance+=amt; updateBalance(); alert("Deposited: "+amt.toFixed(2)+" KES");
});
document.querySelector(".withdraw-button").addEventListener("click",()=>{
    let amt = parseFloat(prompt("Enter withdraw amount KES:"));
    if(isNaN(amt)||amt<=0)return alert("Invalid amount!");
    if(amt>balance)return alert("Insufficient balance!");
    balance-=amt; updateBalance(); alert("Withdrawn: "+amt.toFixed(2)+" KES");
});

// --- AUTH ---
const registerForm = document.querySelector(".register-form");
const loginForm = document.querySelector(".login-form");
const gameContainer = document.querySelector(".game-container");
document.getElementById("show-login").addEventListener("click",()=>{registerForm.style.display="none";loginForm.style.display="block";});
document.getElementById("show-register").addEventListener("click",()=>{loginForm.style.display="none";registerForm.style.display="block";});

document.getElementById("register-btn").addEventListener("click",()=>{
    let u=document.getElementById("reg-username").value,p=document.getElementById("reg-phone").value,w=document.getElementById("reg-password").value;
    if(!u||!p||!w)return alert("All fields required!");
    localStorage.setItem("aviatorUser",JSON.stringify({username:u,phone:p,password:w}));
    alert("Registration successful! Please log in.");registerForm.style.display="none";loginForm.style.display="block";
});

document.getElementById("login-btn").addEventListener("click",()=>{
    let u=document.getElementById("login-username").value,w=document.getElementById("login-password").value;
    let saved=JSON.parse(localStorage.getItem("aviatorUser"));
    if(!saved)return alert("No registered user found!");
    if(u===saved.username && w===saved.password){
        alert("Login successful! Enjoy the game.");
        document.querySelector(".auth-container").style.display="none";
        gameContainer.style.display="block";
    } else alert("Incorrect username or password!");
});

// --- DRAW CURVE ---
function drawCurve(x,y){ctx.lineTo(x,y);ctx.strokeStyle="#ff2e63";ctx.lineWidth=4;ctx.stroke();}

// --- BET PANEL ---
let betPanel=document.querySelector(".bet-panel");
let minusBtn=betPanel.querySelector(".minus");
let plusBtn=betPanel.querySelector(".plus");
let betAmountSpan=betPanel.querySelector(".bet-amount");
let betButton=betPanel.querySelector(".bet-button");
let currentBet=20;
function updateDisplay(){betAmountSpan.innerText=currentBet.toFixed(2);betButton.innerText=`Bet ${currentBet.toFixed(2)} KES`;}
updateDisplay();
minusBtn.addEventListener("click",()=>{if(currentBet>1){currentBet-=1;updateDisplay();}});
plusBtn.addEventListener("click",()=>{currentBet+=1;updateDisplay();});
betButton.addEventListener("click",()=>{
    if(playing)return;
    if(balance<currentBet)return alert("Insufficient balance");
    balance-=currentBet; updateBalance(); alert("Bet placed: "+currentBet.toFixed(2)+" KES");
});

// --- CASHOUT (game continues after cashout) ---
function cashOut(){
    if(!playing || this.cashedOut) return;
    let winnings = currentBet * multiplier;
    balance += winnings;
    updateBalance();

    this.cashedOut = true;

    document.querySelector(".multiplier").innerText = "💰 " + winnings.toFixed(2) + " KES";

    setTimeout(() => {
        if(playing) document.querySelector(".multiplier").innerText = multiplier.toFixed(2) + "x";
    }, 2000);
}

// --- SAFE CASHOUT LINE ---
function drawSafeCashoutLine(safeCashout){if(!safeCashout)return;let y=canvas.height-(Math.pow(safeCashout,1.6)*15);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(canvas.width,y);ctx.strokeStyle="#00ff66";ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.stroke();ctx.setLineDash([]);}

// --- EXACT CRASH PREDICTOR (10s warning + countdown) ---
function setupExactPredictor() {
    const warningDiv = document.querySelector(".predict-warning");
    const safeCashoutDiv = document.querySelector(".safe-cashout");
    const predictionDiv = document.querySelector(".prediction");
    const countdownBar = document.querySelector(".countdown-bar");

    predictionDiv.innerText = "Crash at: " + crashPoint + "x";
    let safeCashout = (crashPoint * 0.85).toFixed(2);
    safeCashoutDiv.innerText = "Safe cashout: " + safeCashout + "x";
    drawSafeCashoutLine(safeCashout);

    countdownBar.style.width = "0%";
    let stepsToCrash = (crashPoint - multiplier) / 0.03;
    let timeToCrashMs = stepsToCrash * 80;
    let warningTime = timeToCrashMs - 10000;

    if (warningTime > 0) {
        setTimeout(() => {
            warningDiv.innerText = "⚠️ Crash in 10 seconds!";
            let start = Date.now();
            const duration = 10000;
            const intervalBar = setInterval(() => {
                let elapsed = Date.now() - start;
                let percent = Math.min((elapsed / duration) * 100, 100);
                countdownBar.style.width = percent + "%";
                if (percent >= 100) clearInterval(intervalBar);
            }, 50);
        }, warningTime);
    } else {
        countdownBar.style.width = "100%";
    }
}

// --- START ROUND ---
function startRound() {
    this.cashedOut = false; // reset for new round
    multiplier = 1.00;
    crashPoint = (Math.random() * 8 + 1).toFixed(2);
    playing = true;
    setupExactPredictor();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.beginPath();
    ctx.moveTo(0,canvas.height);

    const intervalMs = 80;
    const increment = 0.03;

    interval = setInterval(() => {
        multiplier += increment;
        document.querySelector(".multiplier").innerText = multiplier.toFixed(2) + "x";
        let x = multiplier * 40;
        let y = canvas.height - (Math.pow(multiplier, 1.6) * 15);
        drawCurve(x, y);
        if(multiplier >= crashPoint) crash();
    }, intervalMs);
}

// --- NEXT ROUND TIMER ---
function startNextRoundTimer(seconds = 5) {
    const timerSpan = document.getElementById("timer");
    let timeLeft = seconds;
    timerSpan.innerText = timeLeft;

    const countdownInterval = setInterval(() => {
        timeLeft--;
        timerSpan.innerText = timeLeft;
        if (timeLeft <= 0) {
            clearInterval(countdownInterval);
        }
    }, 1000);
}

// --- NEXT ROUND ---
function nextRound(){
    startNextRoundTimer(5); 
    setTimeout(() => { startRound(); }, 5000);
}

// --- CRASH ---
function crash(){
    clearInterval(interval); 
    playing=false;
    document.querySelector(".multiplier").innerText="💥 "+crashPoint+"x";
    historyList.unshift(crashPoint+"x");
    if(historyList.length>10) historyList.pop();
    let historyDiv=document.querySelector(".history"); 
    historyDiv.innerHTML="";
    historyList.forEach(h=>{
        let span=document.createElement("span");
        span.innerText=h;
        historyDiv.appendChild(span);
    });
    nextRound();
}

// --- INITIALIZE ---
updateBalance();
startRound();