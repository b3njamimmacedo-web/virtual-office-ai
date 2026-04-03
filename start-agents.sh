#!/bin/bash
LOG="/root/agents-boot.log"
echo "$(date) - Iniciando agentes..." >> $LOG
for session in orchestrator nexus intel meeting; do
  tmux has-session -t "$session" 2>/dev/null || {
    tmux new-session -d -s "$session" "cd /root && claude"
    echo "$(date) - $session criado" >> $LOG
  }
done
tmux has-session -t office 2>/dev/null || {
  tmux new-session -d -s office "cd /var/www/office && node server.js"
  echo "$(date) - office server criado" >> $LOG
}
echo "$(date) - Sessões ativas: $(tmux ls | wc -l)" >> $LOG
