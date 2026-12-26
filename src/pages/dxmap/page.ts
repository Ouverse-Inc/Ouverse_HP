/** 3D の惑星儀を出す画面の幅 */
export const WIDE = '(min-width: 901px)';
/** 画面の例の盤が幅いっぱいになり、左の一覧と球を隠す幅か（DxMap.css・panel.css の 1199px と同じ） */
export const COVERED = '(max-width: 1199px)';
export const covered = () => matchMedia(COVERED).matches;
/** HTML に書き込んだ最初の絵（shell.tsx）。ページが描けたら消す */
export const SHELL_ID = 'dxm-shell';
