/* "Lembrei de algo": anotar distrações no meio do foco para resolver na pausa. */

import { $ } from "./efeitos.js";
import { lerJSON, gravarJSON } from "./storage.js";

const notes = lerJSON("distracoes", []);
function saveNotes() { gravarJSON("distracoes", notes); }
function renderNotes() {
  const ul = $("notes"); ul.innerHTML = "";
  notes.forEach(function (t, i) {
    const li = document.createElement("li"), sp = document.createElement("span"), b = document.createElement("button");
    sp.textContent = t; b.className = "small"; b.type = "button"; b.textContent = "Feito";
    b.addEventListener("click", function () { notes.splice(i, 1); saveNotes(); renderNotes(); });
    li.appendChild(sp); li.appendChild(b); ul.appendChild(li);
  });
}
$("noteform").addEventListener("submit", function (ev) {
  ev.preventDefault(); const v = $("note").value.trim(); if (!v) return;
  notes.push(v); $("note").value = ""; saveNotes(); renderNotes();
});
renderNotes();
