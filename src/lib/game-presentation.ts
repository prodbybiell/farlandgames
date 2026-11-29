export function waitsForPlay(showPlayButton: boolean, gameId: string, startedGameId: string | null): boolean {
  return showPlayButton && startedGameId !== gameId;
}