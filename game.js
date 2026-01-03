const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = innerWidth;
canvas.height = innerHeight;

const socket = io();

let myId;
let mapSize;
let players = [];
let bullets = [];
let camera = { x: 0, y: 0 };
let mouse = { x: 0, y: 0 };
let moving = false;
let myName = "";

function startGame() {
  myName = document.getElementById("nameInput").value.trim();
  if (!myName) return alert("Nhập tên!");

  document.getElementById("menu").style.display = "none";
  socket.emit("join", myName);
}

socket.on("init", d => {
  myId = d.id;
  mapSize = d.mapSize;
});

socket.on("state", d => {
  players = d.players;
  bullets = d.bullets;
});

addEventListener("mousemove", e => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

addEventListener("mousedown", e => {
  if (e.button === 0) moving = true;
  if (e.button === 2) socket.emit("shoot");
});
addEventListener("mouseup", () => moving = false);
addEventListener("contextmenu", e => e.preventDefault());

document.getElementById("fireBtn").onclick = () => socket.emit("shoot");

function loop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const me = players.find(p => p.id === myId);
  if (!me) return requestAnimationFrame(loop);

  const angle = Math.atan2(
    mouse.y - canvas.height / 2,
    mouse.x - canvas.width / 2
  );

  if (moving && me.alive) {
    camera.x += Math.cos(angle) * 5;
    camera.y += Math.sin(angle) * 5;
  }

  socket.emit("update", {
    x: camera.x,
    y: camera.y,
    angle
  });

  // MAP
  ctx.fillStyle = "#333";
  ctx.fillRect(-camera.x, -camera.y, mapSize, mapSize);

  // BULLETS
  bullets.forEach(b => {
    ctx.fillStyle = "yellow";
    ctx.beginPath();
    ctx.arc(
      canvas.width / 2 + b.x - camera.x,
      canvas.height / 2 + b.y - camera.y,
      4, 0, Math.PI * 2
    );
    ctx.fill();
  });

  // PLAYERS
  players.forEach(p => {
    ctx.save();
    ctx.translate(
      canvas.width / 2 + p.x - camera.x,
      canvas.height / 2 + p.y - camera.y
    );
    ctx.rotate(p.angle);

    ctx.fillStyle = p.id === myId ? "gold" : "deepskyblue";
    ctx.fillRect(-15, -10, 30, 20);
    ctx.restore();

    // NAME
    ctx.fillStyle = "white";
    ctx.font = "12px Arial";
    ctx.fillText(
      p.name,
      canvas.width / 2 + p.x - camera.x - 15,
      canvas.height / 2 + p.y - camera.y - 35
    );
  });

  requestAnimationFrame(loop);
}

loop();
