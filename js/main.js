import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");

const game = new Game(canvas, {
  hud: document.getElementById("hud"),
  scoreEl: document.getElementById("hud-score"),
  stateEl: document.getElementById("hud-state"),
  titleOverlay: document.getElementById("title-overlay"),
  howtoOverlay: document.getElementById("howto-overlay"),
  pauseOverlay: document.getElementById("pause-overlay"),
  startBtn: document.getElementById("start-btn"),
  howtoBtn: document.getElementById("howto-btn"),
  howtoStartBtn: document.getElementById("howto-start-btn"),
  howtoBackBtn: document.getElementById("howto-back-btn"),
  resumeBtn: document.getElementById("resume-btn"),
});

game.run();
