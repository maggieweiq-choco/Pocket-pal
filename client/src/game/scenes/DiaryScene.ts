// ─────────────────────────────────────────────────────────────
// DIARY — opens when Pip sits at the bedroom desk.
// A small book: past entries on the left, today's page on the right
// (pick a mood, click emoji stickers into the text, save).
// It is real HTML on top of the canvas (Phaser DOM element) so typing
// works like any text box. Entries are saved in GameState.diary.
// ─────────────────────────────────────────────────────────────
import { DIARY, SCREEN_H, SCREEN_W, UI } from '../config';
import { MiniGameScene } from '../minigames/MiniGameScene';
import { GameState } from '../state/GameState';
import type { DiaryEntry } from '../state/GameState';

const STYLE_ID = 'diary-style';

const CSS = `
.diary { width: 860px; height: 560px; display: flex; gap: 0; font-family: ${UI.font}; color: #2b2340;
  background: #8e5c3a; border: 4px solid #2b2340; border-radius: 18px; padding: 14px; box-sizing: border-box;
  box-shadow: 0 10px 0 rgba(0,0,0,.25); user-select: none; }
.diary-page { flex: 1; background: #fff8ee; padding: 18px 22px; box-sizing: border-box; display: flex; flex-direction: column;
  background-image: repeating-linear-gradient(#fff8ee 0 29px, #e6dcf2 29px 30px); }
.diary-page.left { border-radius: 10px 0 0 10px; border-right: 3px solid #d9cfe8; }
.diary-page.right { border-radius: 0 10px 10px 0; }
.diary h2 { margin: 0 0 10px; font-size: 24px; color: #2b2340; }
.diary h3 { margin: 6px 0 6px; font-size: 15px; color: #6b5a8e; font-weight: bold; }
.diary-list { flex: 1; overflow-y: auto; padding-right: 6px; }
.diary-empty { color: #8a7aa8; font-style: italic; margin-top: 20px; line-height: 1.5; white-space: pre-line; }
.diary-entry { background: #fff; border: 2px solid #d9cfe8; border-radius: 10px; padding: 8px 10px; margin-bottom: 10px; }
.diary-entry .when { font-size: 12px; color: #8a7aa8; display: flex; justify-content: space-between; align-items: center; }
.diary-entry .mood { font-size: 20px; }
.diary-entry .text { font-size: 15px; white-space: pre-wrap; word-wrap: break-word; margin-top: 4px; user-select: text; }
.diary-row { display: flex; flex-wrap: wrap; gap: 4px; }
.diary-emoji { font-size: 22px; width: 38px; height: 38px; border: 2px solid transparent; border-radius: 10px; background: #f3eefa;
  cursor: pointer; padding: 0; line-height: 1; }
.diary-emoji:hover { background: #e6dcf2; }
.diary-emoji.on { border-color: #f07a4f; background: #ffe3d6; }
.diary textarea { flex: 1; margin-top: 8px; resize: none; font-family: inherit; font-size: 16px; line-height: 1.5; color: #2b2340;
  border: 2px solid #d9cfe8; border-radius: 10px; padding: 10px; background: #fff; outline: none; user-select: text; }
.diary textarea:focus { border-color: #9b86c9; }
.diary-foot { display: flex; align-items: center; gap: 10px; margin-top: 10px; }
.diary-count { flex: 1; font-size: 13px; color: #8a7aa8; }
.diary-btn { font-family: inherit; font-size: 17px; font-weight: bold; border: none; border-radius: 12px; padding: 10px 18px; cursor: pointer; }
.diary-btn.save { background: #f07a4f; color: #2b2340; }
.diary-btn.save:hover { background: #f59a76; }
.diary-btn.save:disabled { background: #d9cfe8; color: #8a7aa8; cursor: default; }
.diary-btn.close { background: #3a3052; color: #fff8ee; }
.diary-btn.close:hover { background: #4a3d68; }
.diary-saved { color: #3e9b6e; font-weight: bold; font-size: 14px; opacity: 0; transition: opacity .3s; }
.diary-saved.show { opacity: 1; }
`;

/** Small helper: make an element with a class and (plain) text. Never uses innerHTML for user text. */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

const formatWhen = (at: number) =>
  new Date(at).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export class DiaryScene extends MiniGameScene {
  private wrote = false;

  constructor() {
    super('Diary'); // ← the desk's  minigame: 'Diary'
  }

  create(): void {
    this.wrote = false;
    if (!document.getElementById(STYLE_ID)) {
      const style = el('style');
      style.id = STYLE_ID;
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    // Dim the room and block clicks to it.
    this.add.rectangle(0, 0, SCREEN_W, SCREEN_H, 0x1c1729, 0.7).setOrigin(0).setInteractive();

    // Phaser sets display/position on the element it holds, so the flex book goes inside a plain wrapper.
    const wrap = el('div');
    wrap.appendChild(this.buildBook());
    this.add.dom(SCREEN_W / 2, SCREEN_H / 2, wrap);
  }

  private buildBook(): HTMLElement {
    const book = el('div', 'diary');
    // Keys typed here belong to the text box, not the game (WASD walking, H, Space…).
    for (const type of ['keydown', 'keyup', 'keypress']) book.addEventListener(type, (e) => e.stopPropagation());

    // ── Left page: past entries ──
    const left = el('div', 'diary-page left');
    left.appendChild(el('h2', '', `📔 ${GameState.palName}'s Diary`));
    const list = el('div', 'diary-list');
    left.appendChild(list);
    const renderList = () => {
      list.replaceChildren();
      if (GameState.diary.length === 0) {
        list.appendChild(el('div', 'diary-empty', `No pages yet.\nWrite about ${GameState.palName}'s day on the right!`));
        return;
      }
      for (const entry of [...GameState.diary].reverse()) list.appendChild(this.entryCard(entry));
    };
    renderList();

    // ── Right page: today ──
    const right = el('div', 'diary-page right');
    right.appendChild(el('h2', '', new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })));

    right.appendChild(el('h3', '', `How does ${GameState.palName} feel?`));
    let mood: string = DIARY.moods[0];
    const moodRow = el('div', 'diary-row');
    const moodBtns = DIARY.moods.map((m) => {
      const b = el('button', 'diary-emoji', m);
      b.type = 'button';
      b.title = 'Pick this mood';
      b.addEventListener('click', () => {
        mood = m;
        moodBtns.forEach((x) => x.classList.toggle('on', x === b));
      });
      moodRow.appendChild(b);
      return b;
    });
    moodBtns[0].classList.add('on');
    right.appendChild(moodRow);

    right.appendChild(el('h3', '', 'Add a sticker'));
    const text = el('textarea');
    text.maxLength = DIARY.maxChars;
    text.placeholder = `Dear diary, today ${GameState.palName}…`;
    const stickerRow = el('div', 'diary-row');
    for (const s of DIARY.stickers) {
      const b = el('button', 'diary-emoji', s);
      b.type = 'button';
      b.addEventListener('click', () => {
        // Put the emoji where the cursor is.
        const start = text.selectionStart ?? text.value.length;
        const end = text.selectionEnd ?? start;
        const next = text.value.slice(0, start) + s + text.value.slice(end);
        if (next.length > DIARY.maxChars) return;
        text.value = next;
        text.focus();
        text.selectionStart = text.selectionEnd = start + s.length;
        update();
      });
      stickerRow.appendChild(b);
    }
    right.appendChild(stickerRow);
    right.appendChild(text);

    const foot = el('div', 'diary-foot');
    const count = el('div', 'diary-count');
    const saved = el('span', 'diary-saved', 'Saved!');
    const save = el('button', 'diary-btn save', 'Save entry');
    const close = el('button', 'diary-btn close', 'Close');
    save.type = close.type = 'button';
    foot.append(count, saved, save, close);
    right.appendChild(foot);

    const update = () => {
      count.textContent = `${text.value.length} / ${DIARY.maxChars}`;
      save.disabled = text.value.trim().length === 0;
    };
    text.addEventListener('input', update);
    update();

    save.addEventListener('click', () => {
      const words = text.value.trim();
      if (!words) return;
      GameState.addDiaryEntry(mood, words);
      this.wrote = true;
      text.value = '';
      update();
      renderList();
      list.scrollTop = 0;
      saved.classList.add('show');
      this.time.delayedCall(1200, () => saved.classList.remove('show'));
    });
    close.addEventListener('click', () => this.close());
    book.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
    });

    book.append(left, right);
    this.time.delayedCall(50, () => text.focus());
    return book;
  }

  private entryCard(entry: DiaryEntry): HTMLElement {
    const card = el('div', 'diary-entry');
    const when = el('div', 'when');
    when.append(el('span', '', formatWhen(entry.at)), el('span', 'mood', entry.mood));
    card.append(when, el('div', 'text', entry.text));
    return card;
  }

  private close(): void {
    this.finish(
      this.wrote
        ? { effects: { ...DIARY.writeEffects }, message: `${GameState.palName} wrote in the diary.` }
        : { effects: {}, message: '' },
    );
  }
}
