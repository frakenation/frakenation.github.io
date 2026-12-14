"use strict";

const chapters = modules.flatMap(([group, title, goal, source, topics]) =>
  topics.map(
    ([id, name, scenario, lesson, exercise, purpose, practice, reading]) => ({
      id,
      name,
      scenario,
      lesson,
      exercise,
      purpose,
      practice,
      group,
      title,
      goal,
      source: reading || source,
    }),
  ),
);
const byId = new Map(chapters.map((chapter) => [chapter.id, chapter]));
const progressKey = "research-bootcamp:study:v1";
const screen = document.querySelector("#screen");
const status = document.querySelector("#notice");
const empty = () => ({ version: 1, last: null, read: {} });
let progress = empty();
const escapeHTML = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const link = (target, label, style = "") =>
  `<a class="${style}" href="#${target}">${escapeHTML(label)}</a>`;

function validated(value) {
  if (
    !value ||
    value.version !== 1 ||
    typeof value.read !== "object" ||
    !value.read ||
    Array.isArray(value.read)
  ) {
    throw new Error("无法读取这份研习站备份。");
  }
  const read = {};
  for (const [id, date] of Object.entries(value.read)) {
    if (
      byId.has(id) &&
      typeof date === "string" &&
      Number.isFinite(Date.parse(date))
    )
      read[id] = date;
  }
  return { version: 1, last: byId.has(value.last) ? value.last : null, read };
}

function load() {
  const saved = localStorage.getItem(progressKey);
  return saved === null ? empty() : validated(JSON.parse(saved));
}

function save(next) {
  next = validated(next);
  try {
    localStorage.setItem(progressKey, JSON.stringify(next));
    status.textContent = "进度已保存到此浏览器。";
  } catch {
    status.textContent = "此浏览器暂时无法保存进度。可在学习档案手动导出。";
  }
  progress = next;
}

function chapterRows(topics) {
  return topics
    .map(
      ([id, title]) => `<li>${link("lesson/" + id, title)}
     <span>${progress.read[id] ? "已学完" : "待学习"}</span></li>`,
    )
    .join("");
}

function mapPage() {
  return `<div class="intro"><h1>完整课程路线</h1><p>从数据和梯度建立基础，再进入生成建模、对齐与科研工程。每章都提供应用、讲解、自检和来源。</p></div>
    <div class="modules">${modules
      .map(
        ([id, title, goal, source, topics], index) =>
          `<section class="panel" id="module-${id}"><p class="kicker">模块 ${index + 1} · ${topics.filter(([key]) => progress.read[key]).length}/${topics.length} 已学</p><h2>${title}</h2><p>${goal}</p><ol class="chapter-list">${chapterRows(topics)}</ol></section>`,
      )
      .join("")}</div>`;
}

function home() {
  const firstUnread = chapters.find((chapter) => !progress.read[chapter.id]);
  const last = byId.get(progress.last);
  const next = last && !progress.read[last.id] ? last : firstUnread;
  return `<section class="hero">
    <div><p class="kicker">个人课程 · ${Object.keys(progress.read).length}/${chapters.length} 已学</p>
    <h1>从读懂训练代码<br>到独立构建实验</h1>
    <p>按真实研究工作所需的能力推进。先学原理、看例子、做自检，再用实现或实验检验结论。</p>
    <div class="actions">${next ? link("lesson/" + next.id, (progress.last ? "继续 · " : "开始 · ") + next.name, "primary") : link("map", "回顾完整路线", "primary")}${link("map", "查看全部模块", "secondary")}</div></div>
    <img src="tensor.png" alt=""></section>
    <div class="triplet"><section class="panel"><h2>先明确目的</h2><p>每章从工作场景切入。比如先看数据增强如何污染缓存，再学对象引用。</p></section>
    <section class="panel"><h2>再尝试解释</h2><p>自检用来找出具体的推理缺口。能说清为什么发生、怎样验证，再标记学完。</p></section>
    <section class="panel"><h2>最后独立验证</h2><p>对应的 Python 作业在本地研习站执行。网页版保存阅读进度和上次学习位置。</p></section></div>`;
}

function lessonPage(chapter) {
  const index = chapters.indexOf(chapter);
  const recommended = chapters[index + 1];
  const previous = chapters[index - 1];
  const panel = (title, body) =>
    `<section class="panel"><h2>${title}</h2><p>${escapeHTML(body)}</p></section>`;
  return `<div class="lesson-layout"><aside class="panel"><h2>${chapter.title}</h2><ol class="chapter-list">${chapterRows(modules.find(([id]) => id === chapter.group)[4])}</ol>${link("map", "返回完整路线")}</aside>
    <article><div class="intro"><p class="kicker">${chapter.title} · 第 ${index + 1} / ${chapters.length} 章</p><h1>${chapter.name}</h1><p>${chapter.goal}</p></div>
    ${previous ? `<p class="prior">路线前一章 · ${link("lesson/" + previous.id, previous.name)}</p>` : ""}
    ${panel("在哪里用", chapter.scenario)}${panel("学习正文", chapter.lesson)}
    ${panel("动手自检", chapter.exercise)}${panel("这道自检在测什么", chapter.purpose)}
    <div class="panel"><h2>验证与延伸</h2>
    <p><a rel="noopener noreferrer" target="_blank" href="${chapter.source}">阅读官方文档或原论文 ↗</a></p>
    ${chapter.practice ? `<p>本地代码训练已开放。启动本地研习站后，在课程地图中打开对应任务，完成隔离判题。</p><a href="/#lesson/${chapter.practice}" data-local="${chapter.practice}" hidden>打开本地作业</a>` : "<p>当前提供讲解和推演。此章的独立代码考核仍在开发。</p>"}
    <div class="actions"><button class="primary" id="complete" data-chapter="${chapter.id}" ${progress.read[chapter.id] ? "disabled" : ""}>${progress.read[chapter.id] ? "已标记学完" : "标记本章学完"}</button>
    ${recommended ? link("lesson/" + recommended.id, "下一章 · " + recommended.name, "secondary") : link("map", "返回路线", "secondary")}</div></div></article></div>`;
}

function progressPage() {
  const finished = chapters.filter((chapter) => progress.read[chapter.id]);
  return `<div class="intro"><h1>学习档案</h1><p>进度保存在当前网站与浏览器。换设备、换浏览器或清理网站数据前，可导出备份，再从备份恢复。</p></div>
  <section class="panel"><h2>${finished.length} / ${chapters.length} 章已学</h2><progress max="${chapters.length}" value="${finished.length}"></progress>
  <div class="actions"><button class="primary" id="export">导出备份</button><label class="secondary" for="import">导入备份</label><input id="import" type="file" accept=".json,application/json" class="upload" aria-label="导入进度备份"></div></section>
  <section class="panel"><h2>已学章节</h2><ul class="chapter-list">${finished.map((chapter) => `<li>${link("lesson/" + chapter.id, chapter.name)}<span>${new Date(progress.read[chapter.id]).toLocaleDateString("zh-CN")}</span></li>`).join("") || "<li>尚未记录已学章节。</li>"}</ul></section>`;
}

function render() {
  const [route, id] = location.hash.slice(1).split("/");
  const chapter = route === "lesson" ? byId.get(id) : null;
  if (chapter && progress.last !== chapter.id)
    save({ ...progress, last: chapter.id });
  screen.innerHTML = chapter
    ? lessonPage(chapter)
    : route === "map"
      ? mapPage()
      : route === "progress"
        ? progressPage()
        : home();
  const localLink = screen.querySelector("[data-local]");
  if (localLink && ["localhost", "127.0.0.1"].includes(location.hostname))
    localLink.hidden = false;
  document.title = (chapter?.name || "AI 研究工程学习路线") + " · 研习站";
}

screen.addEventListener("click", (event) => {
  if (event.target.id === "complete") {
    const id = event.target.dataset.chapter;
    // Merge data saved by other open tabs before recording a completed chapter.
    let latest = progress;
    try {
      latest = load();
    } catch {}
    save({
      ...latest,
      last: id,
      read: {
        ...latest.read,
        ...progress.read,
        [id]: new Date().toISOString(),
      },
    });
    render();
    screen.querySelector("#complete")?.nextElementSibling?.focus();
  }
  if (event.target.id === "export") {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(progress, null, 2)], {
        type: "application/json",
      }),
    );
    const download = document.createElement("a");
    download.href = url;
    download.download = "bootcamp-progress.json";
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
});

screen.addEventListener("change", async (event) => {
  const file = event.target.id === "import" && event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 1024 * 1024) throw new Error("备份文件过大。");
    const incoming = validated(JSON.parse(await file.text()));
    save({
      version: 1,
      last: progress.last || incoming.last,
      read: { ...incoming.read, ...progress.read },
    });
    render();
  } catch {
    status.textContent = "导入失败。请选择从研习站导出的 JSON 备份。";
  }
});

window.addEventListener("hashchange", () => {
  render();
  window.scrollTo(0, 0);
});
window.addEventListener("storage", (event) => {
  if (event.key !== progressKey) return;
  try {
    progress = load();
  } catch {
    return;
  }
  if (["", "#home", "#map", "#progress"].includes(location.hash)) render();
});
try {
  progress = load();
} catch {
  status.textContent = "浏览器进度无法读取。可以从备份恢复。";
}
render();
