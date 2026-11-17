import { ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { monthDays, pickerDay, pickerPosition, validDate, validTime } from "./editorPickerData";

// Native date/time/select menus use screen coordinates outside the desktop child
// window. Keep every picker in the same CSS coordinate space as the editor.
function Picker({ label, value, children, disabled = false, input }: {
  label: string; value: string; disabled?: boolean;
  children: (choose: () => void) => ReactNode;
  input?: { value: string; valid: (value: string) => boolean; onChange: (value: string) => void; placeholder: string };
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const [draft, setDraft] = useState(input?.value ?? "");

  useEffect(() => { if (input) setDraft(input.value); }, [input?.value]);
  useLayoutEffect(() => {
    if (input) field.current?.setCustomValidity(input.valid(draft) ? "" : `${label}: ${input.placeholder} 형식으로 입력하세요.`);
  }, [draft, input, label]);

  const dismiss = () => { setOpen(false); trigger.current?.focus({ preventScroll: true }); };
  useLayoutEffect(() => {
    if (!open || !root.current || !popup.current) return;
    const anchor = root.current.getBoundingClientRect();
    const box = popup.current.getBoundingClientRect();
    setPosition(pickerPosition(anchor, box.width, box.height, innerWidth, innerHeight));
  }, [open]);
  useLayoutEffect(() => {
    if (!open || !position || !popup.current) return;
    const selected = popup.current.querySelector<HTMLElement>('[aria-selected="true"], [aria-pressed="true"]');
    const options = popup.current.querySelector<HTMLElement>(".editor-picker-options");
    if (selected && options) options.scrollTop = selected.offsetTop - options.offsetTop - options.clientHeight / 2;
    (selected ?? popup.current.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });
  }, [open, !!position]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const scroll = (event: Event) => { if (!popup.current?.contains(event.target as Node)) setOpen(false); };
    const resize = () => setOpen(false);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside, true);
    document.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside, true);
      document.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", resize);
    };
  }, [open]);

  return <div ref={root} className={`editor-picker${input ? " editor-picker-field" : ""}`}
    data-editor-picker-open={open ? "true" : undefined}
    onKeyDown={event => {
      if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); dismiss(); }
      if (event.key === "ArrowDown" && !open) {
        event.preventDefault(); setPosition(null); setOpen(true);
      }
    }}>
    {input && <input ref={field} type="text" aria-label={label} value={draft} placeholder={input.placeholder}
      inputMode="numeric" required autoComplete="off" spellCheck={false}
      onChange={event => {
        const next = event.target.value;
        setDraft(next);
        if (input.valid(next)) input.onChange(next);
      }} />}
    <button ref={trigger} type="button" className="editor-picker-trigger" aria-label={`${label} 선택`}
      aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? id : undefined} disabled={disabled}
      onClick={() => { setPosition(null); setOpen(!open); }}>
      {!input && <span>{value || "캘린더를 불러오는 중…"}</span>}<span aria-hidden="true">▾</span>
    </button>
    {open && <div id={id} ref={popup} className="editor-picker-popup" role="dialog" aria-label={`${label} 선택`}
      style={{ ...position, visibility: position ? "visible" : "hidden" }}>
      {children(dismiss)}
    </div>}
  </div>;
}

export function EditorDateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [month, setMonth] = useState(value.slice(0, 7));
  useEffect(() => setMonth(value.slice(0, 7)), [value]);
  function moveMonth(offset: number) {
    const [year, number] = month.split("-").map(Number);
    const date = new Date(0); date.setFullYear(year, number - 1 + offset, 1);
    if (date.getFullYear() >= 1 && date.getFullYear() <= 9999) setMonth(pickerDay(date).slice(0, 7));
  }
  return <Picker label={label} value={value} input={{ value, valid: validDate, onChange, placeholder: "YYYY-MM-DD" }}>
    {close => <>
      <div className="editor-picker-month">
        <button type="button" aria-label="이전 달" onClick={() => moveMonth(-1)}>‹</button>
        <strong aria-live="polite">{Number(month.slice(0, 4))}년 {Number(month.slice(5))}월</strong>
        <button type="button" aria-label="다음 달" onClick={() => moveMonth(1)}>›</button>
      </div>
      <div className="editor-picker-days" onKeyDown={event => {
        const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const offset = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1
          : event.key === "ArrowUp" ? -7 : event.key === "ArrowDown" ? 7 : 0;
        if (offset) { event.preventDefault(); buttons[Math.max(0, Math.min(index + offset, buttons.length - 1))]?.focus({ preventScroll: true }); }
      }}>
        {[..."일월화수목금토"].map(day => <span key={day} aria-hidden="true">{day}</span>)}
        {monthDays(month).map(day => <button key={day} type="button" aria-label={day} aria-pressed={day === value} disabled={!validDate(day)}
          className={day.startsWith(month) ? "" : "other-month"}
          onClick={() => { onChange(day); close(); }}>{Number(day.slice(8))}</button>)}
      </div>
      <button type="button" className="editor-picker-today" onClick={() => { onChange(pickerDay(new Date())); close(); }}>오늘</button>
    </>}
  </Picker>;
}

export function EditorTimeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const times = [...new Set([value, ...Array.from({ length: 48 }, (_, index) =>
    `${String(Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`)])].sort();
  return <Picker label={label} value={value} input={{ value, valid: validTime, onChange, placeholder: "HH:mm" }}>
    {close => <PickerOptions label={label} value={value} options={times.map(time => ({ id: time, name: time }))}
      onChoose={time => { onChange(time); close(); }} />}
  </Picker>;
}

function PickerOptions({ label, value, options, onChoose }: {
  label: string; value: string; options: { id: string; name: string }[]; onChoose: (value: string) => void;
}) {
  return <div role="listbox" aria-label={label} className="editor-picker-options" onKeyDown={event => {
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "ArrowDown" ? Math.min(index + 1, buttons.length - 1)
      : event.key === "ArrowUp" ? Math.max(index - 1, 0) : event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : -1;
    if (next >= 0) { event.preventDefault(); buttons[next]?.focus(); }
  }}>
    {options.map(option => <button key={option.id} type="button" role="option" aria-selected={option.id === value}
      onClick={() => onChoose(option.id)}>{option.name}</button>)}
  </div>;
}

export function EditorCalendarField({ value, options, disabled, onChange }: {
  value: string; options: { id: string; name: string }[]; disabled: boolean; onChange: (value: string) => void;
}) {
  return <Picker label="캘린더" value={options.find(option => option.id === value)?.name ?? ""}
    disabled={disabled || !options.length}>
    {close => <PickerOptions label="캘린더" value={value} options={options} onChoose={id => { onChange(id); close(); }} />}
  </Picker>;
}
