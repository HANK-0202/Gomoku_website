
const board = document.getElementById("board");
const statusText = document.getElementById("status");
const restartButton = document.getElementById("restart");
const difficultySelect = document.getElementById("difficulty");

const SIZE = 15;

let gameBoard = [];
let gameOver = false;
let thinking = false;
let moveHistory = [];
let aiTimer = null;

// 建立悔棋按鈕
let undoButton = document.getElementById("undo");

if (!undoButton) {
    undoButton = document.createElement("button");
    undoButton.textContent = "悔棋";
    undoButton.id = "undo";
    restartButton.insertAdjacentElement("afterend", undoButton);
}

// 建立棋盤
function createBoard() {
    if (aiTimer !== null) {
        clearTimeout(aiTimer);
        aiTimer = null;
    }

    board.innerHTML = "";
    gameBoard = [];
    moveHistory = [];
    gameOver = false;
    thinking = false;

    for (let row = 0; row < SIZE; row++) {
        gameBoard[row] = [];

        for (let col = 0; col < SIZE; col++) {
            gameBoard[row][col] = 0;

            const cell = document.createElement("div");
            cell.classList.add("cell");

            cell.style.left =
                `${col / (SIZE - 1) * 100}%`;

            cell.style.top =
                `${row / (SIZE - 1) * 100}%`;

            cell.addEventListener("click", () => {
                playerMove(row, col);
            });

            board.appendChild(cell);
        }
    }

    statusText.textContent = "輪到你下棋！";
}

// 放置棋子
function putStone(row, col, player) {
    gameBoard[row][col] = player;

    const cell = board.children[row * SIZE + col];
    const stone = document.createElement("div");

    stone.classList.add(
        "stone",
        player === 1 ? "black" : "white"
    );

    cell.appendChild(stone);

    moveHistory.push({ row, col, player });
}

// 玩家下棋
function playerMove(row, col) {
    if (
        gameOver ||
        thinking ||
        gameBoard[row][col] !== 0
    ) {
        return;
    }

    putStone(row, col, 1);

    if (checkWin(row, col, 1)) {
        endGame("恭喜你！你贏了！");
        return;
    }

    if (isBoardFull()) {
        endGame("平手！");
        return;
    }

    thinking = true;
    statusText.textContent = "電腦思考中...";

    aiTimer = setTimeout(() => {
        aiTimer = null;
        computerMove();
    }, 450);
}

// 電腦下棋
function computerMove() {
    if (gameOver) return;

    const move = getAIMove();

    if (!move) {
        endGame("平手！");
        return;
    }

    putStone(move.row, move.col, 2);

    if (checkWin(move.row, move.col, 2)) {
        endGame("電腦獲勝！再挑戰一次吧！");
        return;
    }

    if (isBoardFull()) {
        endGame("平手！");
        return;
    }

    thinking = false;
    statusText.textContent = "輪到你下棋！";
}

// 勝負判斷
function checkWin(row, col, player) {
    const directions = [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1]
    ];

    for (const [dr, dc] of directions) {
        let count = 1;

        for (const sign of [-1, 1]) {
            let r = row + dr * sign;
            let c = col + dc * sign;

            while (
                r >= 0 && r < SIZE &&
                c >= 0 && c < SIZE &&
                gameBoard[r][c] === player
            ) {
                count++;
                r += dr * sign;
                c += dc * sign;
            }
        }

        if (count >= 5) return true;
    }

    return false;
}

// 棋盤是否已滿
function isBoardFull() {
    return gameBoard.every(
        row => row.every(cell => cell !== 0)
    );
}

// 結束遊戲
function endGame(message) {
    gameOver = true;
    thinking = false;

    if (aiTimer !== null) {
        clearTimeout(aiTimer);
        aiTimer = null;
    }

    statusText.textContent = message;
}

// 搜尋附近是否有棋子
function hasNearbyStone(row, col) {
    for (let r = row - 2; r <= row + 2; r++) {
        for (let c = col - 2; c <= col + 2; c++) {
            if (
                r >= 0 && r < SIZE &&
                c >= 0 && c < SIZE &&
                gameBoard[r][c] !== 0
            ) {
                return true;
            }
        }
    }

    return false;
}

// 評估連線型態
function evaluateDirection(row, col, player, dr, dc) {
    let count = 1;
    let openEnds = 0;

    for (const sign of [-1, 1]) {
        let r = row + dr * sign;
        let c = col + dc * sign;

        while (
            r >= 0 && r < SIZE &&
            c >= 0 && c < SIZE &&
            gameBoard[r][c] === player
        ) {
            count++;
            r += dr * sign;
            c += dc * sign;
        }

        if (
            r >= 0 && r < SIZE &&
            c >= 0 && c < SIZE &&
            gameBoard[r][c] === 0
        ) {
            openEnds++;
        }
    }

    if (count >= 5) return 1000000;
    if (count === 4 && openEnds === 2) return 100000;
    if (count === 4 && openEnds === 1) return 15000;
    if (count === 3 && openEnds === 2) return 6000;
    if (count === 3 && openEnds === 1) return 700;
    if (count === 2 && openEnds === 2) return 300;
    if (count === 2 && openEnds === 1) return 50;

    return count * 5;
}

// 評估一個位置
function evaluatePosition(row, col, player) {
    const directions = [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1]
    ];

    let score = 0;

    gameBoard[row][col] = player;

    for (const [dr, dc] of directions) {
        score += evaluateDirection(
            row, col, player, dr, dc
        );
    }

    gameBoard[row][col] = 0;

    return score;
}

// 判斷某個位置是否能直接獲勝
function wouldWin(row, col, player) {
    gameBoard[row][col] = player;

    const result = checkWin(row, col, player);

    gameBoard[row][col] = 0;

    return result;
}

// AI 選棋
function getAIMove() {
    const difficulty = difficultySelect.value;
    const candidates = [];

    // 找出附近所有空位
    for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
            if (
                gameBoard[row][col] === 0 &&
                hasNearbyStone(row, col)
            ) {
                candidates.push({ row, col });
            }
        }
    }

    // 第一手下在中央
    if (candidates.length === 0) {
        return { row: 7, col: 7 };
    }

    // 所有難度都會優先尋找自己的獲勝位置
    for (const move of candidates) {
        if (wouldWin(move.row, move.col, 2)) {
            return move;
        }
    }

    // 所有難度都會阻止玩家立即獲勝
    for (const move of candidates) {
        if (wouldWin(move.row, move.col, 1)) {
            return move;
        }
    }

    const scoredMoves = [];

    for (const move of candidates) {
        const attack = evaluatePosition(
            move.row, move.col, 2
        );

        const defense = evaluatePosition(
            move.row, move.col, 1
        );

        let score;

        if (difficulty === "easy") {
            // 簡單：重視防守，穩定選擇較好的棋步
            score = attack * 0.75 + defense * 1.0;
        } else if (difficulty === "medium") {
            // 中等：攻守平衡，但不一定選最高分
            score = attack * 0.95 + defense * 1.0;
        } else {
            // 困難：更積極進攻與防守
            score = attack * 1.2 + defense * 1.15;
        }

        // 中央位置加分
        score += 14 -
            Math.abs(move.row - 7) -
            Math.abs(move.col - 7);

        scoredMoves.push({
            row: move.row,
            col: move.col,
            score
        });
    }

    scoredMoves.sort((a, b) => b.score - a.score);

    // 簡單模式：直接選擇最高分，不再隨機亂下
    if (difficulty === "easy") {
        return scoredMoves[0];
    }

    // 中等模式：在接近最佳的前三個選擇中挑選
    if (difficulty === "medium") {
        const bestScore = scoredMoves[0].score;

        const choices = scoredMoves.filter(move =>
            move.score >= bestScore * 0.85
        ).slice(0, 3);

        return choices[
            Math.floor(Math.random() * choices.length)
        ];
    }

    // 困難模式：選擇最高分位置
    return scoredMoves[0];
}

// 悔棋
function undoMove() {
    if (thinking || moveHistory.length < 2) {
        return;
    }

    // 允許遊戲結束後悔棋
    gameOver = false;

    const computerLast = moveHistory.pop();
    const playerLast = moveHistory.pop();

    gameBoard[computerLast.row][computerLast.col] = 0;
    gameBoard[playerLast.row][playerLast.col] = 0;

    board.children[
        computerLast.row * SIZE + computerLast.col
    ].innerHTML = "";

    board.children[
        playerLast.row * SIZE + playerLast.col
    ].innerHTML = "";

    statusText.textContent = "已悔棋，輪到你下棋！";
}

// 按鈕事件
restartButton.addEventListener("click", createBoard);
undoButton.addEventListener("click", undoMove);

// 啟動遊戲
createBoard();




