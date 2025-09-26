import { Server } from "socket.io";
import { Chess } from "chess.js";
import express from "express";
import path from "path";
import http from "http";

const app = express();

const server = http.createServer(app);
const io = new Server(server);

const chess = new Chess();
let players = {};
let currentPlayer = "w";
let gameOver = false;
let winner = null;

app.set("view engine", "ejs");
app.use(express.static(path.join(process.cwd(), "public")));

app.get("/", (req, res) => {
   res.render("index");
});

let count = 0;
io.on("connection", function (socket) {

   console.log("connected");

   if (!players.white) {
      players.white = socket.id;
      socket.emit("playerRole", "w");
   }
   else if (!players.black) {
      players.black = socket.id;
      socket.emit("playerRole", "b");
   }
   else {
      socket.emit("spectator");
   }

   socket.on("disconnect", () => {
      if (socket.id === players.white) {
         delete players.white;
      }
      else if (socket.id === players.black) {
         delete players.black;
      }
   });

   socket.on("move", function (move) {
      if (gameOver) return;
      try {
         if (chess.turn() === 'w' && socket.id !== players.white) return;
         if (chess.turn() === 'b' && socket.id !== players.black) return;

         const result = chess.move(move);
         if (result) {
            if (chess.isGameOver()) {
               gameOver = true;
               
               if (chess.isCheckmate()) {
                  winner = chess.turn() === 'w' ? 'b' : 'w';
               }

            }
            currentPlayer = chess.turn();
            io.emit('move', move);
            io.emit('boardState', chess.fen());
            if (gameOver) {
               io.emit('gameOver', { winner: winner, reason: chess.isCheckmate() ? "checkMate" : "draw/staleman" })
               console.log("gamer Over");
            }
         }
         else {
            console.log("Invalid move", move);
            socket.emit("InvalidMove", move);
         }
      } catch (err) {
         console.error(err);
         socket.emit("InvalidMove", move);
      }
   });
});

server.listen(8080, () => console.log("server Up.."));