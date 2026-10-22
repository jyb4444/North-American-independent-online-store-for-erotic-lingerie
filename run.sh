#!/usr/bin/env bash
# 在你的项目根目录运行：./run.sh
# AI 的所有改动都在一个新的 git 分支上，你的原代码不会被直接覆盖。
set -e
cd "$(dirname "$0")"

if [ ! -d .git ]; then
  git init -q
fi

# 先把你当前的代码保存一份
git add -A
git commit -qm "snapshot before AI team run" || true

# 新开一个分支给 AI 改
BRANCH="ai-team/$(date +%Y%m%d-%H%M)"
git switch -c "$BRANCH"
echo "AI 将在分支 $BRANCH 上工作"

codex exec \
  --model gpt-5.6-sol \
  --sandbox workspace-write \
  "$(cat .ai-team/START.md)"

git add -A
git commit -qm "AI team run" || true
echo "完成。查看 .ai-team/DONE.md；不满意可用 git switch - 切回原分支。"
