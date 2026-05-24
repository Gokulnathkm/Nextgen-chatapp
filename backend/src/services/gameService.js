const Game = require('../models/Game');
const { getIo } = require('../config/socketConfig');
const logger = require('../utils/logger');
const notificationUtil = require('../utils/notificationUtil');
const mongoose = require('mongoose');

// Helper function to initialize Tic-Tac-Toe board
const initializeTicTacToe = (players) => {
  return {
    board: [['', '', ''], ['', '', ''], ['', '', '']],  // Initialize empty board
    currentPlayer: players[0], // First player starts
    playerX: players[0],  // Player X is the first player
    playerO: players[1],  // Player O is the second player
    winner: null,  // No winner initially
    isDraw: false,  // No draw initially
  };
};

// Helper function to check if there's a winner in Tic-Tac-Toe
const checkTicTacToeWinner = (board) => {
  const lines = [
    [board[0][0], board[0][1], board[0][2]],  // Rows
    [board[1][0], board[1][1], board[1][2]],
    [board[2][0], board[2][1], board[2][2]],
    [board[0][0], board[1][0], board[2][0]],  // Columns
    [board[0][1], board[1][1], board[2][1]],
    [board[0][2], board[1][2], board[2][2]],
    [board[0][0], board[1][1], board[2][2]],  // Diagonals
    [board[0][2], board[1][1], board[2][0]],
  ];

  for (const line of lines) {
    if (line[0] && line[0] === line[1] && line[1] === line[2]) {
      return line[0]; // Return 'X' or 'O' (the winner)
    }
  }
  return null;  // No winner found
};

// Helper function to check for a draw in Tic-Tac-Toe
const checkTicTacToeDraw = (board) => {
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (board[i][j] === '') {
        return false;  // If there's any empty cell, it's not a draw yet
      }
    }
  }
  return true;  // All cells are filled, it's a draw
};

// Game creation logic
exports.createGame = async (roomId, gameType, players, creatorId) => {
  if (gameType === 'tic-tac-toe' && players.length !== 2) {
    throw new Error('Tic-Tac-Toe requires exactly two players.');
  }

  // Convert string IDs to ObjectIds
  const playerObjectIds = players.map(playerId => new mongoose.Types.ObjectId(playerId));
  const creatorObjectId = new mongoose.Types.ObjectId(creatorId);
  const roomObjectId = new mongoose.Types.ObjectId(roomId);

  let initialState;
  switch (gameType) {
    case 'tic-tac-toe':
      initialState = initializeTicTacToe(playerObjectIds);  // Initialize Tic-Tac-Toe board
      break;
    default:
      initialState = { message: `Game type ${gameType} is not supported yet.` };
      break;
  }

  const newGame = new Game({
    room: roomObjectId,
    gameType,
    players: playerObjectIds,
    creator: creatorObjectId,
    currentState: initialState,
    status: 'active',  // Game is active initially
  });

  await newGame.save();  // Save the game in the database

  // Populate the game with user details before emitting
  const populatedGame = await Game.findById(newGame._id)
    .populate('players', 'username avatar')
    .populate('creator', 'username avatar');

  const io = getIo();
  io.to(roomId).emit('game:started', populatedGame);  // Notify room that the game has started
  notificationUtil.sendRoomNotification(
    roomId,
    `${populatedGame.players[0].username} started a new ${gameType} game!`,  // Notify players in the room
    populatedGame.players
  );

  logger.info(`New ${gameType} game ${newGame._id} started in room ${roomId} by ${creatorId}`);
  return populatedGame;
};

// Game state retrieval logic
exports.getGameById = async (gameId) => {
  const game = await Game.findById(gameId)
    .populate('players', 'username avatar')  // Populate player details
    .populate('creator', 'username avatar')
    .populate('winner', 'username avatar');
  return game;
};

// Get game history for a user
exports.getGameHistory = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const games = await Game.find({ players: userId })
    .populate('players', 'username avatar')
    .populate('winner', 'username avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
    
  const total = await Game.countDocuments({ players: userId });
  return { games, total, page, pages: Math.ceil(total / limit) };
};

// Logic for making a move in Tic-Tac-Toe
exports.makeMove = async (gameId, playerId, moveData) => {
  logger.info(`makeMove called: gameId=${gameId}, playerId=${playerId}, moveData=`, moveData);
  
  const game = await Game.findById(gameId);
  if (!game) {
    logger.error(`Game not found: ${gameId}`);
    throw new Error('Game not found');
  }

  logger.info(`Game found: status=${game.status}, currentState=`, game.currentState);

  if (game.status !== 'active') {
    logger.error(`Game is not active: ${game.status}`);
    throw new Error('Game is not active');
  }

  if (!game.players.map((p) => p.toString()).includes(playerId.toString())) {
    logger.error(`Player ${playerId} not in game players:`, game.players.map(p => p.toString()));
    throw new Error('Player is not part of this game');
  }

  const io = getIo();
  let updatedState = game.currentState;
  let gameEnded = false;
  let winner = null;
  let isDraw = false;

  switch (game.gameType) {
    case 'tic-tac-toe':
      logger.info(`Tic-tac-toe move: currentPlayer=${updatedState.currentPlayer}, playerId=${playerId}`);
      
      if (updatedState.currentPlayer.toString() !== playerId.toString()) {
        logger.error(`Not player's turn: currentPlayer=${updatedState.currentPlayer}, playerId=${playerId}`);
        throw new Error('Not your turn.');
      }
      
      const { row, col } = moveData;
      logger.info(`Move coordinates: row=${row}, col=${col}`);
      
      if (row === undefined || col === undefined || row < 0 || row > 2 || col < 0 || col > 2) {
        logger.error(`Invalid move coordinates: row=${row}, col=${col}`);
        throw new Error('Invalid move coordinates for Tic-Tac-Toe.');
      }
      
      if (updatedState.board[row][col] !== '') {
        logger.error(`Cell already taken: board[${row}][${col}]=${updatedState.board[row][col]}`);
        throw new Error('Cell already taken.');
      }

      const playerMark = updatedState.playerX.toString() === playerId.toString() ? 'X' : 'O';
      logger.info(`Player mark: ${playerMark} for player ${playerId}`);
      
      updatedState.board[row][col] = playerMark;
      logger.info(`Updated board:`, updatedState.board);

      winner = checkTicTacToeWinner(updatedState.board);
      if (winner) {
        gameEnded = true;
        updatedState.winner = winner === 'X' ? updatedState.playerX : updatedState.playerO;
        logger.info(`Game ended with winner: ${winner}`);
      } else if (checkTicTacToeDraw(updatedState.board)) {
        gameEnded = true;
        isDraw = true;
        updatedState.isDraw = true;
        logger.info(`Game ended in draw`);
      } else {
        updatedState.currentPlayer = updatedState.currentPlayer.toString() === updatedState.playerX.toString()
          ? updatedState.playerO
          : updatedState.playerX;
        logger.info(`Next player: ${updatedState.currentPlayer}`);
      }
      break;
    default:
      throw new Error(`Move logic for game type ${game.gameType} not implemented.`);
  }

  game.moves.push({ player: playerId, moveData });
  game.currentState = updatedState;
  game.markModified('currentState'); // Tell Mongoose that currentState has been modified

  if (gameEnded) {
    game.status = 'finished';
    game.winner = updatedState.winner;
    game.endTime = new Date();
    // Note: defer notifications until after the game is saved and re-populated
  }

  logger.info(`Saving game state:`, game.currentState);
  await game.save();  // Save the updated game state
  logger.info(`Game saved successfully`);

  const populatedGame = await Game.findById(game._id)
    .populate('players', 'username avatar')
    .populate('creator', 'username avatar')
    .populate('winner', 'username avatar');

  logger.info(`Game state after save:`, populatedGame.currentState);

  io.to(game.room.toString()).emit('game:state', populatedGame);  // Emit updated game state to the room
  io.to(`game-${gameId}`).emit('game:state', populatedGame);  // Also emit to the game room
  if (gameEnded) {
    // Now that the game is saved and populated, we can safely access winner username
    if (isDraw) {
      notificationUtil.sendRoomNotification(game.room, `Tic-Tac-Toe game ended in a draw!`, populatedGame.players);
    } else if (populatedGame.winner) {
      notificationUtil.sendRoomNotification(
        game.room,
        `${populatedGame.winner.username} won the ${game.gameType} game!`,
        populatedGame.players
      );
    }
    io.to(game.room.toString()).emit('game:ended', populatedGame);  // Emit game end event
    io.to(`game-${gameId}`).emit('game:ended', populatedGame);  // Also emit to the game room
  }

  logger.info(`Player ${playerId} made a move in ${game.gameType} game ${gameId}`);
  return populatedGame;
};

// Force end the game by the creator
exports.endGame = async (gameId, userId) => {
  const game = await Game.findById(gameId);
  if (!game) {
    throw new Error('Game not found');
  }

  if (game.creator.toString() !== userId.toString()) {
    throw new Error('Not authorized to end this game');
  }

  if (game.status === 'finished' || game.status === 'cancelled') {
    throw new Error('Game is already ended or cancelled.');
  }

  game.status = 'cancelled';
  game.endTime = new Date();
  await game.save();

  const io = getIo();
  io.to(game.room.toString()).emit('game:cancelled', { gameId: game._id, message: 'Game cancelled by creator.' });
  const creatorUser = await Game.findById(game._id).populate('creator', 'username');
  notificationUtil.sendRoomNotification(game.room, `${creatorUser.creator.username} cancelled the ${game.gameType} game.`, game.players);

  logger.info(`Game ${gameId} cancelled by user ${userId}`);
  return game;
};
