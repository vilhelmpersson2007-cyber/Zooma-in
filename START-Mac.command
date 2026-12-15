#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js saknas. Installera LTS från https://nodejs.org och dubbelklicka på den här filen igen."
  read -n 1; exit 1
fi
(sleep 1; open "http://localhost:3000/tv") &
node server.js
