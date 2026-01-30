document.addEventListener('DOMContentLoaded', () => {
    const boardElement = document.getElementById('game-board');
    const pegCountElement = document.getElementById('peg-count');
    const moveCountElement = document.getElementById('move-count');
    const messageDisplay = document.getElementById('message-display');
    const bestMoveBtn = document.getElementById('best-move-btn');
    const resetBtn = document.getElementById('reset-btn');
    const modalResetBtn = document.getElementById('modal-reset-btn');
    const gameOverModal = document.getElementById('game-over-modal');
    const resultTitle = document.getElementById('result-title');
    const resultText = document.getElementById('result-text');

    // 0: Invalid, 1: Empty, 2: Peg
    const initialBoard = [
        [0, 0, 2, 2, 2, 0, 0],
        [0, 0, 2, 2, 2, 0, 0],
        [2, 2, 2, 2, 2, 2, 2],
        [2, 2, 2, 1, 2, 2, 2],
        [2, 2, 2, 2, 2, 2, 2],
        [0, 0, 2, 2, 2, 0, 0],
        [0, 0, 2, 2, 2, 0, 0]
    ];

    let board = JSON.parse(JSON.stringify(initialBoard));
    let selectedCell = null;
    let moveCount = 0;
    let pegCount = 32;

    function initBoard() {
        boardElement.innerHTML = '';
        for (let r = 0; r < 7; r++) {
            for (let c = 0; c < 7; c++) {
                const cell = document.createElement('div');
                cell.className = 'hole';
                cell.dataset.row = r;
                cell.dataset.col = c;

                if (board[r][c] === 0) {
                    cell.classList.add('invalid');
                } else {
                    if (board[r][c] === 2) {
                        const peg = document.createElement('div');
                        peg.className = 'peg';
                        cell.appendChild(peg);
                    }
                    cell.addEventListener('click', () => handleCellClick(r, c));
                }
                boardElement.appendChild(cell);
            }
        }
        updateStats();
    }

    function handleCellClick(r, c) {
        clearBestMoveHighlights();
        const cell = board[r][c];

        if (selectedCell) {
            if (selectedCell.r === r && selectedCell.c === c) {
                // Deselect
                deselect();
            } else if (cell === 1) {
                // Try move
                if (isValidMove(selectedCell.r, selectedCell.c, r, c)) {
                    makeMove(selectedCell.r, selectedCell.c, r, c);
                    deselect();
                } else {
                    deselect();
                    if (board[r][c] === 2) select(r, c);
                }
            } else if (cell === 2) {
                // Select new peg
                deselect();
                select(r, c);
            }
        } else if (cell === 2) {
            select(r, c);
        }
    }

    function select(r, c) {
        selectedCell = { r, c };
        const el = getCellElement(r, c);
        el.classList.add('selected');
    }

    function deselect() {
        if (selectedCell) {
            const el = getCellElement(selectedCell.r, selectedCell.c);
            el.classList.remove('selected');
            selectedCell = null;
        }
    }

    function isValidMove(r1, c1, r2, c2) {
        const dr = Math.abs(r1 - r2);
        const dc = Math.abs(c1 - c2);

        // Linear jump (must be 2 units far)
        if (!((dr === 2 && dc === 0) || (dr === 0 && dc === 2))) return false;

        const midR = (r1 + r2) / 2;
        const midC = (c1 + c2) / 2;

        return board[midR][midC] === 2;
    }

    function makeMove(r1, c1, r2, c2) {
        board[r1][c1] = 1; // Empty start
        board[r2][c2] = 2; // Peg to end
        board[(r1 + r2) / 2][(c1 + c2) / 2] = 1; // Remove jumped peg

        moveCount++;
        pegCount--;
        
        updateStats();
        renderBoard();
        checkGameOver();
    }

    function getCellElement(r, c) {
        return boardElement.children[r * 7 + c];
    }

    function renderBoard() {
        for (let r = 0; r < 7; r++) {
            for (let c = 0; c < 7; c++) {
                const el = getCellElement(r, c);
                el.innerHTML = '';
                if (board[r][c] === 2) {
                    const peg = document.createElement('div');
                    peg.className = 'peg';
                    el.appendChild(peg);
                }
            }
        }
    }

    function updateStats() {
        pegCountElement.textContent = pegCount;
        moveCountElement.textContent = moveCount;
    }

    function checkGameOver() {
        const moves = getAllPossibleMoves(board);
        if (moves.length === 0) {
            showGameOver();
        }
    }

    function showGameOver() {
        let result = "";
        if (pegCount === 1) {
            resultTitle.textContent = "Tebrikler!";
            resultText.textContent = "Mükemmel skor: Sadece 1 piyon kaldı!";
        } else if (pegCount <= 3) {
            resultTitle.textContent = "Harika!";
            resultText.textContent = `${pegCount} piyon kaldı. Çok yaklaştınız!`;
        } else {
            resultTitle.textContent = "Oyun Bitti";
            resultText.textContent = `${pegCount} piyon kaldı. Daha iyisini yapabilirsin!`;
        }
        gameOverModal.classList.remove('hidden');
    }

    function getAllPossibleMoves(currentBoard) {
        const moves = [];
        const dr = [0, 0, 2, -2];
        const dc = [2, -2, 0, 0];

        for (let r = 0; r < 7; r++) {
            for (let c = 0; c < 7; c++) {
                if (currentBoard[r][c] === 2) {
                    for (let i = 0; i < 4; i++) {
                        const nr = r + dr[i];
                        const nc = c + dc[i];
                        const mr = r + dr[i] / 2;
                        const mc = c + dc[i] / 2;

                        if (nr >= 0 && nr < 7 && nc >= 0 && nc < 7 &&
                            currentBoard[nr][nc] === 1 && currentBoard[mr][mc] === 2) {
                            moves.push({ r1: r, c1: c, r2: nr, c2: nc });
                        }
                    }
                }
            }
        }
        return moves;
    }

    // --- Solver Logic ---
    const memo = new Map();

    function solve(currentBoard) {
        const boardStr = currentBoard.flat().join('');
        if (memo.has(boardStr)) return memo.get(boardStr);

        const pegs = currentBoard.flat().filter(cell => cell === 2).length;
        if (pegs === 1) return [];

        const moves = getAllPossibleMoves(currentBoard);
        if (moves.length === 0) return null;

        // Try to find a path to 1 peg
        for (const move of moves) {
            const nextBoard = currentBoard.map(row => [...row]);
            nextBoard[move.r1][move.c1] = 1;
            nextBoard[move.r2][move.c2] = 2;
            nextBoard[(move.r1 + move.r2) / 2][(move.c1 + move.c2) / 2] = 1;

            const result = solve(nextBoard);
            if (result !== null) {
                const path = [move, ...result];
                memo.set(boardStr, path);
                return path;
            }
        }

        memo.set(boardStr, null);
        return null;
    }

    // Since a full exhaustive solve might be heavy for browser UI thread, 
    // we use a recursive function with depth limit or simple heuristic if needed.
    function showBestMove() {
        messageDisplay.textContent = "Hesaplanıyor...";
        messageDisplay.classList.add('accent');
        
        // Use a timeout to allow UI update
        setTimeout(() => {
            const moves = getAllPossibleMoves(board);
            if (moves.length === 0) {
                messageDisplay.textContent = "Hamle kalmadı!";
                return;
            }

            // Simple Solver: Try to find a move that leads to the fewest pegs eventually
            // For real-time feedback, we can just pick the first move from a shallow search
            const path = solve(board);
            
            if (path && path.length > 0) {
                const move = path[0];
                highlightBestMove(move);
                messageDisplay.textContent = "En iyi hamle işaretlendi!";
            } else {
                // If no perfect path, just show any valid move
                const move = moves[Math.floor(Math.random() * moves.length)];
                highlightBestMove(move);
                messageDisplay.textContent = "Bir hamle önerildi!";
            }
        }, 10);
    }

    function highlightBestMove(move) {
        clearBestMoveHighlights();
        getCellElement(move.r1, move.c1).classList.add('best-move-start');
        getCellElement(move.r2, move.c2).classList.add('best-move-end');
    }

    function clearBestMoveHighlights() {
        document.querySelectorAll('.hole').forEach(h => {
            h.classList.remove('best-move-start', 'best-move-end');
        });
    }

    bestMoveBtn.addEventListener('click', showBestMove);
    resetBtn.addEventListener('click', resetGame);
    modalResetBtn.addEventListener('click', resetGame);

    function resetGame() {
        board = JSON.parse(JSON.stringify(initialBoard));
        moveCount = 0;
        pegCount = 32;
        memo.clear();
        selectedCell = null;
        gameOverModal.classList.add('hidden');
        messageDisplay.textContent = "Hamle bekleniyor...";
        messageDisplay.classList.remove('accent');
        initBoard();
    }

    initBoard();
});
