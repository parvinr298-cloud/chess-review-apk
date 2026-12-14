import { Chess } from "chess.js";
export const samplePgn = `[Event "Guest1057656718 vs Guest1616841657"]
[Site "Chess.com"]
[Date "2026-12-14"]
[White "Guest1057656718"]
[Black "Guest1616841657"]
[Result "0-1"]
[TimeControl "600"]
[Termination "Guest1616841657 won by checkmate"]

1. e4 e5 2. Nf3 Nc6 3. d4 d5 4. Nxe5 Nxe5 5. dxe5 dxe4 6. Qxd8+ Kxd8
7. Bc4 f6 8. Bxg8 Rxg8 9. exf6 gxf6 10. Nc3 Bf5 11. Be3 Kc8 12. g3 b6
13. O-O-O Kb7 14. Rhf1 Bb4 15. Nd5 Bg4 16. Nxb4 Bxd1 17. Rxd1 Rad8
18. Bf4 c5 19. Nd5 f5 20. a3 Rd7 21. Nf6 Rxd1+ 22. Kxd1 Rd8+ 23. Kc1 Rd4
24. c3 Rd3 25. Kc2 a5 26. a4 Ka6 27. Nxh7 b5 28. axb5+ Kxb5 29. h4 Kc4
30. h5 a4 31. h6 a3 32. bxa3 Rxc3+ 33. Kb2 Rb3+ 34. Ka2 Kc3 35. a4 Rb7
36. Nf6 Rb2+ 37. Ka1 Rxf2 38. h7 Kb3 39. Be5 Rf1# 0-1`;
export function loadGame(pgn) {
  const game = new Chess();
  game.loadPgn(pgn);
  const history = game.history({verbose:true});
  const replay = new Chess();
  const positions = [replay.fen()];
  for (const move of history) { replay.move(move); positions.push(replay.fen()); }
  return {game, history, positions, headers:game.getHeaders()};
}
export function replayAt(pgn, ply) {
  const g = new Chess(); g.loadPgn(pgn);
  const moves = g.history({verbose:true}).slice(0,ply);
  const r = new Chess(); moves.forEach(m=>r.move(m));
  return r;
}
