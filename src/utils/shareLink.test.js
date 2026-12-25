import { GAME_MODES } from './aiPlayer';
import {
  buildShareUrl,
  decodeGameFromSearch,
  encodeGameToSearch,
} from './shareLink';

describe('shareLink', () => {
  test('encodes empty 2P state to empty string and encodes moves + AI config cleanly', () => {
    expect(encodeGameToSearch({})).toBe('');
    expect(
      encodeGameToSearch({
        history: [{ col: 3 }, { col: 2 }, { col: 3 }],
        gameMode: GAME_MODES.PVP,
      })
    ).toBe('?m=323');

    expect(
      encodeGameToSearch({
        history: [{ col: 3 }, { col: 4 }],
        gameMode: GAME_MODES.AI,
        aiDifficulty: 'hard',
      })
    ).toBe('?m=34&mode=ai&diff=hard');
  });

  test('round-trips valid share query strings and builds full URLs', () => {
    const search = '?m=0011223&mode=ai&diff=easy';
    expect(decodeGameFromSearch(search)).toEqual({
      gameMode: GAME_MODES.AI,
      aiDifficulty: 'easy',
      moves: [0, 0, 1, 1, 2, 2, 3],
    });

    const url = buildShareUrl(
      { history: [{ col: 3 }], gameMode: GAME_MODES.PVP },
      { origin: 'https://example.com', pathname: '/Connect-4/' }
    );
    expect(url).toBe('https://example.com/Connect-4/?m=3');
  });

  test('rejects invalid moves, overflow columns, extra moves after win, and prototype diffs', () => {
    expect(decodeGameFromSearch('')).toBeNull();
    expect(decodeGameFromSearch('?m=38')).toBeNull();
    expect(decodeGameFromSearch('?m=abc')).toBeNull();
    expect(decodeGameFromSearch('?m=' + '0'.repeat(43))).toBeNull();
    // 7 discs in column 0 overflows the 6-row column
    expect(decodeGameFromSearch('?m=0000000')).toBeNull();
    // Move after P1 horizontal win (0,0,1,1,2,2,3 then extra 4) is rejected
    expect(decodeGameFromSearch('?m=00112234')).toBeNull();
    // Prototype difficulty key falls back cleanly to medium
    expect(decodeGameFromSearch('?mode=ai&diff=toString')).toEqual({
      gameMode: GAME_MODES.AI,
      aiDifficulty: 'medium',
      moves: [],
    });
  });
});
