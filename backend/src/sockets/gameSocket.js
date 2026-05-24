const gameService = require('../services/gameService');
const logger = require('../utils/logger');

module.exports = (socket, io) => {
    // Handle game invitations: route an invitation to the target user's active sockets
    socket.on('game:invitation', async ({ targetUserId, gameType, invitationId, from, roomId }) => {
        try {
            // Find connected sockets for the target user
            for (const [id, s] of io.of('/').sockets) {
                try {
                    if (s.user && s.user._id && s.user._id.toString() === targetUserId.toString()) {
                        s.emit('game:invitation', { from, gameType, invitationId, roomId });
                    }
                } catch (err) {
                    logger.error('Error sending invitation to socket:', err.message);
                }
            }
            // Optionally, notify the inviter that the invitation was dispatched
            socket.emit('game:inviteSent', { invitationId, to: targetUserId });
        } catch (error) {
            logger.error('Error handling game:invitation:', error.message);
            socket.emit('game:error', { message: 'Failed to send invitation.' });
        }
    });

    // Handle acceptance of invitations: create a game and notify players
    socket.on('game:accept', async ({ invitationId, roomId }, callback) => {
  try {
    const accepterId = socket.user._id;

    const socketsInRoom = await io.in(roomId).allSockets();
    const playerIds = new Set();

    for (const sockId of socketsInRoom) {
      const s = io.of('/').sockets.get(sockId);
      if (s?.user?._id) {
        playerIds.add(s.user._id.toString());
      }
    }

    playerIds.add(accepterId.toString());

    const players = Array.from(playerIds);
    if (players.length < 2) {
      const message = 'Could not determine both players for the game.';
      socket.emit('game:error', { message });
      callback?.({ error: message }); // ✅ callback used here
      return;
    }

    const newGame = await gameService.createGame(roomId, 'tic-tac-toe', players, accepterId);

    // Automatically join all players in the room to the game room
    const gameRoomSockets = await io.in(roomId).allSockets();
    for (const sockId of gameRoomSockets) {
      const s = io.of('/').sockets.get(sockId);
      if (s?.user?._id && players.includes(s.user._id.toString())) {
        s.join(`game-${newGame._id}`);
        logger.info(`User ${s.user.username} automatically joined game room: game-${newGame._id}`);
      }
    }

    io.to(roomId).emit('game:started', newGame);
    io.to(`game-${newGame._id}`).emit('game:state', newGame);
    socket.emit('game:accepted', newGame._id);

    callback?.({ success: true, gameId: newGame._id }); // ✅ callback used here
  } catch (error) {
    logger.error('Error handling game:accept:', error.message);
    socket.emit('game:error', { message: 'Failed to accept invitation.' });
    callback?.({ error: 'Failed to accept invitation.' }); // ✅ callback used here
  }
});

    // A client requests to join a game's specific socket room
    socket.on('game:join', async (gameId) => {
        try {
            const game = await gameService.getGameById(gameId);
            if (!game) {
                return socket.emit('game:error', { message: 'Game not found.' });
            }
            if (!game.players.map(p => p._id.toString()).includes(socket.user._id.toString())) {
                return socket.emit('game:error', { message: 'You are not a player in this game.' });
            }

            socket.join(`game-${gameId}`);
            logger.info(`User ${socket.user.username} joined game room: game-${gameId}`);
            io.to(`game-${gameId}`).emit('game:state', game);
        } catch (error) {
            logger.error(`Error joining game ${gameId}: ${error.message}`);
            socket.emit('game:error', { message: `Failed to join game: ${error.message}` });
        }
    });

    // A client makes a move in a game
    socket.on('game:makeMove', async ({ gameId, moveData }) => {
        try {
            logger.info(`Received move from ${socket.user.username} in game ${gameId}:`, moveData);
            const updatedGame = await gameService.makeMove(gameId, socket.user._id, moveData);
            logger.info(`User ${socket.user.username} made a move in game ${gameId}`);
        } catch (error) {
            logger.error(`Error making move in game ${gameId}: ${error.message}`);
            socket.emit('game:error', { message: `Failed to make move: ${error.message}` });
            const game = await gameService.getGameById(gameId);
            if (game) {
                io.to(`game-${gameId}`).emit('game:state', game);
            }
        }
    });

    // A client requests to leave a game's specific socket room
    socket.on('game:leave', async (gameId) => {
        socket.leave(`game-${gameId}`);
        logger.info(`User ${socket.user.username} left game room: game-${gameId}`);
    });

    // A client (e.g., game creator) requests to end a game prematurely
    socket.on('game:end', async (gameId) => {
        try {
            await gameService.endGame(gameId, socket.user._id);
            logger.info(`User ${socket.user.username} ended game ${gameId}`);
        } catch (error) {
            logger.error(`Error ending game ${gameId}: ${error.message}`);
            socket.emit('game:error', { message: `Failed to end game: ${error.message}` });
        }
    });

  // Rematch flow: requester asks opponent; opponent accepts/declines
  socket.on('game:rematchRequest', async ({ gameId }) => {
    try {
      const game = await gameService.getGameById(gameId);
      if (!game) return socket.emit('game:error', { message: 'Game not found.' });
      // Notify only the opponent(s) in the game room
      socket.to(`game-${gameId}`).emit('game:rematchOffered', { from: socket.user._id.toString(), gameId: gameId.toString() });
    } catch (error) {
      logger.error('Error handling rematch request:', error.message);
      socket.emit('game:error', { message: 'Failed to request rematch.' });
    }
  });

  socket.on('game:rematchRespond', async ({ gameId, accept }) => {
    try {
      const game = await gameService.getGameById(gameId);
      if (!game) return socket.emit('game:error', { message: 'Game not found.' });

      if (!accept) {
        io.to(`game-${gameId}`).emit('game:rematchDeclined', { by: socket.user._id, gameId });
        return;
      }

      // Start a fresh game with same room and players
      const players = game.players.map(p => p._id.toString());
      const newGame = await gameService.createGame(game.room.toString(), 'tic-tac-toe', players, socket.user._id);

      // Move all players to the new game room automatically
      const socketsInOld = await io.in(`game-${gameId}`).allSockets();
      for (const sockId of socketsInOld) {
        const s = io.of('/').sockets.get(sockId);
        if (s) {
          s.leave(`game-${gameId}`);
          s.join(`game-${newGame._id}`);
        }
      }

      io.to(game.room.toString()).emit('game:started', newGame);
      io.to(`game-${newGame._id}`).emit('game:state', newGame);
      io.to(`game-${gameId}`).emit('game:rematchAccepted', { gameId: newGame._id });
    } catch (error) {
      logger.error('Error handling rematch response:', error.message);
      socket.emit('game:error', { message: 'Failed to handle rematch.' });
    }
  });
};