const socket = io()
const chess = new Chess();

const boardElement = document.querySelector(".chessboard");

let draggedPiece = null;
let sourceSquare = null;
let playerRole = null;

function renderChessBoard() {

   const board = chess.board();
   boardElement.innerHTML = "";

   board.forEach((row, rowIdx) => {
      row.forEach((square, squareIdx) => {

         const squareElement = document.createElement("div");
         squareElement.classList.add("square", (rowIdx + squareIdx) % 2 == 0 ? "light" : "dark");

         squareElement.dataset.row = rowIdx;
         squareElement.dataset.col = squareIdx;

         if (square) {
            const pieceElement = document.createElement("div");
            pieceElement.classList.add("piece", square.color === 'w' ? "white" : "black");

            pieceElement.innerText = getPieceUnicode(square);
            pieceElement.draggable = playerRole === square.color;

            pieceElement.addEventListener("dragstart", (e) => {
               if (pieceElement.draggable) {
                  draggedPiece = pieceElement;
                  sourceSquare = { row: rowIdx, col: squareIdx };
                  e.dataTransfer.setData("text/plain", "");
               }
            });

            pieceElement.addEventListener("dragend", (e) => {
               draggedPiece = null;
               sourceSquare = null;
            });

            squareElement.append(pieceElement);
         }

         squareElement.addEventListener("dragover", (e) => {
            e.preventDefault();
         });

         squareElement.addEventListener('drop', (e) => {
            e.preventDefault();
            if (draggedPiece) {
               const targetSource = {
                  row: parseInt(squareElement.dataset.row),
                  col: parseInt(squareElement.dataset.col),
               }

               handleMove(sourceSquare, targetSource);
            }
         })
         boardElement.appendChild(squareElement);
      });

   });

   if (playerRole === 'b') {
      boardElement.classList.add('flipped');
   }

}

function getPieceUnicode(piece) {
   const uniCodePices = {
      k: "♔",
      q: "♕",
      r: "♖",
      b: "♗",
      n: "♘",
      p: "♙",
      K: "♚",
      Q: "♛",
      R: "♜",
      B: "♝",
      N: "♞",
      P: "♟"
   }

   return uniCodePices[piece.type] || "";
}

function handleMove(source, target) {
   const move = {
      from: `${String.fromCharCode(97 + source.col)}${8 - source.row}`,
      to: `${String.fromCharCode(97 + target.col)}${8 - target.row}`,
      promotion: 'q'
   }

   socket.emit("move", move)
}

socket.on("playerRole", function (role) {
   playerRole = role;
   renderChessBoard();
})

socket.on("spectator", function () {
   playerRole = null;
   renderChessBoard();
})

socket.on("boardState", function (fen) {
   chess.load(fen);   // load board from FEN
   renderChessBoard();
});

socket.on("gameOver", (data) => {
   alert(`Game Over! ${data.winner ? data.winner + " wins!" : "Draw"} (${data.reason})`);
   document.querySelectorAll(".piece").forEach(p => p.draggable = false);
});


// renderChessBoard();