/**
 * Reindeer Games: Christmas Statistics Jeopardy — Main Configuration (config.js)
 *
 * Edit this single file before uploading to GitHub Pages:
 *
 * 1) FIREBASE REALTIME DATABASE (Live multiplayer sync across student devices):
 *    Paste your Firebase project's firebaseConfig values below (must include databaseURL).
 *    Leave empty to test locally in Local Demo Mode across two browser tabs.
 *
 * 2) GOOGLE SHEETS STUDENT RESPONSE TRACKER:
 *    Paste your deployed Google Apps Script Web App URL below (from Code.gs).
 *    Example: "https://script.google.com/macros/s/AKfycb.../exec"
 */

window.REINDEER_CONFIG = {
  // 1. Firebase Realtime Database Configuration
  firebaseConfig: {
    apiKey: "AIzaSyCDMPXnVHJfSB3ZTbIvYP-Er4MbPHYdKUA",
    authDomain: "reindeer-games-statsjeopardy.firebaseapp.com",
    databaseURL: "https://reindeer-games-statsjeopardy-default-rtdb.firebaseio.com",
    projectId: "reindeer-games-statsjeopardy",
    storageBucket: "reindeer-games-statsjeopardy.firebasestorage.app",
    messagingSenderId: "577704624049",
    appId: "1:577704624049:web:436a92031cd2dc4546c790"
  },

  // 2. Google Sheets Apps Script Web App URL (from deploying Code.gs)
  googleSheetsWebhookUrl: "https://script.google.com/macros/s/AKfycbx3grmpnWLgHjrWnhaHkpbFAHK-jVJY8Dx01CThRzf99fvaedou8hQ7gv0eDLhPN707/exec",

  // Direct link to your Google Sheet (for 1-click access from the Teacher Dashboard)
  googleSpreadsheetUrl: "https://docs.google.com/spreadsheets/d/1-rWBsqjgRZ9dRIW5rElxgGkrCJb56kXXzdAv452KVbE/edit?usp=sharing",

  // Automatically log student answers to Google Sheets when clicking "Done — Back to Board"
  autoLogToSheets: true
};
