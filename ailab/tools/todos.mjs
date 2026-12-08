// 📝 할 일 옮기기 계산 (lab.mjs todo 가 써요, 2026-12-09). 연구소 책상 '아직 안 한 일' = ailab_meta/desk.todos [{ t 할 일, done, g 묶음, d 넣은 날 }]
const same = (a, b) => String(a || '').replace(/\s+/g, '') === String(b || '').replace(/\s+/g, '');

// 넣기: 남아 있는 일 · 오늘 이미 넣은 일(체크한 것 포함)은 그대로 둬요. 예전에 끝낸 일을 또 적으면 새 일로 다시 넣어요
export function addTodos(old, texts, g, day) {
  let todos = [...old]; const added = [], kept = [];
  for (const raw of texts) {
    const t = String(raw).trim().slice(0, 80);
    if (!t) continue;
    if (todos.some((x) => same(x.t, t) && (!x.done || x.d === day))) { kept.push(t); continue; }
    todos = todos.filter((x) => !same(x.t, t));
    todos.push({ t, done: false, ...(g ? { g: String(g).trim().slice(0, 20) } : {}), d: day }); added.push(t);
  }
  return { todos, added, kept };
}

// 다 했어요: 글 일부로 찾아요. 하나만 맞을 때만 체크해요
export function doneTodo(old, q) {
  const key = (s) => String(s || '').replace(/\s+/g, ''), left = old.filter((x) => !x.done);
  const exact = left.filter((x) => same(x.t, q)), hit = exact.length ? exact : key(q) ? left.filter((x) => key(x.t).includes(key(q))) : [];
  return hit.length === 1 ? { todos: old.map((x) => (x === hit[0] ? { ...x, done: true } : x)), t: hit[0].t } : { many: hit.map((x) => x.t) };
}
