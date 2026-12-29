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
  titleOverlay: document.getElementById("title-overlay"),
  howtoOverlay: document.getElementById("howto-overlay"),
  pauseOverlay: document.getElementById("pause-overlay"),
  victoryOverlay: document.getElementById("victory-overlay"),
  victoryTitleEl: document.getElementById("victory-title"),
  victoryTextEl: document.getElementById("victory-text"),
  startBtn: document.getElementById("start-btn"),
  howtoBtn: document.getElementById("howto-btn"),
  howtoStartBtn: document.getElementById("howto-start-btn"),
  howtoBackBtn: document.getElementById("howto-back-btn"),
  resumeBtn: document.getElementById("resume-btn"),
  nextLevelBtn: document.getElementById("next-level-btn"),
  replayBtn: document.getElementById("replay-btn"),
  soundBtn: document.getElementById("sound-btn"),
});

game.run();
