const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const MAP_SIZE = 6000;
const MAX_PLAYERS = 20;

let rooms = {};
let bullets = [];

function createPlayer(id, name) {
  return {
    id,
    name,
    x: Math.random() * MAP_SIZE,
    y: Math.random() * MAP_SIZE,
    angle: 0,
    hp: 100,
    kills: 0,
    deaths: 0,
    alive: true
  };
}

io.on("connection", socket => {
  socket.on("join", name => {
    let roomId = Object.keys(rooms).find(
      r => rooms[r].length < MAX_PLAYERS
    );

    if (!roomId) {
      roomId = "room_" + Date.now();
      rooms[roomId] = [];
    }

    socket.join(roomId);

    const player = createPlayer(socket.id, name);
    rooms[roomId].push(player);

    socket.emit("init", {
      id: socket.id,
      mapSize: MAP_SIZE
    });

    socket.on("update", d => {
      if (!player.alive) return;
      player.x = d.x;
      player.y = d.y;
      player.angle = d.angle;
    });

    socket.on("shoot", () => {
      if (!player.alive) return;
      bullets.push({
        x: player.x,
        y: player.y,
        angle: player.angle,
        owner: player.id,
        room: roomId
      });
    });

    socket.on("disconnect", () => {
      rooms[roomId] = rooms[roomId].filter(p => p.id !== socket.id);
    });
  });
});

/* ===== GAME LOOP ===== */
setInterval(() => {
  bullets.forEach(b => {
    b.x += Math.cos(b.angle) * 12;
    b.y += Math.sin(b.angle) * 12;

    const roomPlayers = rooms[b.room];
    if (!roomPlayers) return;

    roomPlayers.forEach(p => {
      if (p.id !== b.owner && p.alive) {
        if (Math.hypot(p.x - b.x, p.y - b.y) < 22) {
          p.hp -= 25;
          b.hit = true;

          if (p.hp <= 0) {
            p.alive = false;
            p.deaths++;

            const killer = roomPlayers.find(x => x.id === b.owner);
            if (killer) killer.kills++;

            setTimeout(() => {
              p.hp = 100;
              p.alive = true;
              p.x = Math.random() * MAP_SIZE;
              p.y = Math.random() * MAP_SIZE;
            }, 3000);
          }
        }
      }
    });
  });

  bullets = bullets.filter(b => !b.hit);

  for (let r in rooms) {
    io.to(r).emit("state", {
      players: rooms[r],
      bullets: bullets.filter(b => b.room === r)
    });
  }
}, 1000 / 30);

server.listen(process.env.PORT || 3000);
