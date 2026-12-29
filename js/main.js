import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");

const game = new Game(canvas, {
  hud: document.getElementById("hud"),
  levelEl: document.getElementById("hud-level"),
  scoreEl: document.getElementById("hud-score"),
  tempEl: document.getElementById("hud-temp"),
  stateEl: document.getElementById("hud-state"),
  objectiveEl: document.getElementById("hud-objective"),
  progressFillEl: document.getElementById("hud-progress-fill"),
  progressPctEl: document.getElementById("hud-progress-pct"),
  titleOverlay: document.getElementById("title-overlay"),
  howtoOverlay: document.getElementById("howto-overlay"),
  pauseOverlay: document.getElementById("pause-overlay"),
  victoryOverlay: document.getElementById("victory-overlay"),
  victoryTitleEl: document.getElementById("victory-title"),
  victoryTextEl: document.getElementById("victory-text"),
  gameoverOverlay: document.getElementById("gameover-overlay"),
  gameoverTextEl: document.getElementById("gameover-text"),
  startBtn: document.getElementById("start-btn"),
  howtoBtn: document.getElementById("howto-btn"),
  howtoStartBtn: document.getElementById("howto-start-btn"),
  howtoBackBtn: document.getElementById("howto-back-btn"),
  pauseBtn: document.getElementById("pause-btn"),
  restartBtn: document.getElementById("restart-btn"),
  homeBtn: document.getElementById("home-btn"),
  resumeBtn: document.getElementById("resume-btn"),
  pauseRestartBtn: document.getElementById("pause-restart-btn"),
  pauseHomeBtn: document.getElementById("pause-home-btn"),
  nextLevelBtn: document.getElementById("next-level-btn"),
  replayBtn: document.getElementById("replay-btn"),
  retryBtn: document.getElementById("retry-btn"),
  gameoverHomeBtn: document.getElementById("gameover-home-btn"),
  soundBtn: document.getElementById("sound-btn"),
});

game.run();
